import { Router, Request, Response } from 'express';
import { getAllTags } from '../services/snippetService';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  try {
    const tags = await getAllTags();
    res.json({ success: true, data: tags });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
