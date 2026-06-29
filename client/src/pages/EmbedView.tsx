import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getSnippet } from '../services/api';
import { useEffect, useState } from 'react';

export default function EmbedView() {
  const { id } = useParams<{ id: string }>();
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setTheme(params.get('theme') === 'dark' ? 'dark' : 'light');
  }, []);

  const { data: snippet, isLoading } = useQuery({
    queryKey: ['snippet-embed', id],
    queryFn: () => getSnippet(id!),
    enabled: !!id,
  });

  if (isLoading) {
    return <div style={{ padding: 16, fontFamily: 'sans-serif', color: '#888' }}>Loading...</div>;
  }

  if (!snippet) {
    return <div style={{ padding: 16, fontFamily: 'sans-serif', color: '#888' }}>Snippet not found</div>;
  }

  const bg = theme === 'dark' ? '#1e1e1e' : '#ffffff';
  const color = theme === 'dark' ? '#d4d4d4' : '#333333';

  return (
    <div style={{
      padding: 8,
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      background: bg,
      color,
      fontSize: 13,
      lineHeight: 1.5,
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
        fontSize: 11,
        color: '#888',
      }}>
        <span>{snippet.title}</span>
        <span style={{
          background: theme === 'dark' ? '#333' : '#e8e8e8',
          padding: '1px 6px',
          borderRadius: 3,
        }}>{snippet.language}</span>
      </div>
      <pre style={{
        margin: 0,
        whiteSpace: 'pre-wrap',
        wordWrap: 'break-word',
        fontFamily: '"JetBrains Mono", "Fira Code", monospace',
        fontSize: 12,
      }}>
        <code>{snippet.content}</code>
      </pre>
    </div>
  );
}
