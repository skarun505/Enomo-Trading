import { Router } from 'express';
import { SupportManager } from '../services/SupportManager.js';
import { UserAccount } from '../types.js';

export function createSupportRoutes(support: SupportManager, requireAuth: any): Router {
  const router = Router();

  router.get('/tickets', requireAuth, (req, res) => {
    const user: UserAccount = (req as any).user;
    res.json({ tickets: support.getUserTickets(user.id) });
  });

  router.post('/tickets', requireAuth, (req, res) => {
    try {
      const user: UserAccount = (req as any).user;
      const ticket = support.createTicket({
        userId: user.id,
        userEmail: user.email,
        userName: user.name,
        category: req.body.category,
        subject: req.body.subject,
        message: req.body.message,
      });
      res.json({ ticket });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/tickets/:id/reply', requireAuth, (req, res) => {
    try {
      const user: UserAccount = (req as any).user;
      const ticket = support.replyToTicket(
        String(req.params.id),
        { id: user.id, name: user.name, role: user.role },
        req.body.text
      );
      res.json({ ticket });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  return router;
}
