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
  allFolders: Folder[];
  materials: MaterialSet[];
  onGenerated: (material: MaterialSet) => void;
  onSelectFolder: (id: string) => void;
  onCreateSubfolder: (name: string, parentId: string) => void;
}

export function FolderDetail({
  folder,
  allFolders,
  materials,
  onGenerated,
  onSelectFolder,
  onCreateSubfolder,
}: FolderDetailProps) {
  const [tab, setTab] = useState<Tab>(materials.length === 0 ? "sources" : "summary");
  const [uploading, setUploading] = useState(false);
  const [addingSubfolder, setAddingSubfolder] = useState(false);
  const [subfolderName, setSubfolderName] = useState("");

  const parent = folder.parentId ? allFolders.find((f) => f.id === folder.parentId) : null;
  const subfolders = allFolders.filter((f) => f.parentId === folder.id);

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

  function submitSubfolder() {
    const trimmed = subfolderName.trim();
    if (!trimmed) return;
    onCreateSubfolder(trimmed, folder.id);
    setSubfolderName("");
    setAddingSubfolder(false);
  }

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
      <div className="px-4 md:px-8 pt-6">
        {parent && (
          <button
            onClick={() => onSelectFolder(parent.id)}
            className="text-xs text-ink-soft hover:text-teal mb-2"
          >
            ← {parent.name}
          </button>
        )}

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-serif font-semibold">{folder.name}</h2>
            <p className="text-sm text-ink-soft mt-1">
              {materials.length} materi di folder ini
              {subfolders.length > 0 ? ` · ${subfolders.length} subfolder` : ""}
            </p>
          </div>
          <button
            onClick={() => setUploading(true)}
            className="self-start px-4 py-2 text-sm border border-teal text-teal rounded hover:bg-teal hover:text-white transition-colors"
          >
            + Upload PDF
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2 flex-wrap">
          {subfolders.map((sf) => (
            <button
              key={sf.id}
              onClick={() => onSelectFolder(sf.id)}
              className="px-3 py-1.5 text-xs border border-line rounded-full hover:border-teal hover:text-teal transition-colors"
            >
              📁 {sf.name}
            </button>
          ))}

          {addingSubfolder ? (
            <span className="flex items-center gap-1">
              <input
                autoFocus
                value={subfolderName}
                onChange={(e) => setSubfolderName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") submitSubfolder();
                  if (e.key === "Escape") setAddingSubfolder(false);
                }}
                placeholder="Nama subfolder"
                className="px-2 py-1 text-xs border border-line rounded focus:border-teal outline-none"
              />
              <button
                onClick={submitSubfolder}
                className="px-2 py-1 text-xs border border-teal text-teal rounded"
              >
                Buat
              </button>
            </span>
          ) : (
            <button
              onClick={() => setAddingSubfolder(true)}
              className="px-3 py-1.5 text-xs border border-dashed border-line rounded-full text-ink-soft hover:border-teal hover:text-teal transition-colors"
            >
              + Subfolder
            </button>
          )}
        </div>
      </div>

      <nav className="mt-4 px-4 md:px-8 flex gap-1 border-b border-line overflow-x-auto whitespace-nowrap">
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
          Folder ini masih kosong. Klik "+ Upload PDF" untuk mulai
          {subfolders.length > 0 ? ", atau buka salah satu subfolder di atas." : "."}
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
