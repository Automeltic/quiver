import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { handleOAuthLogin, refreshAccessToken } from '../services/authService';
import { findUserById } from '../services/authService';

const router = Router();

const loginSchema = z.object({
  provider: z.enum(['github', 'gitlab', 'google']),
  code: z.string().min(1),
  redirectUri: z.string().optional(),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

router.post('/login', validate(loginSchema), async (req: Request, res: Response) => {
  try {
    const { provider, code } = req.body;
    // In production, exchange code for access token with the OAuth provider
    // For now, simulate with a mock profile
    const mockProfile = {
      id: `${provider}-${code.substring(0, 8)}`,
      email: `user-${code.substring(0, 8)}@example.com`,
      name: `User ${code.substring(0, 8)}`,
      avatarUrl: `https://avatars.githubusercontent.com/u/${code.substring(0, 8)}`,
    };
    const { user, tokens } = await handleOAuthLogin(provider, mockProfile);
    res.json({
      success: true,
      data: {
        user: { id: user.id, email: user.email, displayName: user.displayName, avatarUrl: user.avatarUrl },
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/refresh', validate(refreshSchema), async (req: Request, res: Response) => {
  try {
    const tokens = await refreshAccessToken(req.body.refreshToken);
    if (!tokens) {
      return res.status(401).json({ success: false, error: 'Invalid refresh token' });
    }
    res.json({ success: true, data: tokens });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/me', authenticate, async (req: Request, res: Response) => {
  try {
    const user = await findUserById(req.user!.userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    res.json({
      success: true,
      data: { id: user.id, email: user.email, displayName: user.displayName, avatarUrl: user.avatarUrl, authProvider: user.authProvider },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
