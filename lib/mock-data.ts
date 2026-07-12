// AutoPilot AI - Mock/Cached Demo Data

import {
  Customer,
  Vehicle,
  RepairJob,
  PartOption,
  Estimate,
  AgentTraceStep,
  RepairPlan,
} from "./types";

// --- Demo Customer ---
export const mockCustomer: Customer = {
  id: "cust-001",
  name: "Marcus Vance",
  email: "marcus.vance@email.com",
  phone: "(555) 867-5309",
  preferredBudget: "best-value",
  createdAt: "2026-07-10T09:00:00Z",
};

// --- Demo Vehicle ---
export const mockVehicle: Vehicle = {
  id: "veh-001",
  customerId: "cust-001",
  year: 2017,
  make: "Honda",
  model: "Accord",
  trim: "LX",
  mileage: 78500,
  vin: "1HGCR2F30HA123456",
};

// --- Demo Part Options (RockAuto-style) ---
export const mockPartOptions: PartOption[] = [
  // Front Brake Pads
  {
    id: "part-001",
    name: "Front Brake Pads - Ceramic",
    partNumber: "CRK1506",
    brand: "Centric",
    category: "Front Brake Pads",
    price: 22.79,
    rating: 4.2,
    source: "RockAuto",
    tier: "economy",
    inStock: true,
    estimatedDelivery: "3-5 business days",
  },
  {
    id: "part-002",
    name: "Front Brake Pads - Ceramic",
    partNumber: "BC1506",
    brand: "Bosch QuietCast",
    category: "Front Brake Pads",
    price: 38.49,
    rating: 4.6,
    source: "RockAuto",
    tier: "best-value",
    inStock: true,
    estimatedDelivery: "2-4 business days",
  },
  {
    id: "part-003",
    name: "Front Brake Pads - Ceramic",
    partNumber: "HB787Z.582",
    brand: "Hawk Performance",
    category: "Front Brake Pads",
    price: 72.99,
    rating: 4.9,
    source: "RockAuto",
    tier: "premium",
    inStock: true,
    estimatedDelivery: "2-3 business days",
  },
  // Front Brake Rotors
  {
    id: "part-004",
    name: "Front Brake Rotor",
    partNumber: "121.40057",
    brand: "Centric",
    category: "Front Brake Rotors",
    price: 29.99,
    rating: 4.0,
    source: "RockAuto",
    tier: "economy",
    inStock: true,
    estimatedDelivery: "3-5 business days",
  },
  {
    id: "part-005",
    name: "Front Brake Rotor",
    partNumber: "AR85134EVC",
    brand: "ACDelco Advantage",
    category: "Front Brake Rotors",
    price: 49.79,
    rating: 4.5,
    source: "RockAuto",
    tier: "best-value",
    inStock: true,
    estimatedDelivery: "2-4 business days",
  },
  {
    id: "part-006",
    name: "Front Brake Rotor - Drilled & Slotted",
    partNumber: "AR82134XL",
    brand: "PowerStop",
    category: "Front Brake Rotors",
    price: 84.99,
    rating: 4.8,
    source: "RockAuto",
    tier: "premium",
    inStock: true,
    estimatedDelivery: "2-3 business days",
  },
];

// --- Demo Repair Plan ---
export const mockRepairPlan: RepairPlan = {
  diagnosis:
    "High-pitched squealing from front wheels during braking indicates worn front brake pads. Inspection shows pads at 1-2mm remaining thickness with scoring on rotor surface. Recommend replacing front brake pads and resurfacing or replacing front rotors.",
  recommendedActions: [
    "Replace front brake pads (both sides)",
    "Replace front brake rotors (both sides)",
    "Clean and lubricate caliper slide pins",
    "Inspect brake fluid level and condition",
    "Test drive to verify repair",
  ],
  parts: mockPartOptions.filter((p) => p.tier === "best-value"),
  laborHours: 1.5,
  urgency: "high",
};

// --- Demo Estimate ---
// Front brake jobs replace parts on both sides, so each selected part is needed in
// quantity 2 (one per side). partsTotal is derived from the selected parts/quantities
// below so it can't silently drift if mockPartOptions prices change.
const ESTIMATE_PART_QUANTITY = 2;
const estimateParts = mockPartOptions.filter((p) => p.tier === "best-value");
const estimatePartsTotal = estimateParts.reduce(
  (sum, part) => sum + part.price * ESTIMATE_PART_QUANTITY,
  0
);

export const mockEstimate: Estimate = {
  parts: estimateParts,
  partsTotal: Math.round(estimatePartsTotal * 100) / 100,
  laborRate: 95.0,
  laborHours: 1.5,
  laborTotal: 142.5,
  shopFees: 15.0,
  tax: 26.73,
  grandTotal: 360.79,
  recommendations: [
    {
      partId: "part-002",
      reason:
        "Bosch QuietCast offers excellent noise reduction and longevity at a moderate price point. Best match for customer's best-value preference.",
      confidence: 0.92,
      tier: "best-value",
    },
    {
      partId: "part-005",
      reason:
        "ACDelco Advantage rotors provide OEM-equivalent quality with good heat dissipation. Pairs well with ceramic pads.",
      confidence: 0.89,
      tier: "best-value",
    },
  ],
};

// --- Demo Agent Trace (RockAuto navigation) ---
export const mockAgentTrace: AgentTraceStep[] = [
  {
    id: "trace-001",
    timestamp: "2026-07-10T09:05:00Z",
    action: "navigate",
    description: "Opening RockAuto.com catalog",
    result: "Successfully loaded RockAuto homepage",
    duration: 2100,
  },
  {
    id: "trace-002",
    timestamp: "2026-07-10T09:05:03Z",
    action: "search",
    description: "Selecting vehicle: 2017 Honda Accord LX 2.4L",
    result: "Vehicle selected, catalog loaded",
    duration: 3400,
  },
  {
    id: "trace-003",
    timestamp: "2026-07-10T09:05:07Z",
    action: "navigate",
    description: "Navigating to Brakes & Brake Parts > Brake Pad",
    result: "Found 14 brake pad options for 2017 Honda Accord",
    duration: 2800,
  },
  {
    id: "trace-004",
    timestamp: "2026-07-10T09:05:10Z",
    action: "extract",
    description: "Extracting brake pad options with pricing and ratings",
    result: "Captured 3 tier options: Economy ($22.79), Best-Value ($38.49), Premium ($72.99)",
    duration: 4200,
  },
  {
    id: "trace-005",
    timestamp: "2026-07-10T09:05:15Z",
    action: "navigate",
    description: "Navigating to Brakes & Brake Parts > Brake Rotor",
    result: "Found 11 brake rotor options for 2017 Honda Accord",
    duration: 2600,
  },
  {
    id: "trace-006",
    timestamp: "2026-07-10T09:05:18Z",
    action: "extract",
    description: "Extracting rotor options with pricing and ratings",
    result: "Captured 3 tier options: Economy ($29.99), Best-Value ($49.79), Premium ($84.99)",
    duration: 3800,
  },
  {
    id: "trace-007",
    timestamp: "2026-07-10T09:05:22Z",
    action: "analyze",
    description: "Analyzing options against customer budget preference (best-value)",
    result: "Recommended: Bosch QuietCast pads + ACDelco Advantage rotors. Total parts: $176.56",
    duration: 1200,
  },
];

// --- Full Demo Job ---
export const mockJob: RepairJob = {
  id: "job-001",
  customerId: "cust-001",
  vehicleId: "veh-001",
  customer: mockCustomer,
  vehicle: mockVehicle,
  complaint:
    "High-pitched squealing from front wheels when applying brakes, especially at low speeds. Started about 2 weeks ago and getting worse.",
  status: "quoting",
  repairPlan: mockRepairPlan,
  estimate: mockEstimate,
  agentTrace: mockAgentTrace,
  createdAt: "2026-07-10T09:00:00Z",
  updatedAt: "2026-07-10T09:05:22Z",
};
