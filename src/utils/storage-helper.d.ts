// Type declarations for storage-helper.js
export declare class StorageHelper {
  get(keys: string | string[]): Promise<any>;
  set(items: Record<string, any>): Promise<void>;
  remove(keys: string | string[]): Promise<void>;
  clear(): Promise<void>;

  // Specific methods
  saveFlashcards(newCards: any[]): Promise<any[]>;
  getFlashcards(): Promise<any[]>;

  saveToHistory(type: string, content: string): Promise<void>;
}

export declare const storage: StorageHelper;