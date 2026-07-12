// AutoPilot AI - Mocked VIN / License Plate lookup for the hackathon demo.
// No real VIN-decoding API integration - deterministically derives a
// plausible vehicle history profile from the input string so a given
// VIN/plate always looks up the same result during a demo.

export interface VinLookupResult {
  year: number;
  make: string;
  model: string;
  trim: string;
  mileage: number;
  previousVisits: number;
  previousRepairs: string[];
  tireCondition: string;
  brakeHistory: string;
  batteryAge: string;
}

const PROFILES: VinLookupResult[] = [
  {
    year: 2020,
    make: "BMW",
    model: "330i",
    trim: "M Sport",
    mileage: 42100,
    previousVisits: 2,
    previousRepairs: ["Oil service (Feb 2025)", "Brake fluid flush (Aug 2024)"],
    tireCondition: "Run-flat tires at 6/32 in, even wear",
    brakeHistory: "Front pads last replaced ~35,000 miles ago",
    batteryAge: "2 years",
  },
  {
    year: 2019,
    make: "Mercedes-AMG",
    model: "C43",
    trim: "4MATIC",
    mileage: 38500,
    previousVisits: 3,
    previousRepairs: ["AMG performance brake inspection (Jan 2025)", "Air suspension check (Sep 2024)"],
    tireCondition: "Rear performance tires at 5/32 in, front at 6/32 in",
    brakeHistory: "Original AMG performance pads, inspected regularly",
    batteryAge: "3 years",
  },
  {
    year: 2021,
    make: "Audi",
    model: "A4",
    trim: "Quattro Premium",
    mileage: 29000,
    previousVisits: 1,
    previousRepairs: ["Factory-scheduled 20k service (Jun 2024)"],
    tireCondition: "All tires like-new, 8/32 in",
    brakeHistory: "Original pads, no service needed yet",
    batteryAge: "1 year",
  },
  {
    year: 2019,
    make: "Toyota",
    model: "Camry",
    trim: "SE",
    mileage: 54200,
    previousVisits: 2,
    previousRepairs: ["Tire rotation (Mar 2025)", "Battery terminal cleaning (Nov 2024)"],
    tireCondition: "All four tires at 7/32 in, even wear",
    brakeHistory: "No brake service on record",
    batteryAge: "2 years",
  },
];

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function lookupVehicleByVinOrPlate(vin: string, licensePlate: string): VinLookupResult {
  const key = (vin.trim() || licensePlate.trim() || "DEFAULT").toUpperCase();
  const index = hashString(key) % PROFILES.length;
  return PROFILES[index];
}
