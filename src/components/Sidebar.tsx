import { useEffect, useState } from "react";
import type { Folder } from "@/types/material";

interface SidebarProps {
  folders: Folder[];
  activeFolderId: string | null;
  onSelectFolder: (id: string) => void;
  onCreateFolder: (name: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

interface FolderTreeItemProps {
  folder: Folder;
  depth: number;
  folders: Folder[];
  activeFolderId: string | null;
  expanded: Set<string>;
  onToggle: (id: string) => void;
  onSelect: (id: string) => void;
}

/** Renders a folder and, if expanded, recurses into its children —
 * so subfolders can nest to any depth, not just one level. */
function FolderTreeItem({
  folder,
  depth,
  folders,
  activeFolderId,
  expanded,
  onToggle,
  onSelect,
}: FolderTreeItemProps) {
  const children = folders.filter((f) => f.parentId === folder.id);
  const isExpanded = expanded.has(folder.id);

  return (
    <li>
      <div className="flex items-center" style={{ paddingLeft: depth * 14 }}>
        {children.length > 0 ? (
          <button
            onClick={() => onToggle(folder.id)}
            aria-label={isExpanded ? "Tutup subfolder" : "Buka subfolder"}
            className="w-5 shrink-0 text-ink-soft text-xs"
          >
            {isExpanded ? "▾" : "▸"}
          </button>
        ) : (
          <span className="w-5 shrink-0" />
        )}
        <button
          onClick={() => onSelect(folder.id)}
          className={`flex-1 text-left px-2 py-2 rounded text-sm truncate transition-colors ${
            activeFolderId === folder.id
              ? "bg-paper text-ink font-medium"
              : "text-ink-soft hover:bg-paper"
          }`}
          title={folder.name}
        >
          {folder.name}
        </button>
      </div>

      {isExpanded && children.length > 0 && (
        <ul className="flex flex-col gap-1 mt-1">
          {children.map((child) => (
            <FolderTreeItem
              key={child.id}
              folder={child}
              depth={depth + 1}
              folders={folders}
              activeFolderId={activeFolderId}
              expanded={expanded}
              onToggle={onToggle}
              onSelect={onSelect}
            />
          ))}
        </ul>
      )}
    </li>
  );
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
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  // Whenever the active folder changes, make sure every ancestor up the
  // chain is expanded — so navigating deep still shows a visible path.
  useEffect(() => {
    const byId = new Map(folders.map((f) => [f.id, f]));
    const ancestorIds: string[] = [];
    let current = activeFolderId ? byId.get(activeFolderId) : undefined;
    while (current?.parentId) {
      ancestorIds.push(current.parentId);
      current = byId.get(current.parentId);
    }
    if (ancestorIds.length === 0) return;

    setExpanded((prev) => {
      let changed = false;
      const next = new Set(prev);
      for (const id of ancestorIds) {
        if (!next.has(id)) {
          next.add(id);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [activeFolderId, folders]);

  function submitNewFolder() {
    const trimmed = name.trim();
    if (trimmed.length === 0) return;
    onCreateFolder(trimmed);
    setName("");
    setCreating(false);
  }

  function toggleExpanded(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const topFolders = folders.filter((f) => !f.parentId);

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
            {topFolders.map((f) => (
              <FolderTreeItem
                key={f.id}
                folder={f}
                depth={0}
                folders={folders}
                activeFolderId={activeFolderId}
                expanded={expanded}
                onToggle={toggleExpanded}
                onSelect={onSelectFolder}
              />
            ))}
            {topFolders.length === 0 && (
              <li className="px-3 text-sm text-ink-soft">Belum ada folder.</li>
            )}
          </ul>
        </div>
      </aside>
    </>
  );
}
