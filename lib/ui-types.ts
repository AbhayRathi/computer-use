// AutoPilot AI - UI-facing view-model types.
//
// lib/types.ts remains the canonical persisted schema (do not duplicate it here).
// These shapes exist only where the UI genuinely needs something different from
// the stored shape: flat vehicle fields instead of nested customer/vehicle
// objects, and computed aggregates that aren't stored anywhere (customer
// lifetime spend, enriched order display fields).

import { RepairJob, RepairPlan, Estimate, AgentTraceStep, Customer } from "./types";

export type BudgetPreference = Customer["preferredBudget"];

export interface JobViewModel {
  id: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  vehicleYear: number;
  vehicleMake: string;
  vehicleModel: string;
  vehicleTrim: string;
  mileage: number;
  complaint: string;
  budgetPreference: BudgetPreference;
  status: RepairJob["status"];
  createdAt: string;
  repairPlan: RepairPlan | null;
  estimate: Estimate | null;
  agentTrace: AgentTraceStep[];
  // Vehicle Health Summary fields, populated by the mocked VIN/plate lookup.
  vin: string;
  licensePlate: string;
  previousVisits: number | null;
  previousRepairs: string[];
  tireCondition: string;
  brakeHistory: string;
  batteryAge: string;
}

export interface CustomerViewModel {
  id: string;
  name: string;
  phone: string;
  email: string;
  vehicle: string;
  totalSpent: number;
  lifetimeJobs: number;
  status: "Active" | "Inactive";
}

export interface EnrichedOrder {
  id: string;
  jobId: string;
  customerName: string;
  vehicle: string;
  supplier: string;
  partsCount: number;
  partsSummary: string;
  totalCost: number;
  approved: boolean;
  approvedAt: string | null;
  createdAt: string;
}

export interface NewJobFormData {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  vehicleYear: number;
  vehicleMake: string;
  vehicleModel: string;
  vehicleTrim: string;
  mileage: number;
  complaint: string;
  budgetPreference: BudgetPreference;
  vin?: string;
  licensePlate?: string;
  previousVisits?: number;
  previousRepairs?: string[];
  tireCondition?: string;
  brakeHistory?: string;
  batteryAge?: string;
}
