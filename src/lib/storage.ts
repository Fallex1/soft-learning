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
    // Corrupt data shouldn't crash the app — start fresh instead.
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
  localStorage.setItem(FOLDERS_KEY, JSON.stringify([folder, ...loadFolders()]));
  return folder;
}

export function deleteFolder(id: string): Folder[] {
  const next = loadFolders().filter((f) => f.id !== id);
  localStorage.setItem(FOLDERS_KEY, JSON.stringify(next));
  // Materials that belonged only to this folder are orphaned but kept;
  // they simply won't show up under any folder anymore.
  return next;
}

export function loadMaterials(): MaterialSet[] {
  return readJson<MaterialSet>(MATERIALS_KEY);
}

export function saveMaterial(material: MaterialSet): MaterialSet[] {
  const next = [material, ...loadMaterials()];
  localStorage.setItem(MATERIALS_KEY, JSON.stringify(next));
  return next;
}
