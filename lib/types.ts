// AutoPilot AI - Core Type Definitions

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  preferredBudget: "economy" | "best-value" | "premium";
  createdAt: string;
  // Additive: timestamped notes appended via the "Update Customer Record"
  // Next Action. Optional so existing callers/mock data remain valid as-is.
  notes?: string;
}

export interface Vehicle {
  id: string;
  customerId: string;
  year: number;
  make: string;
  model: string;
  trim?: string;
  mileage?: number;
  vin?: string;
  // Additive: populated by the mocked VIN/plate lookup on the New Workorder
  // page. Optional so existing callers/mock data remain valid as-is.
  licensePlate?: string;
  previousVisits?: number;
  previousRepairs?: string[];
  tireCondition?: string;
  brakeHistory?: string;
  batteryAge?: string;
}

export interface RepairJob {
  id: string;
  customerId: string;
  vehicleId: string;
  customer: Customer;
  vehicle: Vehicle;
  complaint: string;
  status: "intake" | "diagnosing" | "planning" | "quoting" | "approved" | "in-progress" | "complete";
  repairPlan?: RepairPlan;
  estimate?: Estimate;
  agentTrace?: AgentTraceStep[];
  createdAt: string;
  updatedAt: string;
}

export interface RepairPlan {
  diagnosis: string;
  recommendedActions: string[];
  parts: PartOption[];
  laborHours: number;
  urgency: "low" | "medium" | "high";
  // Additive fields populated from the repairPlannerPrompt AI schema.
  // Optional so existing callers (e.g. mock-data.ts) remain valid as-is.
  repairCategory?: string;
  likelyIssue?: string;
  partsNeeded?: string[];
  supplierSearchPrompt?: string;
  advisorNotes?: string;
  safetyNotes?: string;
  confidence?: number;
}

export interface PartOption {
  id: string;
  name: string;
  partNumber: string;
  brand: string;
  category: string;
  price: number;
  rating?: number;
  source: string;
  tier: "economy" | "best-value" | "premium";
  inStock: boolean;
  estimatedDelivery?: string;
}

export interface Recommendation {
  partId: string;
  reason: string;
  confidence: number;
  tier: "economy" | "best-value" | "premium";
}

export interface Estimate {
  parts: PartOption[];
  partsTotal: number;
  laborRate: number;
  laborHours: number;
  laborTotal: number;
  shopFees: number;
  tax: number;
  grandTotal: number;
  recommendations: Recommendation[];
  // Additive fields populated from the recommendationPrompt AI schema.
  // grandTotal remains the authoritative, server-recomputed total; estimateTotal
  // mirrors the AI's own figure verbatim for reference/debugging.
  recommendationSummary?: string;
  reasoning?: string;
  riskNotes?: string[];
  estimateTotal?: number;
  confidence?: number;
  // Additive: populated by the vehicle-history-aware recommendation prompt.
  // Optional so existing callers/mock data remain valid as-is, and so a
  // deterministic-fallback recommendation (no AI reasoning available) still
  // produces a valid Estimate.
  repairWorthiness?: string;
  futureMaintenanceNotes?: string;
}

export interface OrderReview {
  id: string;
  jobId: string;
  parts: PartOption[];
  totalCost: number;
  approved: boolean;
  approvedAt?: string;
  notes?: string;
  createdAt: string;
}

export interface AgentTraceStep {
  id: string;
  timestamp: string;
  action: string;
  description: string;
  screenshot?: string;
  result?: string;
  duration?: number;
}
