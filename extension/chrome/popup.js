const API_URL = 'http://localhost:4000/v1';

document.addEventListener('DOMContentLoaded', async () => {
  const token = await chrome.storage.local.get('quiver_access_token');
  const loginMsg = document.getElementById('loginMessage')!;
  const form = document.getElementById('captureForm')!;

  if (!token.quiver_access_token) {
    loginMsg.style.display = 'block';
    form.style.display = 'none';
    document.getElementById('loginLink')!.addEventListener('click', () => {
      chrome.tabs.create({ url: 'http://localhost:5173/login' });
    });
    return;
  }

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    chrome.tabs.sendMessage(tabs[0].id!, { action: 'getSelectedCode' }, (response) => {
      if (response?.code) {
        (document.getElementById('code') as HTMLTextAreaElement).value = response.code;
        if (response.language) {
          (document.getElementById('language') as HTMLSelectElement).value = response.language;
        }
      }
    });
  });

  document.getElementById('sendBtn')!.addEventListener('click', async () => {
    const title = (document.getElementById('title') as HTMLInputElement).value.trim();
    const language = (document.getElementById('language') as HTMLSelectElement).value;
    const code = (document.getElementById('code') as HTMLTextAreaElement).value.trim();
    const tags = (document.getElementById('tags') as HTMLInputElement).value.split(',').map(t => t.trim()).filter(Boolean);
    const status = document.getElementById('status')!;

    if (!title || !code) {
      status.textContent = 'Title and code are required';
      status.className = 'status error';
      return;
    }

    const btn = document.getElementById('sendBtn') as HTMLButtonElement;
    btn.disabled = true;
    status.textContent = 'Sending...';
    status.className = 'status';

    try {
      const res = await fetch(`${API_URL}/snippets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token.quiver_access_token}`,
        },
        body: JSON.stringify({ title, language, content: code, tags, isPublic: true }),
      });
      const data = await res.json();
      if (data.success) {
        status.textContent = 'Snippet created!';
        status.className = 'status success';
        (document.getElementById('title') as HTMLInputElement).value = '';
        (document.getElementById('code') as HTMLTextAreaElement).value = '';
        (document.getElementById('tags') as HTMLInputElement).value = '';
      } else {
        status.textContent = data.error || 'Failed to create snippet';
        status.className = 'status error';
      }
    } catch (err) {
      status.textContent = 'Network error';
      status.className = 'status error';
    } finally {
      btn.disabled = false;
    }
  });
});
