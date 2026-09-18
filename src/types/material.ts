export interface Flashcard {
  id: string;
  front: string;
  back: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Folder {
  id: string;
  name: string;
  createdAt: string;
  /** If set, this is a subfolder living inside the folder with this id.
   * Undefined/omitted means it's a top-level folder. */
  parentId?: string;
}

/** One processed PDF, always attached to a folder. A folder's combined
 * flashcards/quiz are derived by grouping all MaterialSets that share
 * its folderId — see FolderDetail. */
export interface MaterialSet {
  id: string;
  folderId: string;
  title: string;
  sourceFileName: string;
  createdAt: string;
  summary: string;
  notes: string;
  flashcards: Flashcard[];
  quiz: QuizQuestion[];
}

/** Shape returned directly by the AI, before local ids/metadata are attached. */
export interface RawMaterial {
  title: string;
  summary: string;
  notes: string;
  flashcards: Array<{ front: string; back: string }>;
  quiz: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}
