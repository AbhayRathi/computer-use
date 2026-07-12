import { NextRequest, NextResponse } from "next/server";
import { getJobById, createOrderReview, updateJob } from "@/lib/store";
import { getEnrichedOrders } from "@/lib/orders";

export const dynamic = "force-dynamic";

export async function GET() {
  const orders = await getEnrichedOrders();
  return NextResponse.json(orders);
}

export async function POST(request: NextRequest) {
  const { jobId, selectedPartIds, notes } = await request.json();
  if (!jobId) {
    return NextResponse.json({ error: "jobId is required" }, { status: 400 });
  }

  const job = await getJobById(jobId);
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }
  if (!job.estimate) {
    return NextResponse.json(
      { error: "Run recommend before placing an order" },
      { status: 400 }
    );
  }

  // Re-derive parts/price from the stored estimate rather than trusting
  // client-supplied prices.
  const ids: string[] = Array.isArray(selectedPartIds) ? selectedPartIds : [];
  const parts = job.estimate.parts.filter((p) => ids.includes(p.id));
  if (parts.length === 0) {
    return NextResponse.json(
      { error: "Select at least one part to order" },
      { status: 400 }
    );
  }

  const totalCost = Math.round(parts.reduce((sum, p) => sum + p.price, 0) * 100) / 100;

  const order = await createOrderReview(jobId, {
    parts,
    totalCost,
    approved: true,
    approvedAt: new Date().toISOString(),
    notes: notes || undefined,
  });

  const updatedJob = await updateJob(jobId, { status: "approved" });

  return NextResponse.json({ order, job: updatedJob }, { status: 201 });
}
