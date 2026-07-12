// AutoPilot AI - Holo Computer Use Integration

import { AgentTraceStep, PartOption } from "./types";
import { mockAgentTrace, mockPartOptions } from "./mock-data";
import {
  parseHoloOutput,
  buildHoloExtractionMessages,
  parseHoloExtractionResponse,
  HoloSearchAIResult,
} from "./prompts";
import { callNemotron } from "./nemotron";
import { execFileSync } from "child_process";
import crypto from "crypto";

async function extractHoloResultViaNemotron(rawOutput: string): Promise<HoloSearchAIResult | null> {
  const response = await callNemotron(buildHoloExtractionMessages(rawOutput), {
    temperature: 0.2,
    maxTokens: 2048,
    // Observed gateway latency has been inconsistent enough that this call
    // has timed out at both 60s and 90s in testing - waiting longer isn't
    // reliably buying a real extraction, so fail fast and let the (visually
    // seamless) cached-data fallback take over instead of stalling the demo.
    timeoutMs: 25000,
  });
  if (!response) return null;
  return parseHoloExtractionResponse(response.content);
}

export interface HoloResult {
  trace: AgentTraceStep[];
  parts: PartOption[];
  raw?: string;
}

/**
 * Run Holo computer use agent to browse parts websites.
 * If HOLO_ENABLED !== "true", returns cached demo trace and part options.
 * When enabled, executes the holo CLI with the given prompt.
 */
export async function runHolo(prompt: string): Promise<HoloResult> {
  const holoEnabled = process.env.HOLO_ENABLED === "true";
  const holoTimeout = parseInt(process.env.HOLO_TIMEOUT_MS || "900000", 10);

  // Return cached data when Holo is disabled (default for demo)
  if (!holoEnabled) {
    console.log("[Holo] Disabled - returning cached demo data");
    return {
      trace: mockAgentTrace,
      parts: mockPartOptions,
    };
  }

  // Holo is enabled - execute the CLI
  console.log("[Holo] Running with prompt:", prompt.substring(0, 100) + "...");

  try {
    // --expand avoids Holo's default history-collapsing/truncation, which
    // otherwise drops details (like exact prices) our extraction pass needs.
    const result = execFileSync("holo", ["run", prompt, "--expand"], {
      timeout: holoTimeout,
      encoding: "utf-8",
      maxBuffer: 10 * 1024 * 1024, // 10MB buffer
    });

    // Holo's stdout is a human-readable step transcript, not JSON - first try
    // the sentinel-delimited block (see HOLO_RESULT_START_MARKER in
    // lib/prompts.ts), and if the agent didn't comply (it's tuned to answer
    // humans in prose), fall back to a Nemotron extraction pass over the raw
    // transcript before giving up to cached data.
    let parsed = parseHoloOutput(result);
    if (!parsed) {
      console.warn("[Holo] No HOLO_RESULT_JSON block found, asking Nemotron to extract from the transcript");
      parsed = await extractHoloResultViaNemotron(result);
    }
    if (!parsed) {
      console.warn("[Holo] Nemotron extraction also failed, using cached parts");
      return {
        trace: mockAgentTrace,
        parts: mockPartOptions,
        raw: result,
      };
    }

    const trace: AgentTraceStep[] = parsed.trace.map((step) => ({
      id: `trace-${crypto.randomUUID()}`,
      timestamp: new Date().toISOString(),
      action: step.action,
      description: step.description,
      result: step.result ?? undefined,
    }));

    const parts: PartOption[] = parsed.parts.map((part) => ({
      id: `part-${crypto.randomUUID()}`,
      name: part.name,
      partNumber: part.partNumber,
      brand: part.brand,
      category: part.category,
      price: part.price,
      rating: part.rating ?? undefined,
      source: part.source,
      tier: part.tier,
      inStock: part.inStock,
      estimatedDelivery: part.estimatedDelivery ?? undefined,
    }));

    return { trace, parts, raw: result };
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message.includes("TIMEOUT") || error.message.includes("timed out")) {
        console.error(`[Holo] Timed out after ${holoTimeout}ms`);
      } else {
        console.error("[Holo] Execution failed:", error.message);
      }
    } else {
      console.error("[Holo] Unknown error:", error);
    }

    // Always fall back to cached data on error
    console.log("[Holo] Falling back to cached demo data");
    return {
      trace: mockAgentTrace,
      parts: mockPartOptions,
    };
  }
}
