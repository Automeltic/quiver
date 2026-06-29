export interface User {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  authProvider: string;
  authId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Snippet {
  id: string;
  ownerId: string;
  title: string;
  language: string;
  content: string;
  description: string | null;
  isPublic: boolean;
  isLocked: boolean;
  createdAt: Date;
  updatedAt: Date;
  tags?: string[];
  owner?: { id: string; displayName: string; avatarUrl: string | null };
}

export interface SnippetVersion {
  id: string;
  snippetId: string;
  version: number;
  content: string;
  title: string | null;
  language: string | null;
  createdBy: string | null;
  createdAt: Date;
}

export interface Tag {
  id: string;
  name: string;
}

export interface SnippetLock {
  id: string;
  snippetId: string;
  userId: string;
  lockedAt: Date;
  expiresAt: Date | null;
  user?: { id: string; displayName: string };
}

export interface Collaborator {
  snippetId: string;
  userId: string;
  role: 'viewer' | 'editor' | 'admin';
  addedAt: Date;
  user?: { id: string; displayName: string; avatarUrl: string | null };
}

export interface OTOperation {
  type: 'insert' | 'delete';
  pos: number;
  text?: string;
  length?: number;
}

export interface OTPayload {
  snippetId: string;
  version: number;
  ops: OTOperation[];
}

export interface JwtPayload {
  userId: string;
  email: string;
  iat?: number;
  exp?: number;
}

export interface AuthRequest {
  userId: string;
  email: string;
}

export interface PaginationParams {
  page: number;
  perPage: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
