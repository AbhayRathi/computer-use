// AutoPilot AI - Nemotron/Holo prompt templates and deterministic fallbacks.
// New/additive file; lib/nemotron.ts and lib/holo.ts remain untouched.
//
// The backend remains the orchestrator and the source of truth for money math:
// AI output is parsed into these schemas, but financial totals are always
// recomputed server-side from real catalog prices, never trusted verbatim from
// the model (same principle already applied to POST /api/orders).

import { RepairJob, RepairPlan, PartOption, Estimate, Recommendation } from "./types";
import { NemotronMessage } from "./nemotron";

export const LABOR_RATE = 95;
export const SHOP_FEES = 15;
export const TAX_RATE = 0.085;

function stripCodeFence(content: string): string {
  return content.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
}

// --- 1. repairPlannerPrompt ---

export const REPAIR_PLANNER_SYSTEM_PROMPT = `You are AutoPilot AI, an AI service advisor for an independent auto repair shop.
Given vehicle details, mileage, customer complaint, and budget preference, produce a repair plan.
Do not overdiagnose.
Do not claim certainty.
Do not say a repair is guaranteed.
Recommend parts needed for estimate preparation.
Return strict JSON only with:
{
  "repairCategory": string,
  "likelyIssue": string,
  "partsNeeded": string[],
  "supplierSearchPrompt": string,
  "advisorNotes": string,
  "safetyNotes": string,
  "confidence": number
}`;

interface RepairPlannerAIResult {
  repairCategory: string;
  likelyIssue: string;
  partsNeeded: string[];
  supplierSearchPrompt: string;
  advisorNotes: string;
  safetyNotes: string;
  confidence: number;
}

export function buildPlanRepairMessages(job: RepairJob): NemotronMessage[] {
  const { vehicle, complaint, customer } = job;
  return [
    { role: "system", content: REPAIR_PLANNER_SYSTEM_PROMPT },
    {
      role: "user",
      content:
        `Vehicle: ${vehicle.year} ${vehicle.make} ${vehicle.model}${vehicle.trim ? " " + vehicle.trim : ""}` +
        `${vehicle.mileage ? `, ${vehicle.mileage.toLocaleString()} miles` : ""}.\n` +
        `Customer complaint: "${complaint}"\n` +
        `Customer budget preference: ${customer.preferredBudget}.`,
    },
  ];
}

export function parsePlanRepairResponse(content: string): RepairPlannerAIResult | null {
  try {
    const parsed = JSON.parse(stripCodeFence(content));
    if (
      typeof parsed.repairCategory === "string" &&
      typeof parsed.likelyIssue === "string" &&
      Array.isArray(parsed.partsNeeded) &&
      parsed.partsNeeded.every((p: unknown) => typeof p === "string") &&
      typeof parsed.supplierSearchPrompt === "string" &&
      typeof parsed.advisorNotes === "string" &&
      typeof parsed.safetyNotes === "string" &&
      typeof parsed.confidence === "number"
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function mapPlannerResultToRepairPlan(result: RepairPlannerAIResult): RepairPlan {
  return {
    diagnosis: result.advisorNotes ? `${result.likelyIssue} ${result.advisorNotes}` : result.likelyIssue,
    recommendedActions: result.partsNeeded.length
      ? result.partsNeeded.map((p) => `Source and install: ${p}`)
      : ["Perform a full inspection to confirm the diagnosis before ordering parts."],
    parts: [],
    laborHours: 1.5,
    urgency: "medium",
    repairCategory: result.repairCategory,
    likelyIssue: result.likelyIssue,
    partsNeeded: result.partsNeeded,
    supplierSearchPrompt: result.supplierSearchPrompt,
    advisorNotes: result.advisorNotes,
    safetyNotes: result.safetyNotes,
    confidence: result.confidence,
  };
}

export function buildFallbackRepairPlan(job: RepairJob): RepairPlan {
  return {
    diagnosis:
      `The customer reports: "${job.complaint}". A hands-on inspection is recommended to confirm root cause; ` +
      `based on the reported symptoms, servicing the affected system is the most likely fix.`,
    recommendedActions: [
      "Perform a full visual and diagnostic inspection related to the reported symptom.",
      "Confirm root cause before ordering parts.",
      "Test drive to verify the complaint is reproducible.",
    ],
    parts: [],
    laborHours: 1.5,
    urgency: "medium",
  };
}

// --- 2. holoSupplierSearchPrompt ---

export const HOLO_SUPPLIER_SEARCH_SYSTEM_PROMPT = `You are controlling a browser through Holo.
Open RockAuto or a supplier catalog and find compatible parts for the given vehicle and repair plan.
Collect:
- supplier
- brand
- part name
- price
- shipping estimate
- ETA if visible
- quality tier
- compatibility notes
- trace steps
Do not purchase anything.
Do not enter payment information.
Stop before checkout.
Return observed part options and trace steps.`;

export function buildHoloSearchPrompt(job: RepairJob): string {
  const { vehicle } = job;
  const specifics =
    job.repairPlan?.supplierSearchPrompt ||
    `Search RockAuto.com for parts for a ${vehicle.year} ${vehicle.make} ${vehicle.model}` +
      `${vehicle.trim ? " " + vehicle.trim : ""}. Recommended repair actions: ` +
      `${job.repairPlan?.recommendedActions.join("; ") ?? job.complaint}. ` +
      `Return economy, best-value, and premium tier options per part category.`;

  return `${HOLO_SUPPLIER_SEARCH_SYSTEM_PROMPT}\n\n${specifics}`;
}

// --- 3. recommendationPrompt ---

export const RECOMMENDATION_SYSTEM_PROMPT = `You are AutoPilot AI, helping a service advisor choose parts and prepare a customer estimate.
Given repair plan, vehicle, complaint, budget preference, and supplier part options:
- select the best part option
- explain the tradeoff
- calculate labor and estimate
- flag risks
- require human approval before ordering
Return strict JSON only with:
{
  "selectedPartIds": string[],
  "recommendationSummary": string,
  "reasoning": string,
  "riskNotes": string[],
  "laborHours": number,
  "laborRate": number,
  "partsTotal": number,
  "laborTotal": number,
  "tax": number,
  "estimateTotal": number,
  "confidence": number
}`;

interface RecommendationAIResult {
  selectedPartIds: string[];
  recommendationSummary: string;
  reasoning: string;
  riskNotes: string[];
  laborHours: number;
  laborRate: number;
  partsTotal: number;
  laborTotal: number;
  tax: number;
  estimateTotal: number;
  confidence: number;
}

export function buildRecommendMessages(job: RepairJob, sourcedParts: PartOption[]): NemotronMessage[] {
  return [
    { role: "system", content: RECOMMENDATION_SYSTEM_PROMPT },
    {
      role: "user",
      content:
        `Vehicle: ${job.vehicle.year} ${job.vehicle.make} ${job.vehicle.model}.\n` +
        `Complaint: "${job.complaint}"\n` +
        `Budget preference: ${job.customer.preferredBudget}.\n` +
        `Available part options:\n` +
        sourcedParts
          .map((p) => `- id=${p.id} ${p.brand} ${p.name} (${p.tier}) $${p.price.toFixed(2)}, category=${p.category}`)
          .join("\n"),
    },
  ];
}

export function parseRecommendResponse(content: string): RecommendationAIResult | null {
  try {
    const parsed = JSON.parse(stripCodeFence(content));
    if (
      Array.isArray(parsed.selectedPartIds) &&
      parsed.selectedPartIds.every((id: unknown) => typeof id === "string") &&
      typeof parsed.recommendationSummary === "string" &&
      typeof parsed.reasoning === "string" &&
      Array.isArray(parsed.riskNotes) &&
      typeof parsed.laborHours === "number" &&
      typeof parsed.confidence === "number"
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function buildFallbackReason(part: PartOption): string {
  const ratingText = part.rating ? ` with a ${part.rating.toFixed(1)}★ rating` : "";
  return `${part.brand} ${part.name} matches the ${part.tier} tier at $${part.price.toFixed(2)}${ratingText}.`;
}

// Server-authoritative money math — never trust AI arithmetic for customer totals.
export function computeEstimateTotals(
  parts: PartOption[],
  laborHours: number
): Pick<Estimate, "partsTotal" | "laborTotal" | "tax" | "grandTotal"> {
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const partsTotal = round2(parts.reduce((sum, p) => sum + p.price, 0));
  const laborTotal = round2(laborHours * LABOR_RATE);
  const subtotal = partsTotal + laborTotal + SHOP_FEES;
  const tax = round2(subtotal * TAX_RATE);
  const grandTotal = round2(subtotal + tax);
  return { partsTotal, laborTotal, tax, grandTotal };
}

export function buildRecommendations(
  parts: PartOption[],
  aiResult: RecommendationAIResult | null
): Recommendation[] {
  return parts.map((part) => ({
    partId: part.id,
    reason: aiResult?.reasoning || buildFallbackReason(part),
    confidence: aiResult?.confidence ?? 0.75,
    tier: part.tier,
  }));
}
