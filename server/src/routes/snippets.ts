import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authenticate, optionalAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  createSnippet, getSnippetById, listSnippets, updateSnippet, deleteSnippet,
  getVersions, getVersion, restoreVersion, lockSnippet, unlockSnippet, getLock,
  addCollaborator, removeCollaborator, getCollaborators, getAllTags,
} from '../services/snippetService';

const router = Router();

const createSnippetSchema = z.object({
  title: z.string().min(1).max(255),
  language: z.string().min(1).max(50),
  content: z.string().min(1),
  description: z.string().optional(),
  isPublic: z.boolean().optional(),
  tags: z.array(z.string().max(50)).max(20).optional(),
});

const updateSnippetSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  language: z.string().min(1).max(50).optional(),
  content: z.string().min(1).optional(),
  description: z.string().optional(),
  isPublic: z.boolean().optional(),
  tags: z.array(z.string().max(50)).max(20).optional(),
});

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(20),
  language: z.string().optional(),
  tag: z.string().optional(),
  ownerId: z.string().optional(),
});

router.get('/', optionalAuth, validate(listQuerySchema, 'query'), async (req: Request, res: Response) => {
  try {
    const { page, perPage, language, tag, ownerId } = req.query as any;
    const isPublic = req.user ? undefined : true;
    const result = await listSnippets({ page, perPage, language, tag, ownerId, isPublic });
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/', authenticate, validate(createSnippetSchema), async (req: Request, res: Response) => {
  try {
    const snippet = await createSnippet({ ...req.body, ownerId: req.user!.userId });
    res.status(201).json({ success: true, data: snippet });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/:id', optionalAuth, async (req: Request, res: Response) => {
  try {
    const snippet = await getSnippetById(req.params.id);
    if (!snippet) {
      return res.status(404).json({ success: false, error: 'Snippet not found' });
    }
    if (!snippet.isPublic && (!req.user || req.user.userId !== snippet.ownerId)) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }
    res.json({ success: true, data: snippet });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/:id', authenticate, validate(updateSnippetSchema), async (req: Request, res: Response) => {
  try {
    const snippet = await updateSnippet(req.params.id, { ...req.body, userId: req.user!.userId });
    if (!snippet) {
      return res.status(404).json({ success: false, error: 'Snippet not found' });
    }
    res.json({ success: true, data: snippet });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const snippet = await getSnippetById(req.params.id);
    if (!snippet) {
      return res.status(404).json({ success: false, error: 'Snippet not found' });
    }
    if (snippet.ownerId !== req.user!.userId) {
      return res.status(403).json({ success: false, error: 'Only the owner can delete snippets' });
    }
    await deleteSnippet(req.params.id);
    res.json({ success: true, message: 'Snippet deleted' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/:id/versions', authenticate, async (req: Request, res: Response) => {
  try {
    const versions = await getVersions(req.params.id);
    res.json({ success: true, data: versions });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/:id/versions/:version', authenticate, async (req: Request, res: Response) => {
  try {
    const version = await getVersion(req.params.id, parseInt(req.params.version, 10));
    if (!version) {
      return res.status(404).json({ success: false, error: 'Version not found' });
    }
    res.json({ success: true, data: version });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/:id/restore/:version', authenticate, async (req: Request, res: Response) => {
  try {
    const snippet = await restoreVersion(req.params.id, parseInt(req.params.version, 10), req.user!.userId);
    if (!snippet) {
      return res.status(404).json({ success: false, error: 'Snippet or version not found' });
    }
    res.json({ success: true, data: snippet });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/:id/lock', authenticate, async (req: Request, res: Response) => {
  try {
    const success = await lockSnippet(req.params.id, req.user!.userId);
    if (!success) {
      return res.status(409).json({ success: false, error: 'Snippet is already locked by another user' });
    }
    res.json({ success: true, message: 'Snippet locked' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/:id/lock', authenticate, async (req: Request, res: Response) => {
  try {
    const success = await unlockSnippet(req.params.id, req.user!.userId);
    if (!success) {
      return res.status(404).json({ success: false, error: 'Lock not found or not owned by you' });
    }
    res.json({ success: true, message: 'Snippet unlocked' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/:id/lock', async (req: Request, res: Response) => {
  try {
    const lock = await getLock(req.params.id);
    res.json({ success: true, data: lock });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/:id/collaborators', authenticate, async (req: Request, res: Response) => {
  try {
    const collaborators = await getCollaborators(req.params.id);
    res.json({ success: true, data: collaborators });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/:id/collaborators', authenticate, validate(z.object({ userId: z.string(), role: z.enum(['viewer', 'editor', 'admin']).optional() })), async (req: Request, res: Response) => {
  try {
    await addCollaborator(req.params.id, req.body.userId, req.body.role);
    res.json({ success: true, message: 'Collaborator added' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/:id/collaborators/:userId', authenticate, async (req: Request, res: Response) => {
  try {
    await removeCollaborator(req.params.id, req.params.userId);
    res.json({ success: true, message: 'Collaborator removed' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
