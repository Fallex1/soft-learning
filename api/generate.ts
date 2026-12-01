import type { VercelRequest, VercelResponse } from "@vercel/node";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

// OpenRouter tries these in order within a single request and
// automatically falls back to the next one if a model is rate-limited
// or unavailable — one API key covers all of them.
// Override with a comma-separated list via OPENROUTER_MODELS.
// Full list of free models: https://openrouter.ai/models?max_price=0
const DEFAULT_MODELS = [
  "meta-llama/llama-3.3-70b-instruct:free",
  "google/gemini-2.0-flash-exp:free",
  "qwen/qwen-2.5-72b-instruct:free",
];

function getOpenRouterModels(): string[] {
  const fromEnv = process.env.OPENROUTER_MODELS;
  const models = fromEnv
    ? fromEnv.split(",").map((m) => m.trim()).filter(Boolean)
    : DEFAULT_MODELS;

  // OpenRouter rejects a "models" fallback array with more than 3 items.
  return models.slice(0, 3);
}

const GEMINI_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING" },
    summary: { type: "STRING" },
    notes: { type: "STRING" },
    flashcards: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { front: { type: "STRING" }, back: { type: "STRING" } },
        required: ["front", "back"],
      },
    },
    quiz: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          question: { type: "STRING" },
          options: { type: "ARRAY", items: { type: "STRING" } },
          correctIndex: { type: "INTEGER" },
          explanation: { type: "STRING" },
        },
        required: ["question", "options", "correctIndex", "explanation"],
      },
    },
  },
  required: ["title", "summary", "notes", "flashcards", "quiz"],
};

const PROMPT_INSTRUCTIONS = `Kamu adalah asisten belajar. Berdasarkan teks materi di bawah, buatkan:
- title: judul singkat topik materi ini
- summary: ringkasan 2-4 paragraf inti materi
- notes: catatan belajar lebih detail, boleh pakai heading/bullet dalam format markdown sederhana
- flashcards: buat SEBANYAK MUNGKIN kartu istilah/konsep dari materi (minimal 15, idealnya 25-40 kalau materinya panjang seperti daftar istilah/kosakata — usahakan satu kartu per istilah/baris penting, jangan cuma ambil sebagian). front = pertanyaan/istilah, back = jawaban/penjelasan singkat (1 kalimat pendek saja, biar muat banyak kartu)
- quiz: 10-20 soal pilihan ganda (4 opsi) dari materi yang sama, dengan correctIndex (index jawaban benar, mulai dari 0) dan explanation singkat kenapa jawaban itu benar

Balas HANYA dengan JSON valid, tanpa teks lain di luar JSON, berbentuk persis:
{"title": string, "summary": string, "notes": string, "flashcards": [{"front": string, "back": string}], "quiz": [{"question": string, "options": string[], "correctIndex": number, "explanation": string}]}

Jawab dalam Bahasa Indonesia, berdasarkan isi teks — jangan mengarang fakta yang tidak ada di teks. Kalau materinya berupa daftar panjang (misal tabel kosakata), prioritaskan membuat flashcard untuk sebanyak mungkin baris daripada menulis notes/summary yang panjang.`;

class ProviderError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

function stripCodeFence(raw: string): string {
  return raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
}

async function callGemini(text: string, apiKey: string) {
  const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: `${PROMPT_INSTRUCTIONS}\n\n--- TEKS MATERI ---\n${text}` }],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: GEMINI_RESPONSE_SCHEMA,
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new ProviderError(`Gemini API error ${res.status}: ${body.slice(0, 300)}`, res.status);
  }

  const data = await res.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof raw !== "string") {
    throw new ProviderError("Respons Gemini tidak berisi teks yang diharapkan.");
  }
  return JSON.parse(stripCodeFence(raw));
}

async function callOpenRouter(text: string, apiKey: string, useJsonMode: boolean) {
  const res = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      // Passing an array lets OpenRouter fall back to the next model
      // automatically if the first one is rate-limited or down.
      models: getOpenRouterModels(),
      ...(useJsonMode ? { response_format: { type: "json_object" } } : {}),
      messages: [
        {
          role: "user",
          content: `${PROMPT_INSTRUCTIONS}\n\n--- TEKS MATERI ---\n${text}`,
        },
      ],
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new ProviderError(`OpenRouter API error ${res.status}: ${body.slice(0, 300)}`, res.status);
  }

  const data = await res.json();
  const raw = data?.choices?.[0]?.message?.content;
  if (typeof raw !== "string") {
    throw new ProviderError("Respons OpenRouter tidak berisi teks yang diharapkan.");
  }
  return JSON.parse(stripCodeFence(raw));
}

/** Falls back to unstructured JSON mode if a model rejects response_format
 * outright (some free models on OpenRouter don't support structured outputs). */
async function callOpenRouterWithFallback(text: string, apiKey: string) {
  try {
    return await callOpenRouter(text, apiKey, true);
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (message.includes("structured-outputs") || message.includes("does not support feature")) {
      return await callOpenRouter(text, apiKey, false);
    }
    throw err;
  }
}

/** Collects every GEMINI_API_KEY_N (1 through 10) that's actually set,
 * in order — so adding a 3rd, 4th, etc. account never needs a code
 * change, just another environment variable. Also accepts a bare
 * GEMINI_API_KEY for backward compatibility with older setups. */
function getGeminiKeys(): string[] {
  const keys: string[] = [];
  const legacy = process.env.GEMINI_API_KEY;
  if (legacy) keys.push(legacy);

  for (let i = 1; i <= 10; i++) {
    const key = process.env[`GEMINI_API_KEY_${i}`];
    if (key) keys.push(key);
  }
  return keys;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Basic origin check for abuse protection
  const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(",") || [];
  const origin = req.headers.origin;
  if (origin && allowedOrigins.length > 0) {
    const isAllowed = allowedOrigins.some((allowed) => origin.includes(allowed));
    if (!isAllowed) {
      res.status(403).json({ error: "Request dari origin yang tidak diizinkan." });
      return;
    }
  }

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const geminiKeys = getGeminiKeys();
  const openRouterKey = process.env.OPENROUTER_API_KEY;

  if (geminiKeys.length === 0 && !openRouterKey) {
    res.status(500).json({
      error:
        "Belum ada API key AI yang diset di server (GEMINI_API_KEY_1, GEMINI_API_KEY_2, dst, atau OPENROUTER_API_KEY).",
    });
    return;
  }

  const text = req.body?.text;
  if (typeof text !== "string" || text.trim().length === 0) {
    res.status(400).json({ error: "Field 'text' kosong atau tidak valid." });
    return;
  }

  // Try each Gemini key in order, then OpenRouter (which itself tries
  // up to 3 models) as the final fallback. First one to succeed wins.
  const attempts: Array<{ label: string; run: () => Promise<unknown> }> = geminiKeys.map(
    (key, i) => ({ label: `gemini-${i + 1}`, run: () => callGemini(text, key) })
  );
  if (openRouterKey)
    attempts.push({ label: "openrouter", run: () => callOpenRouterWithFallback(text, openRouterKey) });

  const errors: string[] = [];

  for (const attempt of attempts) {
    try {
      const result = await attempt.run();
      console.log(
        `[generate] success via ${attempt.label}:`,
        JSON.stringify({
          hasTitle: typeof (result as any)?.title === "string",
          hasSummary: typeof (result as any)?.summary === "string",
          hasNotes: typeof (result as any)?.notes === "string",
          flashcardsCount: Array.isArray((result as any)?.flashcards)
            ? (result as any).flashcards.length
            : "not an array",
          quizCount: Array.isArray((result as any)?.quiz) ? (result as any).quiz.length : "not an array",
        })
      );
      res.setHeader("X-AI-Provider", attempt.label);
      res.status(200).json(result);
      return;
    } catch (err) {
      const message = err instanceof Error ? err.message : `${attempt.label} gagal.`;
      console.log(`[generate] ${attempt.label} failed:`, message);
      errors.push(`${attempt.label}: ${message}`);
    }
  }

  res.status(502).json({ error: `Semua provider AI gagal. ${errors.join(" | ")}` });
}
