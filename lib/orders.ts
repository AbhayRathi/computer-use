// AutoPilot AI - Order enrichment. New/additive file; does not modify
// lib/store.ts or lib/types.ts. OrderReview (the preserved persisted shape)
// has no customer/vehicle/supplier fields of its own, so this joins it with
// the related job for display purposes.

import { getOrderReviews, getJobById } from "./store";
import { EnrichedOrder } from "./ui-types";

export async function getEnrichedOrders(): Promise<EnrichedOrder[]> {
  const orders = await getOrderReviews();

  const enriched = await Promise.all(
    orders.map(async (order): Promise<EnrichedOrder> => {
      const job = await getJobById(order.jobId);
      return {
        id: order.id,
        jobId: order.jobId,
        customerName: job?.customer.name ?? "Unknown Customer",
        vehicle: job
          ? `${job.vehicle.year} ${job.vehicle.make} ${job.vehicle.model}`.trim()
          : "Unknown Vehicle",
        supplier: order.parts[0]?.source ?? "RockAuto",
        partsCount: order.parts.length,
        partsSummary: order.parts.map((p) => `${p.brand} ${p.name}`).join(" + "),
        totalCost: order.totalCost,
        approved: order.approved,
        approvedAt: order.approvedAt ?? null,
        createdAt: order.createdAt,
      };
    })
  );

  return enriched.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}
