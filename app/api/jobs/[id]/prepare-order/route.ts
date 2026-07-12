import { NextRequest, NextResponse } from "next/server";
import { getJobById, createOrderReview } from "@/lib/store";

export const dynamic = "force-dynamic";

// New, isolated route for the "Prepare Parts Order" Next Action - kept
// separate from POST /api/orders (the "Authorize Estimate & Issue PO"
// action) so staging a draft never collides with a real, approved order.
// Creates an unapproved OrderReview and does not change job.status.
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { selectedPartIds } = await request.json();

  const job = await getJobById(id);
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }
  if (!job.estimate) {
    return NextResponse.json(
      { error: "Run recommend before preparing a parts order" },
      { status: 400 }
    );
  }

  const ids: string[] = Array.isArray(selectedPartIds)
    ? selectedPartIds
    : job.estimate.parts.map((p) => p.id);
  const parts = job.estimate.parts.filter((p) => ids.includes(p.id));
  if (parts.length === 0) {
    return NextResponse.json({ error: "No parts to prepare" }, { status: 400 });
  }

  const totalCost = Math.round(parts.reduce((sum, p) => sum + p.price, 0) * 100) / 100;

  const order = await createOrderReview(id, {
    parts,
    totalCost,
    approved: false,
    notes: "Draft prepared via Next Actions - not yet authorized.",
  });

  return NextResponse.json({ order }, { status: 201 });
}
