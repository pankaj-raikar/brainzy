// Chrome Storage Helper
export const storage = {
  async get(keys) {
    return new Promise((resolve) => {
      chrome.storage.local.get(keys, resolve);
    });
  },

  async set(items) {
    return new Promise((resolve) => {
      chrome.storage.local.set(items, resolve);
    });
  },

  async remove(keys) {
    return new Promise((resolve) => {
      chrome.storage.local.remove(keys, resolve);
    });
  },

  async clear() {
    return new Promise((resolve) => {
      chrome.storage.local.clear(resolve);
    });
  },

  // Specific methods
  async saveFlashcards(newCards) {
    const { flashcards = [] } = await this.get('flashcards');
    flashcards.push(...newCards);
    await this.set({ flashcards });
    return flashcards;
  },

  async getFlashcards() {
    const { flashcards = [] } = await this.get('flashcards');
    return flashcards;
  },

  async saveToHistory(type, content) {
    const { history = [] } = await this.get('history');
    history.unshift({
      type,
      content: content.substring(0, 200),
      timestamp: new Date().toISOString()
    });
    await this.set({ history: history.slice(0, 50) }); // Keep last 50
  }
};