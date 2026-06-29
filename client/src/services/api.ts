import axios from 'axios';

const api = axios.create({
  baseURL: '/v1',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('quiver_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('quiver_refresh_token');
      if (refreshToken) {
        try {
          const { data } = await axios.post('/v1/auth/refresh', { refreshToken });
          localStorage.setItem('quiver_access_token', data.data.accessToken);
          localStorage.setItem('quiver_refresh_token', data.data.refreshToken);
          originalRequest.headers.Authorization = `Bearer ${data.data.accessToken}`;
          return api(originalRequest);
        } catch {
          localStorage.removeItem('quiver_access_token');
          localStorage.removeItem('quiver_refresh_token');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;

export interface User {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  authProvider?: string;
}

export interface Snippet {
  id: string;
  owner_id: string;
  title: string;
  language: string;
  content: string;
  description: string | null;
  is_public: boolean;
  is_locked: boolean;
  created_at: string;
  updated_at: string;
  tags: string[];
  owner?: { id: string; displayName: string; avatarUrl: string | null };
}

export interface SnippetVersion {
  id: string;
  snippet_id: string;
  version: number;
  content: string;
  title: string | null;
  language: string | null;
  created_by: string | null;
  created_at: string;
  author_name?: string;
}

export interface Tag {
  id: string;
  name: string;
  count: number;
}

export interface SearchResult {
  results: Snippet[];
  total: number;
  page: number;
  perPage: number;
}

export async function login(provider: string, code: string) {
  const { data } = await api.post('/auth/login', { provider, code });
  return data.data;
}

export async function refreshToken(refreshToken: string) {
  const { data } = await api.post('/auth/refresh', { refreshToken });
  return data.data;
}

export async function getMe(): Promise<User> {
  const { data } = await api.get('/auth/me');
  return data.data;
}

export async function listSnippets(params?: { page?: number; perPage?: number; language?: string; tag?: string }) {
  const { data } = await api.get('/snippets', { params });
  return data.data;
}

export async function getSnippet(id: string): Promise<Snippet> {
  const { data } = await api.get(`/snippets/${id}`);
  return data.data;
}

export async function createSnippet(snippet: { title: string; language: string; content: string; description?: string; isPublic?: boolean; tags?: string[] }): Promise<Snippet> {
  const { data } = await api.post('/snippets', snippet);
  return data.data;
}

export async function updateSnippet(id: string, snippet: Partial<{ title: string; language: string; content: string; description: string; isPublic: boolean; tags: string[] }>): Promise<Snippet> {
  const { data } = await api.put(`/snippets/${id}`, snippet);
  return data.data;
}

export async function deleteSnippet(id: string): Promise<void> {
  await api.delete(`/snippets/${id}`);
}

export async function getVersions(snippetId: string): Promise<SnippetVersion[]> {
  const { data } = await api.get(`/snippets/${snippetId}/versions`);
  return data.data;
}

export async function getVersion(snippetId: string, version: number): Promise<SnippetVersion> {
  const { data } = await api.get(`/snippets/${snippetId}/versions/${version}`);
  return data.data;
}

export async function restoreVersion(snippetId: string, version: number): Promise<Snippet> {
  const { data } = await api.post(`/snippets/${snippetId}/restore/${version}`);
  return data.data;
}

export async function lockSnippet(id: string): Promise<void> {
  await api.post(`/snippets/${id}/lock`);
}

export async function unlockSnippet(id: string): Promise<void> {
  await api.delete(`/snippets/${id}/lock`);
}

export async function getLock(id: string) {
  const { data } = await api.get(`/snippets/${id}/lock`);
  return data.data;
}

export async function searchSnippets(q: string, params?: { language?: string; tags?: string; page?: number; perPage?: number }): Promise<SearchResult> {
  const { data } = await api.get('/search', { params: { q, ...params } });
  return data.data;
}

export async function getTags(): Promise<Tag[]> {
  const { data } = await api.get('/tags');
  return data.data;
}
