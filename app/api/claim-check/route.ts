import { NextResponse } from "next/server";
import { checkWithLlm, llmEnabled } from "@/lib/claim-check/llm";
import { runClaimCheck } from "@/lib/claim-check/run";
import { requestSchema } from "@/lib/claim-check/schema";
import { commuter } from "@/lib/data";
import { allow } from "@/lib/rate-limit";

export const maxDuration = 30;
const MAX_BODY_BYTES = 32 * 1024;

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!allow(ip)) {
    return NextResponse.json({ error: "Too many checks. Wait a minute and try again." }, { status: 429 });
  }
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "That is too long to check." }, { status: 413 });
  }
  const body: unknown = await req.json().catch(() => null);
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  }
  const { text, sourceType } = parsed.data;
  const result = await runClaimCheck(text, commuter, sourceType, llmEnabled() ? checkWithLlm : null, (name) =>
    console.warn(`claim-check: LLM unavailable (${name}), used rules`),
  );
  return NextResponse.json(result);
}
