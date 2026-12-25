import { Router } from 'express';
import { ForexBrokerEngine } from '../engine/ForexBrokerEngine.js';
import { securityFirewall } from '../security/SecurityFirewall.js';
import { UserAccount } from '../types.js';

export function createTraderRoutes(broker: ForexBrokerEngine, requireAuth: any): Router {
  const router = Router();

  router.get('/account/state', requireAuth, (req, res) => {
    const user: UserAccount = (req as any).user;
    res.json({
      user: broker.sanitizeUser(user),
      metrics: broker.getUserMetrics(user),
      positions: broker.getUserPositions(user.id, user.activeMode),
      pendingOrders: broker.getUserPendingOrders(user.id, user.activeMode),
      closedTrades: broker.getUserClosedTrades(user.id, user.activeMode).slice(0, 100),
      riskConfig: broker.getRiskConfig(),
    });
  });

  router.post('/account/mode', requireAuth, (req, res) => {
    try {
      const user: UserAccount = (req as any).user;
      res.json({ user: broker.switchAccountMode(user.id, req.body.mode) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/account/leverage', requireAuth, (req, res) => {
    try {
      const user: UserAccount = (req as any).user;
      res.json({ user: broker.updateLeverage(user.id, Number(req.body.leverage)) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/account/demo-reset', requireAuth, (req, res) => {
    try {
      const user: UserAccount = (req as any).user;
      res.json({ user: broker.resetDemoAccount(user.id, Number(req.body.amount || 10000)) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/account/limits', requireAuth, (req, res) => {
    try {
      const user: UserAccount = (req as any).user;
      res.json({
        user: broker.updateDailyLimits(
          user.id,
          req.body.dailyLossLimit ?? null,
          req.body.dailyDepositLimit ?? null
        ),
      });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/orders', requireAuth, (req, res) => {
    try {
      const idem = req.headers['x-idempotency-key'] as string | undefined;
      if (!securityFirewall.claimIdempotencyKey(idem)) {
        res.status(409).json({ error: 'Duplicate order submission ignored.' });
        return;
      }
      const user: UserAccount = (req as any).user;
      res.json(broker.placeOrder(user.id, req.body));
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/positions/:id/close', requireAuth, (req, res) => {
    try {
      const user: UserAccount = (req as any).user;
      const pos = broker.getUserPositions(user.id).find((p) => p.id === String(req.params.id));
      if (!pos) {
        res.status(404).json({ error: 'Position not found.' });
        return;
      }
      const partialLots = req.body?.lots ? Number(req.body.lots) : undefined;
      res.json({ closed: broker.closePosition(pos.id, 'MANUAL', partialLots) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.patch('/positions/:id/sltp', requireAuth, (req, res) => {
    try {
      const user: UserAccount = (req as any).user;
      const sl = req.body.sl === null || req.body.sl === '' || req.body.sl === undefined ? null : Number(req.body.sl);
      const tp = req.body.tp === null || req.body.tp === '' || req.body.tp === undefined ? null : Number(req.body.tp);
      res.json({ position: broker.modifyPositionSlTp(user.id, String(req.params.id), sl, tp) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.delete('/pending-orders/:id', requireAuth, (req, res) => {
    try {
      const user: UserAccount = (req as any).user;
      res.json({ cancelled: broker.cancelPendingOrder(user.id, String(req.params.id)) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/kyc/submit', requireAuth, (req, res) => {
    try {
      const user: UserAccount = (req as any).user;
      res.json({
        user: broker.submitKyc(user.id, req.body.docType, req.body.docNumber, req.body.docImage),
      });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.get('/wallet/payment-settings', requireAuth, (_req, res) => {
    res.json({ paymentSettings: broker.getPaymentSettings() });
  });

  router.get('/wallet/transactions', requireAuth, (req, res) => {
    const user: UserAccount = (req as any).user;
    res.json({ transactions: broker.getUserTransactions(user.id) });
  });

  router.post('/wallet/deposit', requireAuth, (req, res) => {
    try {
      const idem = req.headers['x-idempotency-key'] as string | undefined;
      if (!securityFirewall.claimIdempotencyKey(idem)) {
        res.status(409).json({ error: 'Duplicate deposit submission ignored.' });
        return;
      }
      const user: UserAccount = (req as any).user;
      res.json({ transaction: broker.requestDeposit(user.id, req.body) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/wallet/withdraw', requireAuth, (req, res) => {
    try {
      const idem = req.headers['x-idempotency-key'] as string | undefined;
      if (!securityFirewall.claimIdempotencyKey(idem)) {
        res.status(409).json({ error: 'Duplicate withdrawal submission ignored.' });
        return;
      }
      const user: UserAccount = (req as any).user;
      res.json({ transaction: broker.requestWithdrawal(user.id, req.body) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  return router;
}
