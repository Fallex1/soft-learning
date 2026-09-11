import { useRef, useState } from "react";
import { extractPdfText } from "@/lib/pdfExtract";
import { generateMaterial } from "@/lib/api";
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
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setError(null);
    setFileName(file.name);

    if (file.type !== "application/pdf") {
      setStatus("error");
      setError("File harus berformat PDF.");
      return;
    }

    try {
      setStatus("reading");
      const text = await extractPdfText(file);

      setStatus("generating");
      const material = await generateMaterial(text, file.name, folderId);

      onGenerated(material);
      setStatus("idle");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Terjadi kesalahan yang tidak diketahui.");
    }
  }

  const isBusy = status === "reading" || status === "generating";

  return (
    <div className="max-w-xl mx-auto py-16 px-6">
      <h2 className="text-2xl font-serif font-semibold mb-2">Upload PDF ke {folderName}</h2>
      <p className="text-ink-soft mb-8">
        Materi akan ditambahkan ke ringkasan, catatan, flashcard, dan kuis folder ini.
      </p>

      <div
        className="border border-dashed border-line rounded-md px-6 py-10 text-center cursor-pointer hover:border-teal transition-colors"
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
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
