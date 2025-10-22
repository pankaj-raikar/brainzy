// Type declarations for ai-provider.js
export interface AIStatus {
  mode: 'builtin' | 'firebase' | null;
  available: boolean;
  private: boolean;
}

export interface SummarizeOptions {
  length?: 'short' | 'medium' | 'long';
  format?: 'paragraph' | 'bullet-points' | 'numbered-list';
}

export declare class AIProvider {
  constructor();
  initialize(): Promise<AIStatus>;
  summarize(text: string, options?: SummarizeOptions): Promise<string>;
  prompt(text: string): Promise<string>;
  promptWithImage(text: string, imageDataUrl: string): Promise<string>;
  getMode(): 'builtin' | 'firebase' | null;
  isPrivate(): boolean;
  isOnline(): boolean;
}

declare const aiProvider: AIProvider;
export default aiProvider;