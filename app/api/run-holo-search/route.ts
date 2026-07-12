import { NextRequest, NextResponse } from "next/server";
import { getJobById, updateJob } from "@/lib/store";
import { runHolo } from "@/lib/holo";
import { buildHoloSearchPrompt } from "@/lib/prompts";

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
  if (!job.repairPlan) {
    return NextResponse.json(
      { error: "Run plan-repair before sourcing parts" },
      { status: 400 }
    );
  }

  const holoEnabled = process.env.HOLO_ENABLED === "true";
  const demoMode = process.env.DEMO_MODE === "true";

  // If Holo is disabled and we're not in demo mode, lib/holo.ts's unconditional
  // cached-data fallback would otherwise masquerade as real sourcing results —
  // so that fallback path is only reachable when demo mode explicitly allows it.
  if (!holoEnabled && !demoMode) {
    return NextResponse.json({
      available: false,
      message:
        "Live parts sourcing is disabled in this environment. Enable HOLO_ENABLED or DEMO_MODE to source parts.",
      parts: [],
      trace: [],
    });
  }

  const prompt = buildHoloSearchPrompt(job);
  const result = await runHolo(prompt);

  const updatedJob = await updateJob(jobId, {
    repairPlan: { ...job.repairPlan, parts: result.parts },
    agentTrace: [...(job.agentTrace ?? []), ...result.trace],
    status: "quoting",
  });

  return NextResponse.json({ available: true, job: updatedJob });
}
