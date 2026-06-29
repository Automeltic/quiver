// Quiver extension background service worker
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'capture-to-quiver',
    title: 'Send selection to Quiver',
    contexts: ['selection'],
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'capture-to-quiver' && info.selectionText) {
    chrome.storage.local.get('quiver_access_token', async (data) => {
      if (!data.quiver_access_token) {
        chrome.tabs.create({ url: 'http://localhost:5173/login' });
        return;
      }
      try {
        await fetch('http://localhost:4000/v1/snippets', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${data.quiver_access_token}`,
          },
          body: JSON.stringify({
            title: 'Captured snippet',
            language: 'plaintext',
            content: info.selectionText,
            tags: ['captured'],
            isPublic: true,
          }),
        });
      } catch (err) {
        console.error('Failed to capture snippet:', err);
      }
    });
  }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'captureCode') {
    chrome.storage.local.get('quiver_access_token', async (data) => {
      if (!data.quiver_access_token) {
        chrome.tabs.create({ url: 'http://localhost:5173/login' });
        return;
      }
      try {
        const res = await fetch('http://localhost:4000/v1/snippets', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${data.quiver_access_token}`,
          },
          body: JSON.stringify({
            title: 'Captured from web',
            language: request.language || 'plaintext',
            content: request.code,
            tags: ['captured'],
            isPublic: true,
          }),
        });
        const result = await res.json();
        if (result.success) {
          chrome.notifications.create({
            type: 'basic',
            iconUrl: 'icons/icon48.png',
            title: 'Quiver',
            message: 'Snippet captured!',
          });
        }
      } catch (err) {
        console.error('Failed to capture snippet:', err);
      }
    });
  }
});
