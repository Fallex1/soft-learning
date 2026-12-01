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

  const refreshData = () => {
    setFolders(loadFolders());
    setMaterials(loadMaterials());
  };

  useEffect(() => {
    refreshData();
  }, []);

  useEffect(() => {
    const currentFolders = loadFolders();
    if (currentFolders.length > 0 && !activeFolderId) {
      setActiveFolderId(currentFolders[0].id);
    }
  }, [folders]);

  function handleCreateFolder(name: string) {
    try {
      const folder = createFolder(name);
      setFolders((prev) => [folder, ...prev]);
      setActiveFolderId(folder.id);
      setMobileNavOpen(false);
    } catch (e) {
      alert("Gagal membuat folder. Penyimpanan mungkin penuh.");
    }
  }

  function handleCreateSubfolder(name: string, parentId: string) {
    try {
      const folder = createFolder(name, parentId);
      setFolders((prev) => [folder, ...prev]);
      setActiveFolderId(folder.id);
    } catch (e) {
      alert("Gagal membuat subfolder. Penyimpanan mungkin penuh.");
    }
  }

  function handleSelectFolder(id: string) {
    setActiveFolderId(id);
    setMobileNavOpen(false);
  }

  function handleGenerated(material: MaterialSet) {
    try {
      saveMaterial(material);
      refreshData();
    } catch (e) {
      alert("Gagal menyimpan materi. Penyimpanan penuh. Silakan export data Anda.");
    }
  }

  const activeFolder = folders.find((f) => f.id === activeFolderId) ?? null;

  return (
    <div className="flex min-h-screen bg-parchment">
      <Sidebar
        folders={folders}
        activeFolderId={activeFolderId}
        onSelectFolder={handleSelectFolder}
        onCreateFolder={handleCreateFolder}
        isOpen={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="md:hidden flex items-center gap-3 border-b border-stone px-4 py-3 sticky top-0 z-20 bg-parchment">
          <button
            onClick={() => setMobileNavOpen(true)}
            aria-label="Buka menu folder"
            className="text-xl leading-none px-1 text-ink"
          >
            ≡
          </button>
          <span className="font-sans font-semibold truncate text-ink">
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
              onFoldersChanged={refreshData}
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