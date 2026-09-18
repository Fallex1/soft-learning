import { useEffect, useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { FolderDetail } from "@/components/FolderDetail";
import {
  createFolder,
  loadFolders,
  loadMaterials,
  saveMaterial,
} from "@/lib/storage";
import type { Folder, MaterialSet } from "@/types/material";

export default function App() {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [materials, setMaterials] = useState<MaterialSet[]>([]);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const loadedFolders = loadFolders();
    setFolders(loadedFolders);
    setMaterials(loadMaterials());
    if (loadedFolders.length > 0) setActiveFolderId(loadedFolders[0].id);
  }, []);

  function handleCreateFolder(name: string) {
    const folder = createFolder(name);
    setFolders((prev) => [folder, ...prev]);
    setActiveFolderId(folder.id);
    setMobileNavOpen(false);
  }

  function handleCreateSubfolder(name: string, parentId: string) {
    const folder = createFolder(name, parentId);
    setFolders((prev) => [folder, ...prev]);
    setActiveFolderId(folder.id);
  }

  function handleSelectFolder(id: string) {
    setActiveFolderId(id);
    setMobileNavOpen(false);
  }

  function handleGenerated(material: MaterialSet) {
    const next = saveMaterial(material);
    setMaterials(next);
  }

  const activeFolder = folders.find((f) => f.id === activeFolderId) ?? null;

  return (
    <div className="flex min-h-screen bg-paper">
      <Sidebar
        folders={folders}
        activeFolderId={activeFolderId}
        onSelectFolder={handleSelectFolder}
        onCreateFolder={handleCreateFolder}
        isOpen={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="md:hidden flex items-center gap-3 border-b border-line bg-panel px-4 py-3 sticky top-0 z-20">
          <button
            onClick={() => setMobileNavOpen(true)}
            aria-label="Buka menu folder"
            className="text-xl leading-none px-1 border border-line rounded"
          >
            ≡
          </button>
          <span className="font-serif font-semibold truncate">
            {activeFolder ? activeFolder.name : "Soft Learning"}
          </span>
        </header>

        <main className="flex-1 min-w-0">
          {activeFolder ? (
            <FolderDetail
              folder={activeFolder}
              allFolders={folders}
              materials={materials.filter((m) => m.folderId === activeFolder.id)}
              onGenerated={handleGenerated}
              onSelectFolder={handleSelectFolder}
              onCreateSubfolder={handleCreateSubfolder}
            />
          ) : (
            <div className="max-w-xl mx-auto py-16 px-6 text-center text-ink-soft">
              Buat folder dulu (misal per mata pelajaran) untuk mulai upload PDF.
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
