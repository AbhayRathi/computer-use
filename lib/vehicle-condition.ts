// AutoPilot AI - Deterministic overall-condition heuristic for the Vehicle
// Health Summary card. Kept separate from the Nemotron recommendation so the
// condition badge always renders immediately, even before/without a
// successful AI call - demo reliability over AI-perfect formatting.

export type OverallCondition = "Excellent" | "Good" | "Fair" | "Poor" | "Unknown";

export function estimateOverallCondition(input: {
  mileage: number;
  previousVisits: number | null;
  tireCondition: string;
  brakeHistory: string;
  batteryAge: string;
}): OverallCondition {
  const hasAnySignal =
    input.mileage > 0 ||
    input.previousVisits !== null ||
    Boolean(input.tireCondition) ||
    Boolean(input.brakeHistory) ||
    Boolean(input.batteryAge);
  if (!hasAnySignal) return "Unknown";

  let score = 0; // higher = better condition

  if (input.mileage > 100000) score -= 2;
  else if (input.mileage > 60000) score -= 1;
  else if (input.mileage > 0 && input.mileage < 30000) score += 1;

  if (input.previousVisits !== null) {
    if (input.previousVisits >= 5) score -= 2;
    else if (input.previousVisits >= 3) score -= 1;
    else if (input.previousVisits <= 1) score += 1;
  }

  const tire = input.tireCondition.toLowerCase();
  if (/3\/32|2\/32|1\/32|replace/.test(tire)) score -= 1;
  else if (/like-new|8\/32|7\/32/.test(tire)) score += 1;

  const batteryYears = parseInt(input.batteryAge, 10);
  if (!isNaN(batteryYears)) {
    if (batteryYears >= 5) score -= 1;
    else if (batteryYears <= 1) score += 1;
  }

  if (score >= 2) return "Excellent";
  if (score >= 0) return "Good";
  if (score >= -2) return "Fair";
  return "Poor";
}

export const CONDITION_STYLES: Record<OverallCondition, { text: string; bg: string; border: string }> = {
  Excellent: { text: "#3F4935", bg: "#F2F5F0", border: "#D5DDD1" },
  Good: { text: "#2F5233", bg: "#F0F5F0", border: "#D2E0D3" },
  Fair: { text: "#B08A45", bg: "#FAF5F0", border: "#EADCC4" },
  Poor: { text: "#9B4A3F", bg: "#FBF1EF", border: "#EFD6D1" },
  Unknown: { text: "#6B675F", bg: "#F4F2EE", border: "#E3DFD6" },
};
