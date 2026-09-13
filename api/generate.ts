import type { VercelRequest, VercelResponse } from "@vercel/node";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

// OpenRouter tries these in order within a single request and
// automatically falls back to the next one if a model is rate-limited
// or unavailable — one API key covers all of them.
// Override with a comma-separated list via OPENROUTER_MODELS.
// Full list of free models: https://openrouter.ai/models?max_price=0
const DEFAULT_MODELS = [
  "inclusionai/ling-3.0-flash-vl:free",
  "thinkingmachines/inkling:free",
  "google/gemma-4-26b-a4b-it:free",
  "nvidia/nemotron-3-super-120b-a12b:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "thinkingmachines/inkling:free",
  "thinkingmachines/inkling-small:free"
];

function getModels(): string[] {
  const fromEnv = process.env.OPENROUTER_MODELS;
  if (!fromEnv) return DEFAULT_MODELS;
  return fromEnv
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
}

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

async function callOpenRouter(text: string, apiKey: string) {
  const res = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      // Passing an array lets OpenRouter fall back to the next model
      // automatically if the first one is rate-limited or down.
      models: getModels(),
      response_format: { type: "json_object" },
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
  return JSON.parse(raw);
}

/** Retries once — the model occasionally returns slightly malformed
 * JSON on the first try. */
async function callOpenRouterWithRetry(text: string, apiKey: string) {
  try {
    return await callOpenRouter(text, apiKey);
  } catch {
    return await callOpenRouter(text, apiKey);
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "OPENROUTER_API_KEY belum diset di server." });
    return;
  }

  const text = req.body?.text;
  if (typeof text !== "string" || text.trim().length === 0) {
    res.status(400).json({ error: "Field 'text' kosong atau tidak valid." });
    return;
  }

  try {
    const result = await callOpenRouterWithRetry(text, apiKey);
    res.status(200).json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal generate materi.";
    res.status(502).json({ error: message });
  }
}
