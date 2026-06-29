// Quiver content script - injects floating button on code blocks
(function () {
  let floatingBtn: HTMLButtonElement | null = null;

  function createFloatingButton() {
    if (floatingBtn) return;
    floatingBtn = document.createElement('button');
    floatingBtn.textContent = '⚡ Capture';
    floatingBtn.style.cssText = `
      position: absolute; top: 4px; right: 4px; z-index: 9999;
      background: #4c6ef5; color: white; border: none;
      border-radius: 4px; padding: 2px 8px; font-size: 11px;
      cursor: pointer; display: none; font-family: sans-serif;
      box-shadow: 0 1px 3px rgba(0,0,0,0.2);
    `;
    floatingBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const pre = floatingBtn!.closest('pre');
      const code = pre?.querySelector('code');
      const text = code?.textContent || pre?.textContent || '';
      const lang = code?.className?.match(/language-(\w+)/)?.[1] || '';
      chrome.runtime.sendMessage({
        action: 'captureCode',
        code: text,
        language: lang,
      });
    });
    document.body.appendChild(floatingBtn);
  }

  function showButtonOnHover(pre: HTMLPreElement) {
    pre.addEventListener('mouseenter', () => {
      if (!floatingBtn) createFloatingButton();
      if (floatingBtn) {
        const rect = pre.getBoundingClientRect();
        floatingBtn.style.top = `${rect.top + window.scrollY + 4}px`;
        floatingBtn.style.left = `${rect.right - 80}px`;
        floatingBtn.style.display = 'block';
      }
    });
    pre.addEventListener('mouseleave', () => {
      if (floatingBtn) floatingBtn.style.display = 'none';
    });
  }

  function init() {
    document.querySelectorAll('pre').forEach(showButtonOnHover);
    const observer = new MutationObserver(() => {
      document.querySelectorAll('pre:not([data-quiver])').forEach((pre) => {
        pre.setAttribute('data-quiver', 'true');
        showButtonOnHover(pre as HTMLPreElement);
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
    if (request.action === 'getSelectedCode') {
      const selection = window.getSelection();
      const text = selection?.toString() || '';
      sendResponse({ code: text, language: '' });
    }
  });
})();
