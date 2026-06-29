import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSnippet, getVersions, deleteSnippet, lockSnippet, unlockSnippet, Snippet, SnippetVersion } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useStore } from '../stores/appStore';
import { useEffect, useState } from 'react';
import CodeMirrorEditor from '../components/CodeMirrorEditor';
import toast from 'react-hot-toast';
import { Edit3, Trash2, Lock, Unlock, History, ArrowLeft, Copy, Check } from 'lucide-react';

export default function SnippetView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { connectSocket, disconnectSocket, socket } = useStore();
  const [showVersions, setShowVersions] = useState(false);
  const [copied, setCopied] = useState(false);

  const { data: snippet, isLoading } = useQuery({
    queryKey: ['snippet', id],
    queryFn: () => getSnippet(id!),
    enabled: !!id,
  });

  const { data: versions } = useQuery({
    queryKey: ['versions', id],
    queryFn: () => getVersions(id!),
    enabled: !!id && showVersions,
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteSnippet(id!),
    onSuccess: () => {
      toast.success('Snippet deleted');
      navigate('/');
    },
    onError: () => toast.error('Failed to delete snippet'),
  });

  const lockMutation = useMutation({
    mutationFn: () => lockSnippet(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['snippet', id] });
      toast.success('Snippet locked');
    },
    onError: () => toast.error('Failed to lock snippet'),
  });

  const unlockMutation = useMutation({
    mutationFn: () => unlockSnippet(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['snippet', id] });
      toast.success('Snippet unlocked');
    },
    onError: () => toast.error('Failed to unlock snippet'),
  });

  useEffect(() => {
    const token = localStorage.getItem('quiver_access_token');
    if (token && id) {
      connectSocket(token);
      socket?.emit('join-snippet', id);
    }
    return () => {
      if (id) {
        socket?.emit('leave-snippet', id);
      }
      disconnectSocket();
    };
  }, [id]);

  const handleCopyEmbed = () => {
    const embedHtml = `<iframe src="${window.location.origin}/embed/${id}" width="100%" height="300" frameborder="0" style="border:1px solid #ddd;border-radius:4px"></iframe>`;
    navigator.clipboard.writeText(embedHtml);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('Embed code copied!');
  };

  if (isLoading) {
    return <div className="p-6 text-center text-gray-400">Loading...</div>;
  }

  if (!snippet) {
    return <div className="p-6 text-center text-gray-400">Snippet not found</div>;
  }

  const isOwner = user?.id === snippet.owner_id;

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center gap-3 px-6 py-3 border-b border-gray-200 dark:border-gray-700">
        <button onClick={() => navigate('/')} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-semibold truncate">{snippet.title}</h1>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 rounded">{snippet.language}</span>
            {snippet.tags?.map((tag) => (
              <span key={tag} className="text-quiver-500">#{tag}</span>
            ))}
            <span>by {snippet.owner?.displayName || 'anonymous'}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {snippet.is_locked && (
            <span className="flex items-center gap-1 text-xs text-amber-600 bg-amber-50 dark:bg-amber-900/20 px-2 py-1 rounded">
              <Lock size={12} /> Locked
            </span>
          )}
          {isOwner && (
            <>
              <Link to={`/snippets/${id}/edit`} className="flex items-center gap-1 px-3 py-1.5 text-sm border rounded-md hover:bg-gray-50 dark:hover:bg-gray-700">
                <Edit3 size={14} /> Edit
              </Link>
              {snippet.is_locked ? (
                <button onClick={() => unlockMutation.mutate()} className="flex items-center gap-1 px-3 py-1.5 text-sm border rounded-md hover:bg-gray-50 dark:hover:bg-gray-700">
                  <Unlock size={14} /> Unlock
                </button>
              ) : (
                <button onClick={() => lockMutation.mutate()} className="flex items-center gap-1 px-3 py-1.5 text-sm border rounded-md hover:bg-gray-50 dark:hover:bg-gray-700">
                  <Lock size={14} /> Lock
                </button>
              )}
              <button onClick={() => deleteMutation.mutate()} className="flex items-center gap-1 px-3 py-1.5 text-sm border border-red-200 text-red-600 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20">
                <Trash2 size={14} /> Delete
              </button>
            </>
          )}
          <button onClick={handleCopyEmbed} className="flex items-center gap-1 px-3 py-1.5 text-sm border rounded-md hover:bg-gray-50 dark:hover:bg-gray-700">
            {copied ? <Check size={14} /> : <Copy size={14} />} Embed
          </button>
          <button onClick={() => setShowVersions(!showVersions)} className="flex items-center gap-1 px-3 py-1.5 text-sm border rounded-md hover:bg-gray-50 dark:hover:bg-gray-700">
            <History size={14} /> Versions
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        <CodeMirrorEditor
          value={snippet.content}
          language={snippet.language}
          readOnly={true}
        />
      </div>

      {showVersions && versions && (
        <div className="border-t border-gray-200 dark:border-gray-700 max-h-48 overflow-y-auto">
          <div className="p-3">
            <h3 className="text-sm font-semibold mb-2">Version History</h3>
            <div className="space-y-1">
              {versions.map((v: SnippetVersion) => (
                <div key={v.id} className="flex items-center justify-between text-xs py-1 px-2 rounded hover:bg-gray-50 dark:hover:bg-gray-800">
                  <span>v{v.version}</span>
                  <span className="text-gray-500">{v.author_name || 'unknown'}</span>
                  <span className="text-gray-400">{new Date(v.created_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
