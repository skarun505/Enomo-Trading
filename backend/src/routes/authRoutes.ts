import { Router, Request, Response, NextFunction } from 'express';
import { ForexBrokerEngine } from '../engine/ForexBrokerEngine.js';
import { UserAccount } from '../types.js';

export function getAuthToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return undefined;
}

export function createAuthMiddleware(broker: ForexBrokerEngine) {
  const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    const user = broker.getUserByToken(getAuthToken(req));
    if (!user) {
      res.status(401).json({ error: 'Unauthorized. Please log in.' });
      return;
    }
    (req as any).user = user;
    next();
  };

  const requireDeskRole = (req: Request, res: Response, next: NextFunction) => {
    const user: UserAccount | undefined = (req as any).user;
    if (!user || (user.role !== 'MANAGER' && user.role !== 'ADMIN')) {
      res.status(403).json({ error: 'Manager or Admin role required.' });
      return;
    }
    next();
  };

  const requireAdminRole = (req: Request, res: Response, next: NextFunction) => {
    const user: UserAccount | undefined = (req as any).user;
    if (!user || user.role !== 'ADMIN') {
      res.status(403).json({ error: 'Super Admin role required.' });
      return;
    }
    next();
  };

  return { requireAuth, requireDeskRole, requireAdminRole };
}

export function createAuthRoutes(
  broker: ForexBrokerEngine,
  rateLimiter: any,
  requireAuth: any
): Router {
  const router = Router();

  router.post('/request-otp', rateLimiter, async (req, res) => {
    try {
      res.json(await broker.requestRegisterOtp(req.body));
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/verify-register-otp', rateLimiter, (req, res) => {
    try {
      res.json(broker.verifyRegisterOtp(req.body.email, req.body.otp));
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/forgot-password', rateLimiter, async (req, res) => {
    try {
      res.json(await broker.requestForgotPasswordOtp(req.body.email));
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/reset-password', rateLimiter, (req, res) => {
    try {
      res.json(broker.resetPasswordWithOtp(req.body.email, req.body.otp, req.body.newPassword));
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/register', rateLimiter, (req, res) => {
    if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DIRECT_REGISTER !== 'true') {
      res.status(403).json({ error: 'Direct registration is disabled. Please verify your email with OTP.' });
      return;
    }
    try {
      res.json(broker.register(req.body));
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/login', rateLimiter, (req, res) => {
    try {
      res.json(broker.login(req.body.email, req.body.password));
    } catch (e: any) {
      res.status(401).json({ error: e.message });
    }
  });

  router.post('/logout', (req, res) => {
    const token = getAuthToken(req);
    if (token) broker.logout(token);
    res.json({ ok: true });
  });

  router.get('/me', requireAuth, (req, res) => {
    const user: UserAccount = (req as any).user;
    res.json({ user: broker.sanitizeUser(user) });
  });

  return router;
}
