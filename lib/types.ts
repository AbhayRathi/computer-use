// AutoPilot AI - Core Type Definitions

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  preferredBudget: "economy" | "best-value" | "premium";
  createdAt: string;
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
