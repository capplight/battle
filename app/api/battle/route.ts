import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { NextResponse } from "next/server";
import { BattleSchema, SYSTEM, isAlternating, toSuno } from "@/lib/battle";

export const maxDuration = 300;

const client = new Anthropic();

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { a?: string; b?: string; hint?: string };
  const a = String(body.a ?? "").trim();
  const b = String(body.b ?? "").trim();
  const hint = String(body.hint ?? "").trim();
  if (!a || !b) return NextResponse.json({ error: "Впишите обоих соперников" }, { status: 400 });
  if (a.length > 60 || b.length > 60 || hint.length > 300) {
    return NextResponse.json({ error: "Слишком длинно: соперник до 60 символов, подсказка до 300" }, { status: 400 });
  }

  try {
    const response = await client.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      system: SYSTEM,
      output_config: { effort: "medium", format: zodOutputFormat(BattleSchema) },
      messages: [{ role: "user", content: `A: ${a}\nB: ${b}${hint ? `\nПодсказка, о чём подколы: ${hint}` : ""}` }],
    });
    if (response.stop_reason === "refusal") {
      return NextResponse.json({ refused: "Такой баттл не напишем. Попробуйте других соперников." });
    }
    const raw = response.parsed_output;
    if (!raw) return NextResponse.json({ error: "Не получилось, попробуйте ещё раз" }, { status: 502 });
    if (!raw.allowed) return NextResponse.json({ refused: raw.reason || "Такой баттл не напишем. Попробуйте других соперников." });
    if (!isAlternating(raw)) return NextResponse.json({ error: "Не получилось, попробуйте ещё раз" }, { status: 502 });
    return NextResponse.json({ battle: { ...toSuno(raw, a, b), hint } });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) {
      return NextResponse.json({ error: "Слишком много запросов, подождите минуту" }, { status: 429 });
    }
    console.error("battle", e instanceof Anthropic.APIError ? e.status : e);
    return NextResponse.json({ error: "Не получилось, попробуйте ещё раз" }, { status: 502 });
  }
}
