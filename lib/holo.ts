// AutoPilot AI - Holo Computer Use Integration

import { AgentTraceStep, PartOption } from "./types";
import { mockAgentTrace, mockPartOptions } from "./mock-data";
import { execSync } from "child_process";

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
    const result = execSync(`holo run "${prompt.replace(/"/g, '\\"')}"`, {
      timeout: holoTimeout,
      encoding: "utf-8",
      maxBuffer: 10 * 1024 * 1024, // 10MB buffer
    });

    // Parse Holo output - expects JSON output with trace and parts
    try {
      const parsed = JSON.parse(result);
      return {
        trace: parsed.trace || mockAgentTrace,
        parts: parsed.parts || mockPartOptions,
        raw: result,
      };
    } catch {
      // If output isn't JSON, return raw with cached parts
      console.warn("[Holo] Output was not valid JSON, using cached parts");
      return {
        trace: mockAgentTrace,
        parts: mockPartOptions,
        raw: result,
      };
    }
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
