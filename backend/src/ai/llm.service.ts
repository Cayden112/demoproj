import { Injectable, Logger } from "@nestjs/common";

type JsonObject = Record<string, any>;

@Injectable()
export class LlmService {
  private readonly logger = new Logger(LlmService.name);

  private get apiKey() {
    const v = process.env.OPENAI_API_KEY;
    if (!v) return null;
    return v;
  }

  private get model() {
    const v = process.env.OPENAI_MODEL;
    if (!v) return "gpt-4.1-mini";
    return v;
  }

  private get mockMode() {
    const explicit = process.env.AI_MOCK_MODE;
    if (explicit && ["1", "true", "yes", "on"].includes(explicit.toLowerCase())) return true;
    // If no API key is configured, default to mock mode so local dev still works.
    return !this.apiKey;
  }

  private async sleep(ms: number) {
    return new Promise((r) => setTimeout(r, ms));
  }

  async generateStructuredJson(args: {
    systemPrompt: string;
    userPrompt: string;
    temperature?: number;
    maxRetries?: number;
    timeoutMs?: number;
  }): Promise<JsonObject> {
    if (this.mockMode) {
      this.logger.warn("AI_MOCK_MODE enabled (or OPENAI_API_KEY missing). Returning a mock JSON response.");
      return {
        mock: true,
        message:
          "Mock AI response. To enable real AI, set OPENAI_API_KEY in the backend environment (and optionally OPENAI_MODEL).",
        preview: args.userPrompt.slice(0, 800),
      };
    }

    const maxRetries = args.maxRetries ?? 3;
    const timeoutMs = args.timeoutMs ?? 45_000;
    const temperature = args.temperature ?? 0.2;

    let lastErr: unknown = null;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const resp = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: this.model,
            temperature,
            messages: [
              { role: "system", content: args.systemPrompt },
              { role: "user", content: args.userPrompt },
            ],
            // JSON mode: the model must return JSON parseable content.
            response_format: { type: "json_object" },
          }),
          signal: controller.signal,
        });

        if (!resp.ok) {
          const text = await resp.text().catch(() => "");
          // Retry on transient errors.
          if ([408, 409, 425, 429, 500, 502, 503, 504].includes(resp.status) && attempt < maxRetries) {
            const backoff = 600 * Math.pow(2, attempt) + Math.floor(Math.random() * 250);
            await this.sleep(backoff);
            continue;
          }

          throw new Error(`OpenAI request failed: ${resp.status} ${text}`);
        }

        const data = (await resp.json()) as any;
        const content = data?.choices?.[0]?.message?.content;
        if (typeof content !== "string") throw new Error("OpenAI response missing message content");

        return JSON.parse(content) as JsonObject;
      } catch (e) {
        lastErr = e;
        if (attempt >= maxRetries) break;
        const backoff = 600 * Math.pow(2, attempt) + Math.floor(Math.random() * 250);
        await this.sleep(backoff);
      } finally {
        clearTimeout(timeout);
      }
    }

    throw lastErr instanceof Error ? lastErr : new Error("LLM request failed");
  }
}

