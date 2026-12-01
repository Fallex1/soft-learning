import type { Folder, MaterialSet } from "@/types/material";

const FOLDERS_KEY = "soft-learning:folders";
const MATERIALS_KEY = "soft-learning:materials";

function readJson<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function loadFolders(): Folder[] {
  return readJson<Folder>(FOLDERS_KEY);
}

export function createFolder(name: string, parentId?: string): Folder {
  const folder: Folder = {
    id: crypto.randomUUID(),
    name,
    createdAt: new Date().toISOString(),
    ...(parentId ? { parentId } : {}),
  };
  try {
    localStorage.setItem(FOLDERS_KEY, JSON.stringify([folder, ...loadFolders()]));
  } catch (e) {
    throw e;
  }
  return folder;
}

/**
 * Recursively finds all descendant folder IDs.
 */
function getDescendantIds(folders: Folder[], parentId: string): string[] {
  const children = folders.filter((f) => f.parentId === parentId);
  let ids = children.map((c) => c.id);
  for (const child of children) {
    ids = [...ids, ...getDescendantIds(folders, child.id)];
  }
  return ids;
}

export function deleteFolder(id: string): { folders: Folder[]; materials: MaterialSet[] } {
  const folders = loadFolders();
  const materials = loadMaterials();
  
  const idsToDelete = [id, ...getDescendantIds(folders, id)];
  
  const nextFolders = folders.filter((f) => !idsToDelete.includes(f.id));
  const nextMaterials = materials.filter((m) => !idsToDelete.includes(m.folderId));
  
  try {
    localStorage.setItem(FOLDERS_KEY, JSON.stringify(nextFolders));
    localStorage.setItem(MATERIALS_KEY, JSON.stringify(nextMaterials));
  } catch (e) {
    throw e;
  }
  
  return { folders: nextFolders, materials: nextMaterials };
}

export function renameFolder(id: string, newName: string): Folder[] {
  const folders = loadFolders();
  const next = folders.map((f) => f.id === id ? { ...f, name: newName } : f);
  try {
    localStorage.setItem(FOLDERS_KEY, JSON.stringify(next));
  } catch (e) {
    throw e;
  }
  return next;
}

export function loadMaterials(): MaterialSet[] {
  return readJson<MaterialSet>(MATERIALS_KEY);
}

export function saveMaterial(material: MaterialSet): MaterialSet[] {
  const next = [material, ...loadMaterials()];
  try {
    localStorage.setItem(MATERIALS_KEY, JSON.stringify(next));
  } catch (e) {
    throw e;
  }
  return next;
}

export function deleteMaterial(id: string): MaterialSet[] {
  const next = loadMaterials().filter((m) => m.id !== id);
  try {
    localStorage.setItem(MATERIALS_KEY, JSON.stringify(next));
  } catch (e) {
    throw e;
  }
  return next;
}

export function exportData(): string {
  const data = {
    folders: loadFolders(),
    materials: loadMaterials(),
    exportedAt: new Date().toISOString(),
  };
  return JSON.stringify(data, null, 2);
}

export function importData(jsonString: string): { folders: Folder[]; materials: MaterialSet[] } {
  const parsed = JSON.parse(jsonString);
  if (!parsed.folders || !parsed.materials) {
    throw new Error("Format file backup tidak valid.");
  }
  
  const existingFolders = loadFolders();
  const existingMaterials = loadMaterials();
  
  const existingFolderIds = new Set(existingFolders.map(f => f.id));
  const existingMaterialIds = new Set(existingMaterials.map(m => m.id));
  
  const newFolders = parsed.folders.filter((f: Folder) => !existingFolderIds.has(f.id));
  const newMaterials = parsed.materials.filter((m: MaterialSet) => !existingMaterialIds.has(m.id));
  
  const finalFolders = [...existingFolders, ...newFolders];
  const finalMaterials = [...existingMaterials, ...newMaterials];
  
  try {
    localStorage.setItem(FOLDERS_KEY, JSON.stringify(finalFolders));
    localStorage.setItem(MATERIALS_KEY, JSON.stringify(finalMaterials));
  } catch (e) {
    throw e;
  }
  
  return { folders: finalFolders, materials: finalMaterials };
}
