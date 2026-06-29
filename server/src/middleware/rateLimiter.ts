import { Request, Response, NextFunction } from 'express';
import { checkRateLimit } from '../models/redis';
import { config } from '../config';

export function rateLimiter(req: Request, res: Response, next: NextFunction) {
  const key = req.user?.userId || req.ip || 'anonymous';
  const allowed = checkRateLimit(key, config.rateLimit.maxRequests, config.rateLimit.windowMs);
  if (!allowed) {
    return res.status(429).json({ success: false, error: 'Too many requests, please try again later' });
  }
  next();
}
