import { useState } from "react";
import type { Folder } from "@/types/material";

interface SidebarProps {
  folders: Folder[];
  activeFolderId: string | null;
  onSelectFolder: (id: string) => void;
  onCreateFolder: (name: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({
  folders,
  activeFolderId,
  onSelectFolder,
  onCreateFolder,
  isOpen,
  onClose,
}: SidebarProps) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");

  function submitNewFolder() {
    const trimmed = name.trim();
    if (trimmed.length === 0) return;
    onCreateFolder(trimmed);
    setName("");
    setCreating(false);
  }

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-ink/30 z-30 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`w-64 shrink-0 border-r border-line bg-panel h-screen flex flex-col
          fixed top-0 left-0 z-40 transition-transform duration-200
          md:sticky md:translate-x-0
          ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="px-5 py-6 border-b border-line flex items-start justify-between">
          <div>
            <h1 className="text-xl font-serif font-semibold">Soft Learning</h1>
            <p className="text-sm text-ink-soft mt-1">Materimu, jadi bahan belajar</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup menu"
            className="md:hidden text-lg leading-none px-1 text-ink-soft"
          >
            ✕
          </button>
        </div>

        <div className="px-3 pt-4">
          {creating ? (
            <div className="flex flex-col gap-2">
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") submitNewFolder();
                  if (e.key === "Escape") setCreating(false);
                }}
                placeholder="Nama folder, misal Biologi"
                className="w-full px-3 py-2 text-sm border border-line rounded focus:border-teal outline-none"
              />
              <div className="flex gap-2">
                <button
                  onClick={submitNewFolder}
                  className="flex-1 px-3 py-1.5 text-sm border border-teal text-teal rounded hover:bg-teal hover:text-white transition-colors"
                >
                  Buat
                </button>
                <button
                  onClick={() => setCreating(false)}
                  className="px-3 py-1.5 text-sm border border-line rounded text-ink-soft"
                >
                  Batal
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setCreating(true)}
              className="w-full text-left px-3 py-2 rounded text-sm font-medium border border-line hover:border-teal hover:text-teal transition-colors"
            >
              + Folder baru
            </button>
          )}
        </div>

        <div className="mt-6 px-3 flex-1 overflow-y-auto">
          <p className="px-3 text-xs uppercase tracking-wide text-ink-soft mb-2">Folder</p>
          <ul className="flex flex-col gap-1">
            {folders.map((f) => (
              <li key={f.id}>
                <button
                  onClick={() => onSelectFolder(f.id)}
                  className={`w-full text-left px-3 py-2 rounded text-sm truncate transition-colors ${
                    activeFolderId === f.id
                      ? "bg-paper text-ink font-medium"
                      : "text-ink-soft hover:bg-paper"
                  }`}
                  title={f.name}
                >
                  {f.name}
                </button>
              </li>
            ))}
            {folders.length === 0 && (
              <li className="px-3 text-sm text-ink-soft">Belum ada folder.</li>
            )}
          </ul>
        </div>
      </aside>
    </>
  );
}
