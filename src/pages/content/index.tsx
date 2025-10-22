// Content script - captures page content
console.log('ExamAce content script loaded');

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getContent') {
    try {
      // Get readable text content from page
      const content = document.body.innerText;
      sendResponse({ content: content });
    } catch (error) {
      sendResponse({ content: '', error: error.message });
    }
  }
  return true; // Keep channel open for async response
});