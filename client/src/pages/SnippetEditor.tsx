import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSnippet, createSnippet, updateSnippet, Snippet } from '../services/api';
import { useState, useEffect } from 'react';
import CodeMirrorEditor from '../components/CodeMirrorEditor';
import toast from 'react-hot-toast';
import { Save, X } from 'lucide-react';

const LANGUAGES = [
  'javascript', 'typescript', 'python', 'go', 'rust', 'java', 'cpp', 'c', 'csharp',
  'ruby', 'php', 'swift', 'kotlin', 'scala', 'bash', 'yaml', 'json', 'html', 'css',
  'sql', 'markdown', 'plaintext',
];

export default function SnippetEditor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEditing = !!id;

  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [content, setContent] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [tagsInput, setTagsInput] = useState('');

  const { data: snippet } = useQuery({
    queryKey: ['snippet', id],
    queryFn: () => getSnippet(id!),
    enabled: isEditing,
  });

  useEffect(() => {
    if (snippet) {
      setTitle(snippet.title);
      setLanguage(snippet.language);
      setContent(snippet.content);
      setDescription(snippet.description || '');
      setIsPublic(snippet.is_public);
      setTagsInput(snippet.tags?.join(', ') || '');
    }
  }, [snippet]);

  const createMutation = useMutation({
    mutationFn: () => createSnippet({
      title,
      language,
      content,
      description: description || undefined,
      isPublic,
      tags: tagsInput.split(',').map(t => t.trim()).filter(Boolean),
    }),
    onSuccess: (data: Snippet) => {
      queryClient.invalidateQueries({ queryKey: ['snippets'] });
      toast.success('Snippet created!');
      navigate(`/snippets/${data.id}`);
    },
    onError: () => toast.error('Failed to create snippet'),
  });

  const updateMutation = useMutation({
    mutationFn: () => updateSnippet(id!, {
      title,
      language,
      content,
      description: description || undefined,
      isPublic,
      tags: tagsInput.split(',').map(t => t.trim()).filter(Boolean),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['snippet', id] });
      toast.success('Snippet updated!');
      navigate(`/snippets/${id}`);
    },
    onError: () => toast.error('Failed to update snippet'),
  });

  const handleSave = () => {
    if (!title.trim()) { toast.error('Title is required'); return; }
    if (!content.trim()) { toast.error('Content is required'); return; }
    if (isEditing) {
      updateMutation.mutate();
    } else {
      createMutation.mutate();
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center gap-3 px-6 py-3 border-b border-gray-200 dark:border-gray-700">
        <button onClick={() => navigate(-1)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
          <X size={18} />
        </button>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Snippet title..."
          className="flex-1 text-lg font-semibold bg-transparent border-none outline-none"
        />
        <button
          onClick={handleSave}
          disabled={createMutation.isPending || updateMutation.isPending}
          className="flex items-center gap-1 px-4 py-1.5 bg-quiver-600 text-white text-sm rounded-md hover:bg-quiver-700 disabled:opacity-50"
        >
          <Save size={14} /> {isEditing ? 'Update' : 'Save'}
        </button>
      </div>

      <div className="flex items-center gap-3 px-6 py-2 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="text-sm border border-gray-200 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-800"
        >
          {LANGUAGES.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
        <input
          type="text"
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          placeholder="Tags (comma separated)..."
          className="flex-1 text-sm bg-transparent border-none outline-none text-gray-500"
        />
        <label className="flex items-center gap-1 text-sm text-gray-500">
          <input
            type="checkbox"
            checked={isPublic}
            onChange={(e) => setIsPublic(e.target.checked)}
            className="rounded"
          />
          Public
        </label>
      </div>

      <div className="flex-1 overflow-hidden">
        <CodeMirrorEditor
          value={content}
          language={language}
          onChange={setContent}
        />
      </div>
    </div>
  );
}
