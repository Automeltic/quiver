import { v4 as uuidv4 } from 'uuid';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { query } from '../models/db';
import { setSession, delSession } from '../models/redis';
import { User, JwtPayload } from '../types';

function rowToUser(row: any): User {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    authProvider: row.auth_provider,
    authId: row.auth_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function createUser(email: string, displayName: string, authProvider: string, authId: string, avatarUrl?: string): Promise<User> {
  const id = uuidv4();
  const result = await query(
    `INSERT INTO users (id, email, display_name, avatar_url, auth_provider, auth_id)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [id, email, displayName, avatarUrl || null, authProvider, authId]
  );
  return rowToUser(result.rows[0]);
}

export async function findUserByAuth(authProvider: string, authId: string): Promise<User | null> {
  const result = await query(
    'SELECT * FROM users WHERE auth_provider = $1 AND auth_id = $2',
    [authProvider, authId]
  );
  return result.rows[0] ? rowToUser(result.rows[0]) : null;
}

export async function findUserById(id: string): Promise<User | null> {
  const result = await query('SELECT * FROM users WHERE id = $1', [id]);
  return result.rows[0] ? rowToUser(result.rows[0]) : null;
}

export function generateTokens(user: User): { accessToken: string; refreshToken: string } {
  const payload: JwtPayload = { userId: user.id, email: user.email };
  const accessToken = jwt.sign(payload as object, config.jwt.secret, { expiresIn: config.jwt.accessExpiresIn as any });
  const refreshToken = jwt.sign({ ...payload, type: 'refresh' } as object, config.jwt.secret, { expiresIn: config.jwt.refreshExpiresIn as any });
  return { accessToken, refreshToken };
}

export function verifyRefreshToken(token: string): JwtPayload | null {
  try {
    const decoded = jwt.verify(token, config.jwt.secret) as any;
    if (decoded.type !== 'refresh') return null;
    return { userId: decoded.userId, email: decoded.email };
  } catch {
    return null;
  }
}

export async function handleOAuthLogin(provider: string, profile: { id: string; email: string; name: string; avatarUrl?: string }): Promise<{ user: User; tokens: { accessToken: string; refreshToken: string } }> {
  let user = await findUserByAuth(provider, profile.id);
  if (!user) {
    user = await createUser(profile.email, profile.name, provider, profile.id, profile.avatarUrl);
  }
  const tokens = generateTokens(user);
  await setSession(tokens.refreshToken, { id: user.id, email: user.email });
  return { user, tokens };
}

export async function refreshAccessToken(refreshToken: string): Promise<{ accessToken: string; refreshToken: string } | null> {
  const payload = verifyRefreshToken(refreshToken);
  if (!payload) return null;
  const user = await findUserById(payload.userId);
  if (!user) return null;
  await delSession(refreshToken);
  const tokens = generateTokens(user);
  await setSession(tokens.refreshToken, { id: user.id, email: user.email });
  return tokens;
}
