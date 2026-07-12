import { NextRequest, NextResponse } from "next/server";
import { getJobById, updateJob } from "@/lib/store";
import { callNemotron } from "@/lib/nemotron";
import {
  buildPlanRepairMessages,
  parsePlanRepairResponse,
  mapPlannerResultToRepairPlan,
  buildFallbackRepairPlan,
} from "@/lib/prompts";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const { jobId } = await request.json();
  if (!jobId) {
    return NextResponse.json({ error: "jobId is required" }, { status: 400 });
  }

  const job = await getJobById(jobId);
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  let usedNemotron = false;
  let plan = buildFallbackRepairPlan(job);

  if (process.env.NEMOTRON_ENABLED === "true") {
    const response = await callNemotron(buildPlanRepairMessages(job), {
      temperature: 0.3,
      maxTokens: 600,
      // Observed gateway latency has run 30-35s this session; the 30s
      // default was cutting it too close and causing avoidable fallbacks.
      timeoutMs: 45000,
    });
    const parsed = response ? parsePlanRepairResponse(response.content) : null;
    if (parsed) {
      plan = mapPlannerResultToRepairPlan(parsed);
      usedNemotron = true;
    }
  }

  const updatedJob = await updateJob(jobId, {
    repairPlan: plan,
    status: "planning",
  });

  return NextResponse.json({ job: updatedJob, usedNemotron });
}
