import { NextRequest, NextResponse } from "next/server";
import { getJobById, updateJob } from "@/lib/store";

export const dynamic = "force-dynamic";

// New, isolated route for the "Update Customer Record" Next Action - does not
// modify the existing generic PATCH /api/jobs/[id] route. Appends a
// timestamped service note to the job's customer record; the master
// customers.json list is intentionally untouched (this notes the visit
// against the job, matching what the UI can see without more plumbing).
export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const job = await getJobById(id);
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const timestamp = new Date().toLocaleString();
  const summary = job.repairPlan?.likelyIssue || job.complaint;
  const entry = `[${timestamp}] ${summary}${job.estimate ? ` - estimate $${job.estimate.grandTotal.toFixed(2)}` : ""}`;
  const notes = job.customer.notes ? `${job.customer.notes}\n${entry}` : entry;

  const updatedJob = await updateJob(id, {
    customer: { ...job.customer, notes },
  });
  if (!updatedJob) {
    return NextResponse.json({ error: "Failed to update job" }, { status: 500 });
  }

  return NextResponse.json({ job: updatedJob });
}
