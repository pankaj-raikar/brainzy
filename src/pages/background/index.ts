// Background service worker
console.log('ExamAce background worker started');

chrome.runtime.onInstalled.addListener(() => {
  console.log('✅ ExamAce installed successfully!');
});

// Enable side panel
chrome.sidePanel
  ?.setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error('Side panel error:', error));

// Handle messages from content scripts or popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background received message:', request);

  // Handle future background tasks here

  return true;
});