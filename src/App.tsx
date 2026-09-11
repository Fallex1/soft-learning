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
        onSelectFolder={setActiveFolderId}
        onCreateFolder={handleCreateFolder}
      />

      <main className="flex-1">
        {activeFolder ? (
          <FolderDetail
            folder={activeFolder}
            materials={materials.filter((m) => m.folderId === activeFolder.id)}
            onGenerated={handleGenerated}
          />
        ) : (
          <div className="max-w-xl mx-auto py-16 px-6 text-center text-ink-soft">
            Buat folder dulu (misal per mata pelajaran) untuk mulai upload PDF.
          </div>
        )}
      </main>
    </div>
  );
}
