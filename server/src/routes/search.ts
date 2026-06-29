import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate';
import { searchSnippets } from '../models/search';

const router = Router();

const searchQuerySchema = z.object({
  q: z.string().min(1),
  language: z.string().optional(),
  tags: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(20),
});

router.get('/', validate(searchQuerySchema, 'query'), async (req: Request, res: Response) => {
  try {
    const { q, language, tags, page, perPage } = req.query as any;
    const tagArray = tags ? tags.split(',').map((t: string) => t.trim()) : undefined;
    const results = await searchSnippets(q, { language, tags: tagArray, page, perPage });
    res.json({
      success: true,
      data: {
        results: results.hits,
        total: results.totalHits || 0,
        page: results.page || page,
        perPage: results.hitsPerPage || perPage,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
