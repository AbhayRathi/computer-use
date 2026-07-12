// AutoPilot AI - Nemotron LLM Client

export interface NemotronMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface NemotronOptions {
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  stop?: string[];
  timeoutMs?: number;
}

export interface NemotronResponse {
  content: string;
  model: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

/**
 * Call the Nemotron LLM via OpenAI-compatible chat/completions endpoint.
 * Returns null if Nemotron is disabled or token is missing, allowing API routes
 * to fall back to mock data.
 */
export async function callNemotron(
  messages: NemotronMessage[],
  options: NemotronOptions = {}
): Promise<NemotronResponse | null> {
  const enabled = process.env.NEMOTRON_ENABLED === "true";
  const token = process.env.NEMOTRON_GATEWAY_TOKEN;
  const baseUrl = process.env.NEMOTRON_BASE_URL || "http://127.0.0.1:8642/v1";
  const model = process.env.NEMOTRON_MODEL || "nvidia/nemotron-3-super-120b-a12b";

  // Guard: return null if not enabled or no token
  if (!enabled || !token) {
    console.log(
      "[Nemotron] Skipping API call:",
      !enabled ? "NEMOTRON_ENABLED is not true" : "NEMOTRON_GATEWAY_TOKEN is missing"
    );
    return null;
  }

  const url = `${baseUrl}/chat/completions`;

  const body = {
    model,
    messages,
    temperature: options.temperature ?? 0.7,
    max_tokens: options.maxTokens ?? 2048,
    top_p: options.topP ?? 0.9,
    ...(options.stop ? { stop: options.stop } : {}),
  };

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": ["Bearer", token].join(" "),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(options.timeoutMs ?? 30000),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      console.error(
        `[Nemotron] API error ${response.status}: ${errorText}`
      );
      return null;
    }

    const data = await response.json();

    if (!data.choices || data.choices.length === 0) {
      console.error("[Nemotron] No choices in response:", data);
      return null;
    }

    return {
      content: data.choices[0].message?.content || "",
      model: data.model || model,
      usage: data.usage,
    };
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.name === "TimeoutError" || error.name === "AbortError") {
        console.error(`[Nemotron] Request timed out after ${options.timeoutMs ?? 30000}ms`);
      } else {
        console.error("[Nemotron] Request failed:", error.message);
      }
    } else {
      console.error("[Nemotron] Unknown error:", error);
    }
    return null;
  }
}
