import { v4 as uuidv4 } from 'uuid';
import { query, getClient } from '../models/db';
import { indexSnippet, removeSnippetFromIndex } from '../models/search';
import { Snippet, SnippetVersion } from '../types';

function rowToSnippet(row: any): Snippet {
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    language: row.language,
    content: row.content,
    description: row.description,
    isPublic: row.is_public,
    isLocked: row.is_locked,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    tags: row.tags || [],
    owner: row.owner_name ? { id: row.owner_id, displayName: row.owner_name, avatarUrl: row.owner_avatar } : undefined,
  };
}

function rowToVersion(row: any): SnippetVersion {
  return {
    id: row.id,
    snippetId: row.snippet_id,
    version: row.version,
    content: row.content,
    title: row.title,
    language: row.language,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

export async function createSnippet(data: {
  ownerId: string;
  title: string;
  language: string;
  content: string;
  description?: string;
  isPublic?: boolean;
  tags?: string[];
}): Promise<Snippet> {
  const id = uuidv4();
  const client = await getClient();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      `INSERT INTO snippets (id, owner_id, title, language, content, description, is_public)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [id, data.ownerId, data.title, data.language, data.content, data.description || null, data.isPublic !== false]
    );
    const snippet = result.rows[0];

    await client.query(
      `INSERT INTO snippet_versions (id, snippet_id, version, content, title, language, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [uuidv4(), id, 1, data.content, data.title, data.language, data.ownerId]
    );

    if (data.tags && data.tags.length > 0) {
      for (const tagName of data.tags) {
        let tagResult = await client.query('SELECT id FROM tags WHERE name = $1', [tagName.toLowerCase()]);
        let tagId: string;
        if (tagResult.rows.length === 0) {
          tagId = uuidv4();
          await client.query('INSERT INTO tags (id, name) VALUES ($1, $2)', [tagId, tagName.toLowerCase()]);
        } else {
          tagId = tagResult.rows[0].id;
        }
        await client.query(
          'INSERT INTO snippet_tags (snippet_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [id, tagId]
        );
      }
    }

    await client.query('COMMIT');

    const mapped = rowToSnippet({ ...snippet, tags: data.tags || [] });
    await indexSnippet({
      id: mapped.id,
      title: mapped.title,
      content: mapped.content,
      description: mapped.description || '',
      language: mapped.language,
      tags: mapped.tags || [],
      isPublic: mapped.isPublic,
      ownerId: mapped.ownerId,
      createdAt: mapped.createdAt,
      updatedAt: mapped.updatedAt,
    });

    return mapped;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function getSnippetById(id: string): Promise<Snippet | null> {
  const result = await query(
    `SELECT s.*, u.display_name as owner_name, u.avatar_url as owner_avatar,
            COALESCE(
              array_agg(DISTINCT t.name) FILTER (WHERE t.name IS NOT NULL),
              '{}'
            ) as tags
     FROM snippets s
     LEFT JOIN users u ON s.owner_id = u.id
     LEFT JOIN snippet_tags st ON s.id = st.snippet_id
     LEFT JOIN tags t ON st.tag_id = t.id
     WHERE s.id = $1
     GROUP BY s.id, u.display_name, u.avatar_url`,
    [id]
  );
  if (!result.rows[0]) return null;
  return rowToSnippet(result.rows[0]);
}

export async function listSnippets(params: {
  ownerId?: string;
  language?: string;
  tag?: string;
  isPublic?: boolean;
  page: number;
  perPage: number;
}): Promise<{ snippets: Snippet[]; total: number }> {
  const conditions: string[] = [];
  const values: any[] = [];
  let paramIndex = 1;

  if (params.ownerId) {
    conditions.push(`s.owner_id = $${paramIndex++}`);
    values.push(params.ownerId);
  }
  if (params.language) {
    conditions.push(`s.language = $${paramIndex++}`);
    values.push(params.language);
  }
  if (params.isPublic !== undefined) {
    conditions.push(`s.is_public = $${paramIndex++}`);
    values.push(params.isPublic);
  }
  if (params.tag) {
    conditions.push(`s.id IN (SELECT st.snippet_id FROM snippet_tags st JOIN tags t ON st.tag_id = t.id WHERE t.name = $${paramIndex++})`);
    values.push(params.tag.toLowerCase());
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const offset = (params.page - 1) * params.perPage;

  const countResult = await query(
    `SELECT COUNT(*) FROM snippets s ${whereClause}`,
    values
  );
  const total = parseInt(countResult.rows[0].count, 10);

  const result = await query(
    `SELECT s.*, u.display_name as owner_name, u.avatar_url as owner_avatar,
            COALESCE(
              array_agg(DISTINCT t.name) FILTER (WHERE t.name IS NOT NULL),
              '{}'
            ) as tags
     FROM snippets s
     LEFT JOIN users u ON s.owner_id = u.id
     LEFT JOIN snippet_tags st ON s.id = st.snippet_id
     LEFT JOIN tags t ON st.tag_id = t.id
     ${whereClause}
     GROUP BY s.id, u.display_name, u.avatar_url
     ORDER BY s.updated_at DESC
     LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
    [...values, params.perPage, offset]
  );

  const snippets = result.rows.map(rowToSnippet);
  return { snippets, total };
}

export async function updateSnippet(id: string, data: {
  title?: string;
  language?: string;
  content?: string;
  description?: string;
  isPublic?: boolean;
  tags?: string[];
  userId: string;
}): Promise<Snippet | null> {
  const existing = await getSnippetById(id);
  if (!existing) return null;

  const client = await getClient();
  try {
    await client.query('BEGIN');

    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (data.title !== undefined) { updates.push(`title = $${paramIndex++}`); values.push(data.title); }
    if (data.language !== undefined) { updates.push(`language = $${paramIndex++}`); values.push(data.language); }
    if (data.content !== undefined) { updates.push(`content = $${paramIndex++}`); values.push(data.content); }
    if (data.description !== undefined) { updates.push(`description = $${paramIndex++}`); values.push(data.description); }
    if (data.isPublic !== undefined) { updates.push(`is_public = $${paramIndex++}`); values.push(data.isPublic); }

    updates.push(`updated_at = NOW()`);

    if (updates.length > 1) {
      values.push(id);
      await client.query(
        `UPDATE snippets SET ${updates.join(', ')} WHERE id = $${paramIndex}`,
        values
      );
    }

    const versionResult = await client.query(
      'SELECT COALESCE(MAX(version), 0) + 1 as next_version FROM snippet_versions WHERE snippet_id = $1',
      [id]
    );
    const nextVersion = versionResult.rows[0].next_version;

    await client.query(
      `INSERT INTO snippet_versions (id, snippet_id, version, content, title, language, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [uuidv4(), id, nextVersion, data.content || existing.content, data.title || existing.title, data.language || existing.language, data.userId]
    );

    if (data.tags !== undefined) {
      await client.query('DELETE FROM snippet_tags WHERE snippet_id = $1', [id]);
      for (const tagName of data.tags) {
        let tagResult = await client.query('SELECT id FROM tags WHERE name = $1', [tagName.toLowerCase()]);
        let tagId: string;
        if (tagResult.rows.length === 0) {
          tagId = uuidv4();
          await client.query('INSERT INTO tags (id, name) VALUES ($1, $2)', [tagId, tagName.toLowerCase()]);
        } else {
          tagId = tagResult.rows[0].id;
        }
        await client.query(
          'INSERT INTO snippet_tags (snippet_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [id, tagId]
        );
      }
    }

    await client.query('COMMIT');

    const updated = await getSnippetById(id);
    if (updated) {
      await indexSnippet(updated);
    }
    return updated;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function deleteSnippet(id: string): Promise<boolean> {
  const result = await query('DELETE FROM snippets WHERE id = $1 RETURNING id', [id]);
  if (result.rows.length > 0) {
    await removeSnippetFromIndex(id);
    return true;
  }
  return false;
}

export async function getVersions(snippetId: string): Promise<any[]> {
  const result = await query(
    `SELECT sv.*, u.display_name as author_name
     FROM snippet_versions sv
     LEFT JOIN users u ON sv.created_by = u.id
     WHERE sv.snippet_id = $1
     ORDER BY sv.version DESC`,
    [snippetId]
  );
  return result.rows.map((r: any) => ({ ...rowToVersion(r), author_name: r.author_name }));
}

export async function getVersion(snippetId: string, version: number): Promise<any | null> {
  const result = await query(
    `SELECT sv.*, u.display_name as author_name
     FROM snippet_versions sv
     LEFT JOIN users u ON sv.created_by = u.id
     WHERE sv.snippet_id = $1 AND sv.version = $2`,
    [snippetId, version]
  );
  return result.rows[0] ? { ...rowToVersion(result.rows[0]), author_name: result.rows[0].author_name } : null;
}

export async function restoreVersion(snippetId: string, version: number, userId: string): Promise<Snippet | null> {
  const ver = await getVersion(snippetId, version);
  if (!ver) return null;
  return updateSnippet(snippetId, {
    content: ver.content,
    title: ver.title || undefined,
    language: ver.language || undefined,
    userId,
  });
}

export async function lockSnippet(snippetId: string, userId: string): Promise<boolean> {
  const existing = await query(
    'SELECT * FROM snippet_locks WHERE snippet_id = $1',
    [snippetId]
  );
  if (existing.rows.length > 0) {
    const lock = existing.rows[0];
    if (lock.expires_at && new Date(lock.expires_at) < new Date()) {
      await query('DELETE FROM snippet_locks WHERE snippet_id = $1', [snippetId]);
    } else if (lock.user_id !== userId) {
      return false;
    }
  }
  await query(
    `INSERT INTO snippet_locks (id, snippet_id, user_id, expires_at)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (snippet_id) DO UPDATE SET user_id = $3, locked_at = NOW(), expires_at = $4`,
    [uuidv4(), snippetId, userId, new Date(Date.now() + 60 * 60 * 1000)]
  );
  await query('UPDATE snippets SET is_locked = true WHERE id = $1', [snippetId]);
  return true;
}

export async function unlockSnippet(snippetId: string, userId: string): Promise<boolean> {
  const result = await query(
    'DELETE FROM snippet_locks WHERE snippet_id = $1 AND user_id = $2 RETURNING id',
    [snippetId, userId]
  );
  if (result.rows.length > 0) {
    await query('UPDATE snippets SET is_locked = false WHERE id = $1', [snippetId]);
    return true;
  }
  return false;
}

export async function getLock(snippetId: string) {
  const result = await query(
    `SELECT sl.*, u.display_name
     FROM snippet_locks sl
     JOIN users u ON sl.user_id = u.id
     WHERE sl.snippet_id = $1`,
    [snippetId]
  );
  if (result.rows.length === 0) return null;
  const lock = result.rows[0];
  if (lock.expires_at && new Date(lock.expires_at) < new Date()) {
    await query('DELETE FROM snippet_locks WHERE snippet_id = $1', [snippetId]);
    await query('UPDATE snippets SET is_locked = false WHERE id = $1', [snippetId]);
    return null;
  }
  return { id: lock.id, snippetId: lock.snippet_id, userId: lock.user_id, lockedAt: lock.locked_at, expiresAt: lock.expires_at, user: { id: lock.user_id, displayName: lock.display_name } };
}

export async function addCollaborator(snippetId: string, userId: string, role: 'viewer' | 'editor' | 'admin' = 'editor') {
  await query(
    `INSERT INTO snippet_collaborators (snippet_id, user_id, role)
     VALUES ($1, $2, $3)
     ON CONFLICT (snippet_id, user_id) DO UPDATE SET role = $3`,
    [snippetId, userId, role]
  );
}

export async function removeCollaborator(snippetId: string, userId: string) {
  await query(
    'DELETE FROM snippet_collaborators WHERE snippet_id = $1 AND user_id = $2',
    [snippetId, userId]
  );
}

export async function getCollaborators(snippetId: string) {
  const result = await query(
    `SELECT sc.*, u.display_name, u.avatar_url
     FROM snippet_collaborators sc
     JOIN users u ON sc.user_id = u.id
     WHERE sc.snippet_id = $1`,
    [snippetId]
  );
  return result.rows;
}

export async function getAllTags(): Promise<{ id: string; name: string; count: number }[]> {
  const result = await query(
    `SELECT t.id, t.name, COUNT(st.snippet_id) as count
     FROM tags t
     LEFT JOIN snippet_tags st ON t.id = st.tag_id
     GROUP BY t.id, t.name
     ORDER BY count DESC`
  );
  return result.rows;
}
