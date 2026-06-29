import { Router, Request, Response } from 'express';
import { getSnippetById } from '../services/snippetService';

const router = Router();

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const snippet = await getSnippetById(req.params.id);
    if (!snippet) {
      return res.status(404).send('<html><body><h1>Snippet not found</h1></body></html>');
    }
    const escapedContent = snippet.content
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
    const theme = req.query.theme === 'dark' ? 'background:#1e1e1e;color:#d4d4d4' : 'background:#fff;color:#333';
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${snippet.title} - Quiver Embed</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/${req.query.theme === 'dark' ? 'github-dark' : 'github'}.min.css">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js"></script>
  <style>
    body { margin: 0; padding: 8px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; ${theme} }
    pre { margin: 0; white-space: pre-wrap; word-wrap: break-word; }
    .header { font-size: 12px; color: #888; margin-bottom: 8px; display: flex; justify-content: space-between; }
    .lang { background: #e8e8e8; padding: 2px 6px; border-radius: 3px; font-size: 11px; }
  </style>
</head>
<body>
  <div class="header">
    <span>${snippet.title}</span>
    <span class="lang">${snippet.language}</span>
  </div>
  <pre><code class="language-${snippet.language}">${escapedContent}</code></pre>
  <script>hljs.highlightAll();</script>
</body>
</html>`;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.send(html);
  } catch (err: any) {
    res.status(500).send('<html><body><h1>Internal error</h1></body></html>');
  }
});

export default router;
