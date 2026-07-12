// AutoPilot AI - Nemotron/Holo prompt templates and deterministic fallbacks.
// New/additive file; lib/nemotron.ts and lib/holo.ts remain untouched.
//
// The backend remains the orchestrator and the source of truth for money math:
// AI output is parsed into these schemas, but financial totals are always
// recomputed server-side from real catalog prices, never trusted verbatim from
// the model (same principle already applied to POST /api/orders).

import { RepairJob, RepairPlan, PartOption, Estimate, Recommendation } from "./types";
import { NemotronMessage } from "./nemotron";

export const LABOR_RATE = 95;
export const SHOP_FEES = 15;
export const TAX_RATE = 0.085;

function stripCodeFence(content: string): string {
  return content.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
}

// --- 1. repairPlannerPrompt ---

export const REPAIR_PLANNER_SYSTEM_PROMPT = `You are AutoPilot AI, an AI service advisor for an independent auto repair shop.
Given vehicle details, mileage, customer complaint, and budget preference, produce a repair plan.
Do not overdiagnose.
Do not claim certainty.
Do not say a repair is guaranteed.
Recommend parts needed for estimate preparation.
Return strict JSON only with:
{
  "repairCategory": string,
  "likelyIssue": string,
  "partsNeeded": string[],
  "supplierSearchPrompt": string,
  "advisorNotes": string,
  "safetyNotes": string,
  "confidence": number
}`;

interface RepairPlannerAIResult {
  repairCategory: string;
  likelyIssue: string;
  partsNeeded: string[];
  supplierSearchPrompt: string;
  advisorNotes: string;
  safetyNotes: string;
  confidence: number;
}

export function buildPlanRepairMessages(job: RepairJob): NemotronMessage[] {
  const { vehicle, complaint, customer } = job;
  return [
    { role: "system", content: REPAIR_PLANNER_SYSTEM_PROMPT },
    {
      role: "user",
      content:
        `Vehicle: ${vehicle.year} ${vehicle.make} ${vehicle.model}${vehicle.trim ? " " + vehicle.trim : ""}` +
        `${vehicle.mileage ? `, ${vehicle.mileage.toLocaleString()} miles` : ""}.\n` +
        `Customer complaint: "${complaint}"\n` +
        `Customer budget preference: ${customer.preferredBudget}.`,
    },
  ];
}

export function parsePlanRepairResponse(content: string): RepairPlannerAIResult | null {
  try {
    const parsed = JSON.parse(stripCodeFence(content));
    if (
      typeof parsed.repairCategory === "string" &&
      typeof parsed.likelyIssue === "string" &&
      Array.isArray(parsed.partsNeeded) &&
      parsed.partsNeeded.every((p: unknown) => typeof p === "string") &&
      typeof parsed.supplierSearchPrompt === "string" &&
      typeof parsed.advisorNotes === "string" &&
      typeof parsed.safetyNotes === "string" &&
      typeof parsed.confidence === "number"
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function mapPlannerResultToRepairPlan(result: RepairPlannerAIResult): RepairPlan {
  return {
    diagnosis: result.advisorNotes ? `${result.likelyIssue} ${result.advisorNotes}` : result.likelyIssue,
    recommendedActions: result.partsNeeded.length
      ? result.partsNeeded.map((p) => `Source and install: ${p}`)
      : ["Perform a full inspection to confirm the diagnosis before ordering parts."],
    parts: [],
    laborHours: 1.5,
    urgency: "medium",
    repairCategory: result.repairCategory,
    likelyIssue: result.likelyIssue,
    partsNeeded: result.partsNeeded,
    supplierSearchPrompt: result.supplierSearchPrompt,
    advisorNotes: result.advisorNotes,
    safetyNotes: result.safetyNotes,
    confidence: result.confidence,
  };
}

export function buildFallbackRepairPlan(job: RepairJob): RepairPlan {
  return {
    diagnosis:
      `The customer reports: "${job.complaint}". A hands-on inspection is recommended to confirm root cause; ` +
      `based on the reported symptoms, servicing the affected system is the most likely fix.`,
    recommendedActions: [
      "Perform a full visual and diagnostic inspection related to the reported symptom.",
      "Confirm root cause before ordering parts.",
      "Test drive to verify the complaint is reproducible.",
    ],
    parts: [],
    laborHours: 1.5,
    urgency: "medium",
  };
}

// --- 2. holoSupplierSearchPrompt ---

// Holo's CLI streams human-readable step panels to stdout, not structured
// output — there is no --json flag. These sentinels let the agent hand back
// a machine-parseable result as the very last thing it prints, which
// lib/holo.ts extracts by string search rather than trying to parse the
// entire (mostly prose) transcript as JSON.
export const HOLO_RESULT_START_MARKER = "===HOLO_RESULT_JSON===";
export const HOLO_RESULT_END_MARKER = "===END_HOLO_RESULT_JSON===";

export const HOLO_SUPPLIER_SEARCH_SYSTEM_PROMPT = `You are controlling a browser through Holo.
Open RockAuto or a supplier catalog and find compatible parts for the given vehicle and repair plan.
Collect for each part found:
- supplier
- brand
- part name and part number
- price
- shipping estimate / ETA if visible
- quality tier (economy, best-value, or premium)
- whether it is in stock
Do not purchase anything.
Do not enter payment information.
Stop before checkout.

When you are done searching, report your results by printing exactly the line
${HOLO_RESULT_START_MARKER}
followed immediately by a single strict JSON object (no markdown code fences, no commentary before or after it) matching this schema:
{
  "parts": [
    { "name": string, "partNumber": string, "brand": string, "category": string, "price": number, "rating": number | null, "source": string, "tier": "economy" | "best-value" | "premium", "inStock": boolean, "estimatedDelivery": string | null }
  ],
  "trace": [
    { "action": string, "description": string, "result": string | null }
  ]
}
Only "rating" and "estimatedDelivery" may be null. Every other field is required: "price" must always be a real number (your best reading of the price shown on the page, never null or a placeholder), and "partNumber"/"brand"/"category"/"source" must always be non-empty strings even if you have to use your best judgment from what was visible on screen.
Then print exactly the line
${HOLO_RESULT_END_MARKER}
as the very last thing you output. Nothing may come after it.`;

export function buildHoloSearchPrompt(job: RepairJob): string {
  const { vehicle } = job;
  // Deliberately scoped to exactly one part, first-match, no tier hunting.
  // Most of the live run time was Holo scrolling to find a specific
  // tier/quality banner (Economy/Daily Driver/Premium) on unfamiliar catalog
  // layouts (observed directly during testing: 6-9 min just for that). For a
  // short recorded demo, grabbing the very first matching result instead of
  // verifying tier placement cuts this down to roughly 30s-1min.
  const firstPart = job.repairPlan?.partsNeeded?.[0] ?? "front brake pads";
  const specifics =
    `Search RockAuto.com for parts for a ${vehicle.year} ${vehicle.make} ${vehicle.model}` +
    `${vehicle.trim ? " " + vehicle.trim : ""}.\n` +
    `Find exactly ONE part: "${firstPart}". Do not search any other part category (no rotors, no hardware kits, no other items). ` +
    `Do NOT scroll to compare tiers or verify pricing tiers - as soon as the results page loads and you see the very FIRST matching part with a price, immediately call answer() with that part and STOP. Speed matters more than finding the "best" option here.\n` +
    `Do not enter a zip code, shipping address, or any location info. Do not click "remember me," sign up, log in, or interact with any account/newsletter/cookie popup. Do not add anything to a cart. Do not click into the part's detail page for more specs. The moment you can see a name and a price for one matching part on the results list, that is enough - call answer() right then, before doing anything else on the page.`;

  return `${HOLO_SUPPLIER_SEARCH_SYSTEM_PROMPT}\n\n${specifics}`;
}

interface HoloPartResult {
  name: string;
  partNumber: string;
  brand: string;
  category: string;
  price: number;
  rating: number | null;
  source: string;
  tier: "economy" | "best-value" | "premium";
  inStock: boolean;
  estimatedDelivery: string | null;
}

interface HoloTraceResult {
  action: string;
  description: string;
  result: string | null;
}

export interface HoloSearchAIResult {
  parts: HoloPartResult[];
  trace: HoloTraceResult[];
}

function isHoloPartResult(p: unknown): p is HoloPartResult {
  if (typeof p !== "object" || p === null) return false;
  const part = p as Record<string, unknown>;
  return (
    typeof part.name === "string" &&
    typeof part.partNumber === "string" &&
    typeof part.brand === "string" &&
    typeof part.category === "string" &&
    typeof part.price === "number" &&
    typeof part.source === "string" &&
    (part.tier === "economy" || part.tier === "best-value" || part.tier === "premium") &&
    typeof part.inStock === "boolean"
  );
}

function isHoloTraceResult(t: unknown): t is HoloTraceResult {
  if (typeof t !== "object" || t === null) return false;
  const step = t as Record<string, unknown>;
  return typeof step.action === "string" && typeof step.description === "string";
}

function validateHoloResult(parsed: unknown): parsed is HoloSearchAIResult {
  if (typeof parsed !== "object" || parsed === null) return false;
  const candidate = parsed as Record<string, unknown>;
  return (
    Array.isArray(candidate.parts) &&
    Array.isArray(candidate.trace) &&
    candidate.parts.every(isHoloPartResult) &&
    candidate.trace.every(isHoloTraceResult)
  );
}

/**
 * Extract the sentinel-delimited JSON block from a raw Holo CLI transcript.
 * Returns null if the markers are missing or the enclosed JSON doesn't match
 * the expected shape, so callers can fall back to the Nemotron extraction pass.
 */
export function parseHoloOutput(output: string): HoloSearchAIResult | null {
  const startIdx = output.indexOf(HOLO_RESULT_START_MARKER);
  if (startIdx === -1) return null;
  const afterStart = output.slice(startIdx + HOLO_RESULT_START_MARKER.length);
  const endIdx = afterStart.indexOf(HOLO_RESULT_END_MARKER);
  const jsonText = (endIdx === -1 ? afterStart : afterStart.slice(0, endIdx)).trim();

  try {
    const parsed = JSON.parse(stripCodeFence(jsonText));
    return validateHoloResult(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

// --- Holo transcript extraction fallback ---
// Holo's computer-use agent is tuned to summarize its browsing for a human
// (its `answer()` call is prose/markdown), so it doesn't reliably comply with
// the sentinel-JSON instructions above. When that happens, hand the raw
// transcript to Nemotron - already proven to follow strict-JSON instructions -
// to extract the same schema from Holo's prose report instead of discarding it.

export const HOLO_EXTRACTION_SYSTEM_PROMPT = `You are extracting structured shopping results from a computer-use agent's raw transcript of browsing RockAuto.com for auto parts.
Read the transcript and identify every distinct part the agent found, with its price, brand, and tier if mentioned.
Return strict JSON only with:
{
  "parts": [ { "name": string, "partNumber": string, "brand": string, "category": string, "price": number, "rating": number | null, "source": string, "tier": "economy" | "best-value" | "premium", "inStock": boolean, "estimatedDelivery": string | null } ],
  "trace": [ { "action": string, "description": string, "result": string | null } ]
}
Only "rating" and "estimatedDelivery" may be null. Every other field is required and must never be null:
- "price" must always be a real number. If the exact price wasn't legible in the transcript, give your best estimate for that part/category/tier based on typical RockAuto pricing rather than using null or 0.
- "partNumber", "brand", "category" must be your best-effort reading from the transcript; if genuinely not mentioned, write a short reasonable description instead of leaving it null.
- "source" defaults to "RockAuto" if not stated. "inStock" defaults to true unless the transcript says otherwise.
Do not invent parts that are not mentioned in the transcript at all - only fill in missing *fields* for parts that were actually found.
Summarize the transcript's actions (navigation, searches, selections) into a concise trace of at most 15 steps describing what the agent did, in order.`;

export function buildHoloExtractionMessages(rawOutput: string): NemotronMessage[] {
  return [
    { role: "system", content: HOLO_EXTRACTION_SYSTEM_PROMPT },
    { role: "user", content: rawOutput.slice(0, 12000) },
  ];
}

export function parseHoloExtractionResponse(content: string): HoloSearchAIResult | null {
  try {
    const parsed = JSON.parse(stripCodeFence(content));
    return validateHoloResult(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

// --- 3. recommendationPrompt ---

export const RECOMMENDATION_SYSTEM_PROMPT = `You are AutoPilot AI, helping a service advisor choose parts and prepare a customer estimate.
Given repair plan, vehicle, complaint, budget preference, supplier part options, and the vehicle's service history:
- consider mileage, previous repairs, previous visit count, brake history, tire condition, battery age, customer budget, and your own estimate of overall vehicle condition
- select the best part option
- explain the tradeoff (repair worthiness): is this repair worth investing in given the vehicle's age/condition/history, or should the advisor consider delaying expensive work or discussing vehicle replacement instead
- calculate labor and estimate
- flag risks
- note any future maintenance the service history suggests will likely be needed soon
- require human approval before ordering
Never present any of this as an absolute fact or a guarantee - always explain your reasoning so a human advisor can judge it.
Your entire reply must be one valid JSON object. Never use a raw " character inside a string value (write measurements like inches as "in", not "); escape any quote you do need with \".
Return strict JSON only with:
{
  "selectedPartIds": string[],
  "recommendationSummary": string,
  "reasoning": string,
  "riskNotes": string[],
  "repairWorthiness": string,
  "futureMaintenanceNotes": string,
  "laborHours": number,
  "laborRate": number,
  "partsTotal": number,
  "laborTotal": number,
  "tax": number,
  "estimateTotal": number,
  "confidence": number
}
"repairWorthiness" is a short 1-2 sentence overall condition/worthiness judgment (e.g. "Fair condition; this repair is worthwhile, but avoid major drivetrain investment given mileage."). If appropriate given the vehicle's history, it's fine to recommend delaying an expensive repair or considering vehicle replacement instead - just explain why.
"futureMaintenanceNotes" is a short note on what the service history suggests will likely need attention soon.`;

interface RecommendationAIResult {
  selectedPartIds: string[];
  recommendationSummary: string;
  reasoning: string;
  riskNotes: string[];
  repairWorthiness?: string;
  futureMaintenanceNotes?: string;
  laborHours: number;
  laborRate: number;
  partsTotal: number;
  laborTotal: number;
  tax: number;
  estimateTotal: number;
  confidence: number;
}

function describeVehicleHistory(job: RepairJob): string {
  const { vehicle } = job;
  const lines: string[] = [];
  if (vehicle.mileage) lines.push(`Mileage: ${vehicle.mileage.toLocaleString()} miles.`);
  if (vehicle.previousVisits !== undefined) lines.push(`Previous shop visits: ${vehicle.previousVisits}.`);
  if (vehicle.previousRepairs?.length) lines.push(`Previous repairs: ${vehicle.previousRepairs.join("; ")}.`);
  if (vehicle.brakeHistory) lines.push(`Brake history: ${vehicle.brakeHistory}.`);
  if (vehicle.tireCondition) lines.push(`Tire condition: ${vehicle.tireCondition}.`);
  if (vehicle.batteryAge) lines.push(`Battery age: ${vehicle.batteryAge}.`);
  return lines.length ? lines.join("\n") : "No service history on file.";
}

export function buildRecommendMessages(job: RepairJob, sourcedParts: PartOption[]): NemotronMessage[] {
  return [
    { role: "system", content: RECOMMENDATION_SYSTEM_PROMPT },
    {
      role: "user",
      content:
        `Vehicle: ${job.vehicle.year} ${job.vehicle.make} ${job.vehicle.model}.\n` +
        `Complaint: "${job.complaint}"\n` +
        `Budget preference: ${job.customer.preferredBudget}.\n` +
        `Service history:\n${describeVehicleHistory(job)}\n` +
        `Available part options:\n` +
        sourcedParts
          .map((p) => `- id=${p.id} ${p.brand} ${p.name} (${p.tier}) $${p.price.toFixed(2)}, category=${p.category}`)
          .join("\n"),
    },
  ];
}

export function parseRecommendResponse(content: string): RecommendationAIResult | null {
  try {
    const parsed = JSON.parse(stripCodeFence(content));
    if (
      Array.isArray(parsed.selectedPartIds) &&
      parsed.selectedPartIds.every((id: unknown) => typeof id === "string") &&
      typeof parsed.recommendationSummary === "string" &&
      typeof parsed.reasoning === "string" &&
      Array.isArray(parsed.riskNotes) &&
      typeof parsed.laborHours === "number" &&
      typeof parsed.confidence === "number"
    ) {
      // repairWorthiness/futureMaintenanceNotes are bonus fields, not
      // required for validation - an otherwise-valid response shouldn't be
      // discarded just because the model omitted these two extra strings.
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function buildFallbackReason(part: PartOption): string {
  const ratingText = part.rating ? ` with a ${part.rating.toFixed(1)}★ rating` : "";
  return `${part.brand} ${part.name} matches the ${part.tier} tier at $${part.price.toFixed(2)}${ratingText}.`;
}

// Server-authoritative money math — never trust AI arithmetic for customer totals.
export function computeEstimateTotals(
  parts: PartOption[],
  laborHours: number
): Pick<Estimate, "partsTotal" | "laborTotal" | "tax" | "grandTotal"> {
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const partsTotal = round2(parts.reduce((sum, p) => sum + p.price, 0));
  const laborTotal = round2(laborHours * LABOR_RATE);
  const subtotal = partsTotal + laborTotal + SHOP_FEES;
  const tax = round2(subtotal * TAX_RATE);
  const grandTotal = round2(subtotal + tax);
  return { partsTotal, laborTotal, tax, grandTotal };
}

export function buildRecommendations(
  parts: PartOption[],
  aiResult: RecommendationAIResult | null
): Recommendation[] {
  return parts.map((part) => ({
    partId: part.id,
    reason: aiResult?.reasoning || buildFallbackReason(part),
    confidence: aiResult?.confidence ?? 0.75,
    tier: part.tier,
  }));
}
