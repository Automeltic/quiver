import { pool } from '../models/db';
import { v4 as uuidv4 } from 'uuid';

async function seed() {
  console.log('Seeding database...');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const userId = uuidv4();
    await client.query(
      `INSERT INTO users (id, email, display_name, avatar_url, auth_provider, auth_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [userId, 'alice@example.com', 'Alice', null, 'github', 'alice-gh-id']
    );

    const userId2 = uuidv4();
    await client.query(
      `INSERT INTO users (id, email, display_name, avatar_url, auth_provider, auth_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [userId2, 'bob@example.com', 'Bob', null, 'github', 'bob-gh-id']
    );

    const snippets = [
      { title: 'Quick Sort in Python', language: 'python', content: 'def quicksort(arr):\n    if len(arr) <= 1:\n        return arr\n    pivot = arr[len(arr) // 2]\n    left = [x for x in arr if x < pivot]\n    middle = [x for x in arr if x == pivot]\n    right = [x for x in arr if x > pivot]\n    return quicksort(left) + middle + quicksort(right)', tags: ['sorting', 'python', 'algorithm'] },
      { title: 'React useState Hook', language: 'javascript', content: 'import { useState } from "react";\n\nfunction Counter() {\n  const [count, setCount] = useState(0);\n  return (\n    <div>\n      <p>Count: {count}</p>\n      <button onClick={() => setCount(count + 1)}>+</button>\n    </div>\n  );\n}', tags: ['react', 'hooks', 'javascript'] },
      { title: 'Docker Compose Example', language: 'yaml', content: 'version: "3.8"\nservices:\n  web:\n    build: .\n    ports:\n      - "3000:3000"\n    environment:\n      NODE_ENV: production\n  db:\n    image: postgres:16\n    volumes:\n      - pgdata:/var/lib/postgresql/data', tags: ['docker', 'devops', 'yaml'] },
    ];

    for (const snippet of snippets) {
      const snippetId = uuidv4();
      await client.query(
        `INSERT INTO snippets (id, owner_id, title, language, content, is_public)
         VALUES ($1, $2, $3, $4, $5, true)`,
        [snippetId, userId, snippet.title, snippet.language, snippet.content]
      );

      await client.query(
        `INSERT INTO snippet_versions (id, snippet_id, version, content, title, language, created_by)
         VALUES ($1, $2, 1, $3, $4, $5, $6)`,
        [uuidv4(), snippetId, snippet.content, snippet.title, snippet.language, userId]
      );

      for (const tagName of snippet.tags) {
        let tagResult = await client.query('SELECT id FROM tags WHERE name = $1', [tagName]);
        let tagId: string;
        if (tagResult.rows.length === 0) {
          tagId = uuidv4();
          await client.query('INSERT INTO tags (id, name) VALUES ($1, $2)', [tagId, tagName]);
        } else {
          tagId = tagResult.rows[0].id;
        }
        await client.query(
          'INSERT INTO snippet_tags (snippet_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [snippetId, tagId]
        );
      }
    }

    await client.query('COMMIT');
    console.log('Seed completed successfully');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
