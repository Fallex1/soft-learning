import { useState } from "react";
import type { Folder, MaterialSet } from "@/types/material";
import { UploadView } from "./UploadView";
import { SummaryView } from "./SummaryView";
import { NotesView } from "./NotesView";
import { FlashcardView } from "./FlashcardView";
import { QuizView } from "./QuizView";
import { deleteFolder, renameFolder, exportData, importData, deleteMaterial } from "@/lib/storage";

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
  onFoldersChanged: () => void;
}

export function FolderDetail({
  folder,
  allFolders,
  materials,
  onGenerated,
  onSelectFolder,
  onCreateSubfolder,
  onFoldersChanged,
}: FolderDetailProps) {
  const [tab, setTab] = useState<Tab>(materials.length === 0 ? "sources" : "summary");
  const [uploading, setUploading] = useState(false);
  const [addingSubfolder, setAddingSubfolder] = useState(false);
  const [subfolderName, setSubfolderName] = useState("");
  const [editingFolder, setEditingFolder] = useState(false);
  const [folderName, setFolderName] = useState(folder.name);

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

  function handleRenameFolder() {
    const trimmed = folderName.trim();
    if (!trimmed || trimmed === folder.name) {
      setEditingFolder(false);
      return;
    }
    try {
      renameFolder(folder.id, trimmed);
      setEditingFolder(false);
      onFoldersChanged();
    } catch (e) {
      alert("Gagal menyimpan nama folder. Mungkin penyimpanan penuh.");
    }
  }

  function handleDeleteFolder() {
    if (confirm(`Hapus folder "${folder.name}" beserta semua subfolder dan materinya?`)) {
      try {
        deleteFolder(folder.id);
        onFoldersChanged();
        onSelectFolder(allFolders.find(f => !f.parentId)?.id || "");
      } catch (e) {
        alert("Gagal menghapus folder. Mungkin penyimpanan penuh. Silakan export data dulu.");
      }
    }
  }

  function handleExport() {
    const json = exportData();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `soft-learning-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handleImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        importData(e.target?.result as string);
        onFoldersChanged();
        alert("Data berhasil diimport.");
      } catch (err) {
        alert(err instanceof Error ? err.message : "Gagal mengimport data.");
      }
    };
    reader.readAsText(file);
  }

  function handleDeleteMaterial(id: string) {
    if (confirm("Hapus materi ini?")) {
      try {
        deleteMaterial(id);
        onFoldersChanged();
      } catch (e) {
        alert("Gagal menghapus materi.");
      }
    }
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
            className="text-xs text-ink-soft hover:text-teal mb-2 glass-btn px-2 py-1 rounded-md"
          >
            ← {parent.name}
          </button>
        )}

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            {editingFolder ? (
              <div className="flex items-center gap-2">
                <input
                  value={folderName}
                  onChange={(e) => setFolderName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleRenameFolder()}
                  className="text-2xl font-sans font-semibold glass-input px-2 py-1 rounded-md"
                  autoFocus
                />
                <button onClick={handleRenameFolder} className="text-sm text-teal glass-btn px-2 py-1 rounded-md">Simpan</button>
                <button onClick={() => setEditingFolder(false)} className="text-sm text-ink-soft glass-btn px-2 py-1 rounded-md">Batal</button>
              </div>
            ) : (
              <h2 className="text-2xl font-sans font-semibold">{folder.name}</h2>
            )}
            <p className="text-sm text-ink-soft mt-1">
              {materials.length} materi di folder ini
              {subfolders.length > 0 ? ` · ${subfolders.length} subfolder` : ""}
            </p>
          </div>
          <div className="flex gap-2 self-start">
            <button
              onClick={() => setUploading(true)}
              className="px-5 py-2.5 text-sm font-medium text-white glass-btn rounded-md hover:bg-teal/80 hover:border-teal shadow-[0_0_12px_rgba(45,212,191,0.35)] transition-all"
            >
              + Upload PDF
            </button>
            <button onClick={() => setEditingFolder(true)} className="px-3 py-2.5 text-sm glass-btn rounded-md">Rename</button>
            <button onClick={handleDeleteFolder} className="px-3 py-2.5 text-sm text-coral glass-btn rounded-md border-coral/30">Hapus</button>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 flex-wrap">
          {subfolders.map((sf) => (
            <button
              key={sf.id}
              onClick={() => onSelectFolder(sf.id)}
              className="px-3 py-1.5 text-xs text-ink glass-btn rounded-md hover:border-teal hover:text-teal transition-colors"
            >
              {sf.name}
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
                className="px-2 py-1 text-xs glass-input rounded-md focus:border-teal outline-none"
              />
              <button
                onClick={submitSubfolder}
                className="px-2 py-1 text-xs text-teal glass-btn rounded-md"
              >
                Buat
              </button>
            </span>
          ) : (
            <button
              onClick={() => setAddingSubfolder(true)}
              className="px-3 py-1.5 text-xs border border-dashed border-line rounded-md text-ink-soft hover:border-teal hover:text-teal transition-colors"
            >
              + Subfolder
            </button>
          )}
          
          <div className="ml-auto flex gap-2">
             <button onClick={handleExport} className="px-3 py-1.5 text-xs glass-btn rounded-md">Export JSON</button>
             <label className="px-3 py-1.5 text-xs glass-btn rounded-md cursor-pointer">
               Import JSON
               <input type="file" accept=".json" onChange={handleImport} className="hidden" />
             </label>
          </div>
        </div>
      </div>

      <nav className="mt-4 px-4 md:px-8 flex gap-1 border-b border-line overflow-x-auto whitespace-nowrap glass-panel-sm pb-2">
        {(Object.keys(TAB_LABELS) as Tab[]).map((key) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`tab-btn shrink-0 ${tab === key ? "active" : ""}`}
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
              className="glass-card px-4 py-3 text-sm flex flex-col sm:flex-row sm:justify-between gap-1 items-center"
            >
              <div>
                <span className="font-medium">{m.title}</span>
                <span className="text-ink-soft break-all ml-2">{m.sourceFileName}</span>
              </div>
              <button onClick={() => handleDeleteMaterial(m.id)} className="text-xs text-coral hover:underline">Hapus</button>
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
