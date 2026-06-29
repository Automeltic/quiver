import { MeiliSearch } from 'meilisearch';
import { config } from '../config';

export const meilisearch = new MeiliSearch({
  host: config.meilisearch.host,
  apiKey: config.meilisearch.apiKey,
});

const SNIPPETS_INDEX = 'snippets';

export async function initSearchIndex() {
  try {
    const indexes = await meilisearch.getIndexes();
    const exists = indexes.results.some((i: any) => i.uid === SNIPPETS_INDEX);
    if (!exists) {
      await meilisearch.createIndex(SNIPPETS_INDEX, { primaryKey: 'id' });
    }
    await meilisearch.index(SNIPPETS_INDEX).updateSettings({
      searchableAttributes: ['title', 'content', 'tags', 'description'],
      filterableAttributes: ['language', 'tags', 'isPublic', 'ownerId'],
      sortableAttributes: ['createdAt', 'updatedAt'],
      rankingRules: ['words', 'typo', 'proximity', 'attribute', 'sort', 'exactness'],
    });
  } catch (err) {
    console.error('Failed to init search index:', err);
  }
}

export async function indexSnippet(snippet: any) {
  try {
    await meilisearch.index(SNIPPETS_INDEX).addDocuments([{
      id: snippet.id,
      title: snippet.title,
      content: snippet.content,
      description: snippet.description || '',
      language: snippet.language,
      tags: snippet.tags || [],
      isPublic: snippet.isPublic,
      ownerId: snippet.ownerId,
      createdAt: snippet.createdAt,
      updatedAt: snippet.updatedAt,
    }]);
  } catch (err) {
    console.error('Failed to index snippet:', err);
  }
}

export async function removeSnippetFromIndex(id: string) {
  try {
    await meilisearch.index(SNIPPETS_INDEX).deleteDocument(id);
  } catch (err) {
    console.error('Failed to remove snippet from index:', err);
  }
}

export async function searchSnippets(query: string, options: {
  language?: string;
  tags?: string[];
  page?: number;
  perPage?: number;
}) {
  const { language, tags, page = 1, perPage = 20 } = options;
  const filter: string[] = ['isPublic = true'];
  if (language) filter.push(`language = ${language}`);
  if (tags && tags.length > 0) {
    filter.push(tags.map(t => `tags = ${t}`).join(' OR '));
  }
  const result = await meilisearch.index(SNIPPETS_INDEX).search(query, {
    filter: filter.join(' AND '),
    page,
    hitsPerPage: perPage,
    attributesToHighlight: ['title', 'content'],
  });
  return result;
}
