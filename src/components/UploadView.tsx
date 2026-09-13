import { useRef, useState } from "react";
import { extractPdfText, extractPdfLines } from "@/lib/pdfExtract";
import { generateMaterial } from "@/lib/api";
import { parseVocabLines, parseVocabTxt, buildVocabQuiz } from "@/lib/vocabParse";
import type { MaterialSet } from "@/types/material";

interface UploadViewProps {
  folderId: string;
  folderName: string;
  onGenerated: (material: MaterialSet) => void;
}

type Status = "idle" | "reading" | "generating" | "error";

export function UploadView({ folderId, folderName, onGenerated }: UploadViewProps) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [vocabMode, setVocabMode] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleVocabMode(file: File) {
    setStatus("reading");

    let pairs;
    if (file.name.toLowerCase().endsWith(".txt")) {
      const text = await file.text();
      pairs = parseVocabTxt(text);
    } else {
      const lines = await extractPdfLines(file);
      pairs = parseVocabLines(lines);
    }

    if (pairs.length === 0) {
      throw new Error(
        file.name.toLowerCase().endsWith(".txt")
          ? "Tidak ada baris valid (format: kata | arti) di file ini."
          : "Tidak ada baris tabel kosakata yang bisa dikenali di PDF ini. Coba format ulang jadi file .txt (satu baris: kata | arti) untuk hasil yang pasti akurat."
      );
    }

    const quiz = buildVocabQuiz(pairs);
    const material: MaterialSet = {
      id: crypto.randomUUID(),
      folderId,
      title: file.name.replace(/\.(pdf|txt)$/i, ""),
      sourceFileName: file.name,
      createdAt: new Date().toISOString(),
      summary: `Daftar kosakata dari "${file.name}", berisi ${pairs.length} kata/istilah.`,
      notes: pairs.map((p) => `- **${p.front}** — ${p.back}`).join("\n"),
      flashcards: pairs.map((p) => ({ id: crypto.randomUUID(), ...p })),
      quiz: quiz.map((q) => ({ id: crypto.randomUUID(), ...q })),
    };

    onGenerated(material);
  }

  async function handleAiMode(file: File) {
    setStatus("reading");
    const text = await extractPdfText(file);

    setStatus("generating");
    const material = await generateMaterial(text, file.name, folderId);
    onGenerated(material);
  }

  async function handleFile(file: File) {
    setError(null);
    setFileName(file.name);

    const isPdf = file.type === "application/pdf";
    const isTxt = file.name.toLowerCase().endsWith(".txt");

    if (vocabMode ? !isPdf && !isTxt : !isPdf) {
      setStatus("error");
      setError(vocabMode ? "File harus PDF atau .txt." : "File harus berformat PDF.");
      return;
    }

    try {
      if (vocabMode) {
        await handleVocabMode(file);
      } else {
        await handleAiMode(file);
      }
      setStatus("idle");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Terjadi kesalahan yang tidak diketahui.");
    }
  }

  const isBusy = status === "reading" || status === "generating";

  return (
    <div className="max-w-xl mx-auto py-10 md:py-16 px-4 md:px-6">
      <h2 className="text-2xl font-serif font-semibold mb-2">Upload PDF ke {folderName}</h2>
      <p className="text-ink-soft mb-4">
        Materi akan ditambahkan ke ringkasan, catatan, flashcard, dan kuis folder ini.
      </p>

      <label className="flex items-start gap-2 mb-6 text-sm cursor-pointer">
        <input
          type="checkbox"
          checked={vocabMode}
          onChange={(e) => setVocabMode(e.target.checked)}
          className="mt-0.5"
        />
        <span>
          <span className="font-medium">Mode Kosakata</span> — untuk PDF tabel kata-arti,
          atau (lebih akurat) file <span className="font-mono">.txt</span> dengan satu kata
          per baris berformat <span className="font-mono">kata | arti</span>, misal:
          <br />
          <span className="font-mono text-xs block mt-1 bg-paper px-2 py-1 rounded whitespace-pre-line">
            der Vater | Ayah{"\n"}Hallo | Halo
          </span>
          Semua baris langsung jadi flashcard tanpa AI, jadi tidak ada batas jumlah.
        </span>
      </label>

      <div
        className="border border-dashed border-line rounded-md px-6 py-10 text-center cursor-pointer hover:border-teal transition-colors"
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept={vocabMode ? "application/pdf,.txt,text/plain" : "application/pdf"}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />

        {status === "idle" && (
          <p className="text-sm text-ink-soft">
            Klik untuk pilih file PDF{fileName ? `, atau ganti dari "${fileName}"` : ""}
          </p>
        )}
        {status === "reading" && (
          <p className="text-sm text-teal">Membaca teks dari {fileName}…</p>
        )}
        {status === "generating" && (
          <p className="text-sm text-teal">
            Membuat ringkasan, catatan, flashcard, dan kuis dari {fileName}…
          </p>
        )}
        {status === "error" && (
          <p className="text-sm text-ink-soft">Klik untuk coba upload lagi</p>
        )}
      </div>

      {isBusy && (
        <div className="mt-4 h-1 w-full bg-line rounded overflow-hidden">
          <div className="h-full w-1/3 bg-teal animate-pulse" />
        </div>
      )}

      {error && (
        <p className="mt-4 text-sm text-coral border border-coral/30 bg-coral/5 rounded px-3 py-2">
          {error}
        </p>
      )}
    </div>
  );
}
