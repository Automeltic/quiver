import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { searchSnippets, Snippet } from '../services/api';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Clock, User } from 'lucide-react';

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const q = searchParams.get('q') || '';
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['search', q, page],
    queryFn: () => searchSnippets(q, { page, perPage: 20 }),
    enabled: !!q,
  });

  const results: Snippet[] = data?.results || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / 20);

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-1">Search Results</h1>
        <p className="text-sm text-gray-500">
          {isLoading ? 'Searching...' : `Found ${total} results for "${q}"`}
        </p>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-400">Searching...</div>
      ) : results.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <Search size={40} className="mx-auto mb-3 opacity-30" />
          <p>No results found for "{q}"</p>
        </div>
      ) : (
        <div className="space-y-2">
          {results.map((snippet: any) => (
            <div
              key={snippet.id}
              onClick={() => navigate(`/snippets/${snippet.id}`)}
              className="flex items-center gap-4 p-4 rounded-lg border border-gray-200 dark:border-gray-700 cursor-pointer hover:border-quiver-400 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <h3 className="font-medium truncate">{snippet.title}</h3>
                <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                  <span className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 rounded">{snippet.language}</span>
                  {snippet.tags?.slice(0, 3).map((tag: string) => (
                    <span key={tag} className="text-quiver-500">#{tag}</span>
                  ))}
                  <span className="flex items-center gap-1">
                    <User size={10} /> {snippet.owner?.displayName || 'anonymous'}
                  </span>
                </div>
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
