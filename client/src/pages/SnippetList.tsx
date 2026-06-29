import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { listSnippets, Snippet } from '../services/api';
import { useState } from 'react';
import { Clock, Globe, Lock, User } from 'lucide-react';

const LANGUAGES = ['all', 'javascript', 'typescript', 'python', 'go', 'rust', 'java', 'cpp', 'ruby', 'php', 'swift', 'kotlin', 'yaml', 'json', 'html', 'css', 'sql', 'bash'];

export default function SnippetList() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [language, setLanguage] = useState(searchParams.get('language') || '');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['snippets', language, page],
    queryFn: () => listSnippets({ page, perPage: 20, language: language || undefined }),
  });

  const snippets: Snippet[] = data?.snippets || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / 20);

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Snippets</h1>
        <div className="flex gap-2">
          <select
            value={language}
            onChange={(e) => { setLanguage(e.target.value); setPage(1); }}
            className="text-sm border border-gray-200 dark:border-gray-600 rounded-md px-3 py-1.5 bg-white dark:bg-gray-800"
          >
            {LANGUAGES.map((l) => (
              <option key={l} value={l === 'all' ? '' : l}>
                {l === 'all' ? 'All Languages' : l}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : snippets.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-lg mb-2">No snippets yet</p>
          <p className="text-sm">Create your first snippet to get started.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {snippets.map((snippet) => (
            <div
              key={snippet.id}
              onClick={() => navigate(`/snippets/${snippet.id}`)}
              className="flex items-center gap-4 p-4 rounded-lg border border-gray-200 dark:border-gray-700 cursor-pointer hover:border-quiver-400 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-medium truncate">{snippet.title}</h3>
                  {snippet.is_locked && <Lock size={12} className="text-amber-500 shrink-0" />}
                  {!snippet.is_public && <Globe size={12} className="text-gray-400 shrink-0" />}
                </div>
                <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                  <span className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 rounded">{snippet.language}</span>
                  {snippet.tags?.slice(0, 3).map((tag) => (
                    <span key={tag} className="text-quiver-500">#{tag}</span>
                  ))}
                  <span className="flex items-center gap-1">
                    <User size={10} /> {snippet.owner?.displayName || 'anonymous'}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock size={10} /> {new Date(snippet.updated_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <div className="text-xs text-gray-400 font-mono truncate max-w-[200px] hidden md:block">
                {snippet.content?.substring(0, 60)}...
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-6">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1 text-sm border rounded disabled:opacity-40"
          >
            Previous
          </button>
          <span className="px-3 py-1 text-sm text-gray-500">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-3 py-1 text-sm border rounded disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
