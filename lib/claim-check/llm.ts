import "server-only";
import { google } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import type { Product, SourceType } from "../types";
import { systemPrompt, userPrompt } from "./prompt";
import { llmOutputSchema, type Claim } from "./schema";

export const DEFAULT_MODEL = "gemini-3.8-flash";
export const LLM_TIMEOUT_MS = 15_000;

export const llmEnabled = () => Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY);

export async function checkWithLlm(text: string, product: Product, sourceType: SourceType): Promise<Claim[]> {
  const { output } = await generateText({
    model: google(process.env.GEMINI_MODEL || DEFAULT_MODEL),
    output: Output.object({ schema: llmOutputSchema }),
    system: systemPrompt(product),
    prompt: userPrompt(text, sourceType),
    maxRetries: 0,
    maxOutputTokens: 8192,
    abortSignal: AbortSignal.timeout(LLM_TIMEOUT_MS),
    providerOptions: { google: { thinkingConfig: { thinkingLevel: "low" } } },
  });
  return output.claims;
}
