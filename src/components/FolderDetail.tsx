import { useState } from "react";
import type { Folder, MaterialSet } from "@/types/material";
import { UploadView } from "./UploadView";
import { SummaryView } from "./SummaryView";
import { NotesView } from "./NotesView";
import { FlashcardView } from "./FlashcardView";
import { QuizView } from "./QuizView";

type Tab = "sources" | "summary" | "notes" | "flashcards" | "quiz";

const TAB_LABELS: Record<Tab, string> = {
  sources: "Sumber",
  summary: "Ringkasan",
  notes: "Catatan",
  flashcards: "Flashcard",
  quiz: "Kuis",
};

interface FolderDetailProps {
  folder: Folder;
  materials: MaterialSet[];
  onGenerated: (material: MaterialSet) => void;
}

export function FolderDetail({ folder, materials, onGenerated }: FolderDetailProps) {
  const [tab, setTab] = useState<Tab>(materials.length === 0 ? "sources" : "summary");
  const [uploading, setUploading] = useState(false);

  const allFlashcards = materials.flatMap((m) => m.flashcards);
  const allQuiz = materials.flatMap((m) => m.quiz);
  const summarySections = materials.map((m) => ({
    sourceFileName: m.sourceFileName,
    summary: m.summary,
  }));
  const notesSections = materials.map((m) => ({
    sourceFileName: m.sourceFileName,
    notes: m.notes,
  }));

  if (uploading) {
    return (
      <UploadView
        folderId={folder.id}
        folderName={folder.name}
        onGenerated={(material) => {
          onGenerated(material);
          setUploading(false);
          setTab("summary");
        }}
        onCancel={() => setUploading(false)}
      />
    );
  }

  return (
    <div>
      <div className="border-b border-line px-4 md:px-8 pt-6 pb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:pb-0">
        <div>
          <h2 className="text-2xl font-serif font-semibold">{folder.name}</h2>
          <p className="text-sm text-ink-soft mt-1">
            {materials.length} materi di folder ini
          </p>
        </div>
        <button
          onClick={() => setUploading(true)}
          className="self-start px-4 py-2 text-sm border border-teal text-teal rounded hover:bg-teal hover:text-white transition-colors"
        >
          + Upload PDF
        </button>
      </div>

      <nav className="px-4 md:px-8 flex gap-1 border-b border-line overflow-x-auto whitespace-nowrap">
        {(Object.keys(TAB_LABELS) as Tab[]).map((key) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-3 py-2.5 text-sm border-b-2 -mb-px transition-colors shrink-0 ${
              tab === key
                ? "border-teal text-ink font-medium"
                : "border-transparent text-ink-soft hover:text-ink"
            }`}
          >
            {TAB_LABELS[key]}
          </button>
        ))}
      </nav>

      {materials.length === 0 ? (
        <div className="max-w-xl mx-auto py-16 px-6 text-center text-ink-soft">
          Folder ini masih kosong. Klik "+ Upload PDF" untuk mulai.
        </div>
      ) : tab === "sources" ? (
        <ul className="px-4 md:px-8 py-6 flex flex-col gap-2">
          {materials.map((m) => (
            <li
              key={m.id}
              className="border border-line rounded px-4 py-3 text-sm flex flex-col sm:flex-row sm:justify-between gap-1"
            >
              <span>{m.title}</span>
              <span className="text-ink-soft break-all">{m.sourceFileName}</span>
            </li>
          ))}
        </ul>
      ) : tab === "summary" ? (
        <SummaryView title={folder.name} sections={summarySections} />
      ) : tab === "notes" ? (
        <NotesView title={folder.name} sections={notesSections} />
      ) : tab === "flashcards" ? (
        <FlashcardView title={folder.name} flashcards={allFlashcards} />
      ) : (
        <QuizView title={folder.name} quiz={allQuiz} />
      )}
    </div>
  );
}
