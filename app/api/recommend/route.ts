import { NextRequest, NextResponse } from "next/server";
import { getJobById, updateJob } from "@/lib/store";
import { callNemotron } from "@/lib/nemotron";
import { PartOption, Estimate } from "@/lib/types";
import {
  LABOR_RATE,
  SHOP_FEES,
  buildRecommendMessages,
  parseRecommendResponse,
  computeEstimateTotals,
  buildRecommendations,
} from "@/lib/prompts";

export const dynamic = "force-dynamic";

const TIER_ORDER = ["economy", "best-value", "premium"] as const;
type Tier = (typeof TIER_ORDER)[number];

function pickPartForCategory(categoryParts: PartOption[], preference: Tier) {
  const exact = categoryParts.find((p) => p.tier === preference);
  if (exact) return exact;
  const prefIdx = TIER_ORDER.indexOf(preference);
  const sorted = [...categoryParts].sort(
    (a, b) =>
      Math.abs(TIER_ORDER.indexOf(a.tier) - prefIdx) -
      Math.abs(TIER_ORDER.indexOf(b.tier) - prefIdx)
  );
  return sorted[0];
}

function deterministicSelection(parts: PartOption[], preference: Tier): PartOption[] {
  const byCategory = new Map<string, PartOption[]>();
  for (const part of parts) {
    const list = byCategory.get(part.category) ?? [];
    list.push(part);
    byCategory.set(part.category, list);
  }
  return Array.from(byCategory.values()).map((categoryParts) =>
    pickPartForCategory(categoryParts, preference)
  );
}

export async function POST(request: NextRequest) {
  const { jobId, preference } = await request.json();
  if (!jobId) {
    return NextResponse.json({ error: "jobId is required" }, { status: 400 });
  }

  const job = await getJobById(jobId);
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }
  if (!job.repairPlan?.parts?.length) {
    return NextResponse.json(
      { error: "Run run-holo-search before requesting a recommendation" },
      { status: 400 }
    );
  }

  const chosenPreference: Tier = preference ?? job.customer.preferredBudget;

  let aiResult = null;
  if (process.env.NEMOTRON_ENABLED === "true") {
    const response = await callNemotron(
      buildRecommendMessages(job, job.repairPlan.parts),
      {
        temperature: 0.4,
        maxTokens: 600,
        // Observed gateway latency has run 30-35s this session; the 30s
        // default was cutting it too close and causing avoidable fallbacks.
        timeoutMs: 45000,
      }
    );
    aiResult = response ? parseRecommendResponse(response.content) : null;
  }

  // Prefer the AI's part selection when it's valid (every id exists in the
  // sourced catalog); otherwise fall back to deterministic tier-matching.
  const validAiIds = (aiResult?.selectedPartIds ?? []).filter((id) =>
    job.repairPlan!.parts.some((p) => p.id === id)
  );
  const selectedParts =
    validAiIds.length > 0
      ? job.repairPlan.parts.filter((p) => validAiIds.includes(p.id))
      : deterministicSelection(job.repairPlan.parts, chosenPreference);

  // Money math is always recomputed server-side from real catalog prices,
  // never trusted verbatim from the model.
  const laborHours = aiResult?.laborHours ?? job.repairPlan.laborHours;
  const { partsTotal, laborTotal, tax, grandTotal } = computeEstimateTotals(
    selectedParts,
    laborHours
  );
  const recommendations = buildRecommendations(selectedParts, aiResult);

  const estimate: Estimate = {
    parts: selectedParts,
    partsTotal,
    laborRate: LABOR_RATE,
    laborHours,
    laborTotal,
    shopFees: SHOP_FEES,
    tax,
    grandTotal,
    recommendations,
    recommendationSummary: aiResult?.recommendationSummary,
    reasoning: aiResult?.reasoning,
    riskNotes: aiResult?.riskNotes,
    repairWorthiness: aiResult?.repairWorthiness,
    futureMaintenanceNotes: aiResult?.futureMaintenanceNotes,
    estimateTotal: aiResult?.estimateTotal,
    confidence: aiResult?.confidence,
  };

  const updatedJob = await updateJob(jobId, {
    estimate,
    customer: { ...job.customer, preferredBudget: chosenPreference },
    status: "quoting",
  });

  return NextResponse.json({ job: updatedJob, estimate });
}
