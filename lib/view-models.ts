// AutoPilot AI - Adapters between the persisted lib/types.ts schema and the
// flat view-models the ported UI components consume.

import { RepairJob, Customer } from "./types";
import { JobViewModel, CustomerViewModel } from "./ui-types";

export function jobToViewModel(job: RepairJob): JobViewModel {
  return {
    id: job.id,
    customerName: job.customer.name,
    customerPhone: job.customer.phone ?? "",
    customerEmail: job.customer.email ?? "",
    vehicleYear: job.vehicle.year,
    vehicleMake: job.vehicle.make,
    vehicleModel: job.vehicle.model,
    vehicleTrim: job.vehicle.trim ?? "",
    mileage: job.vehicle.mileage ?? 0,
    complaint: job.complaint,
    budgetPreference: job.customer.preferredBudget,
    status: job.status,
    createdAt: job.createdAt,
    repairPlan: job.repairPlan ?? null,
    estimate: job.estimate ?? null,
    agentTrace: job.agentTrace ?? [],
    vin: job.vehicle.vin ?? "",
    licensePlate: job.vehicle.licensePlate ?? "",
    previousVisits: job.vehicle.previousVisits ?? null,
    previousRepairs: job.vehicle.previousRepairs ?? [],
    tireCondition: job.vehicle.tireCondition ?? "",
    brakeHistory: job.vehicle.brakeHistory ?? "",
    batteryAge: job.vehicle.batteryAge ?? "",
  };
}

// Aggregates customer lifetime stats from jobs/orders since Customer itself
// (a preserved type) doesn't store them.
export function customersToViewModels(
  customers: Customer[],
  jobs: RepairJob[],
  orders: { jobId: string; approved: boolean; totalCost: number }[]
): CustomerViewModel[] {
  return customers.map((customer) => {
    const customerJobs = jobs.filter((j) => j.customerId === customer.id);
    const jobIds = new Set(customerJobs.map((j) => j.id));
    const customerOrders = orders.filter((o) => jobIds.has(o.jobId) && o.approved);
    const mostRecentJob = customerJobs[customerJobs.length - 1];
    const vehicle = mostRecentJob
      ? `${mostRecentJob.vehicle.year} ${mostRecentJob.vehicle.make} ${mostRecentJob.vehicle.model}`.trim()
      : "";

    return {
      id: customer.id,
      name: customer.name,
      phone: customer.phone ?? "",
      email: customer.email ?? "",
      vehicle,
      totalSpent: customerOrders.reduce((sum, o) => sum + o.totalCost, 0),
      lifetimeJobs: customerJobs.length,
      status: customerJobs.length > 0 ? "Active" : "Inactive",
    };
  });
}
