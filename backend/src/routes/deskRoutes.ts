import { Router } from 'express';
import { ForexBrokerEngine } from '../engine/ForexBrokerEngine.js';
import { ForexMarketEngine } from '../market/ForexMarketEngine.js';
import { SupportManager } from '../services/SupportManager.js';
import { securityFirewall } from '../security/SecurityFirewall.js';
import { UserAccount } from '../types.js';

export function createDeskRoutes(
  broker: ForexBrokerEngine,
  market: ForexMarketEngine,
  support: SupportManager,
  requireAuth: any,
  requireDeskRole: any,
  requireAdminRole: any
): Router {
  const router = Router();

  router.get('/overview', requireAuth, requireDeskRole, (_req, res) => {
    res.json({ overview: broker.getAdminOverview() });
  });

  router.get('/users', requireAuth, requireDeskRole, (_req, res) => {
    res.json({ users: broker.getAllUsers() });
  });

  router.post('/users/:id/kyc', requireAuth, requireDeskRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      res.json({ user: broker.reviewKyc(actor, String(req.params.id), req.body.decision, req.body.reason) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/users/:id/adjust', requireAuth, requireDeskRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      const deltaUSD = Number(req.body.deltaUSD);
      if (!Number.isFinite(deltaUSD)) {
        res.status(400).json({ error: 'Invalid deltaUSD amount.' });
        return;
      }
      res.json({
        user: broker.adjustUserBalance(
          actor,
          String(req.params.id),
          req.body.mode || 'REAL',
          deltaUSD,
          req.body.note || 'Manual Desk Adjustment'
        ),
      });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/users/:id/freeze', requireAuth, requireDeskRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      res.json({ user: broker.toggleUserFreeze(actor, String(req.params.id), Boolean(req.body.isFrozen)) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/users/:id/crypto', requireAuth, requireDeskRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      res.json({
        user: broker.toggleUserCrypto(actor, String(req.params.id), Boolean(req.body.cryptoEnabled)),
      });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.put('/users/:id/risk', requireAuth, requireDeskRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      res.json({
        user: broker.updateUserCustomRisk(actor, String(req.params.id), req.body),
      });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/users', requireAuth, requireDeskRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      res.json({ user: broker.createDeskUser(actor, req.body) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/users/verify-create', requireAuth, requireDeskRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      res.json({ user: broker.verifyAndCreateDeskUser(actor, req.body) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/users/:id/reset-password', requireAuth, requireDeskRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      res.json({ user: broker.resetUserPasswordByDesk(actor, String(req.params.id), req.body.newPassword) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/users/:id/reset-demo', requireAuth, requireDeskRole, (req, res) => {
    try {
      res.json({ user: broker.resetDemoAccount(String(req.params.id), 10000) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.delete('/users/:id', requireAuth, requireAdminRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      res.json(broker.deleteUserByAdmin(actor, String(req.params.id)));
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.patch('/users/:id', requireAuth, requireDeskRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      res.json({ user: broker.updateUserByDesk(actor, String(req.params.id), req.body) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.get('/users/:id/trades', requireAuth, requireDeskRole, (req, res) => {
    res.json(broker.getUserTradesByDesk(String(req.params.id)));
  });

  router.get('/users/:id/transactions', requireAuth, requireDeskRole, (req, res) => {
    res.json({ transactions: broker.getUserTransactionsByDesk(String(req.params.id)) });
  });

  router.get('/users/:id/kyc-doc', requireAuth, requireDeskRole, (req, res) => {
    res.json({ kycDocImage: broker.getUserKycDoc(String(req.params.id)) });
  });

  router.delete('/users/:id/trades', requireAuth, requireAdminRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      res.json(broker.clearUserTradesByAdmin(actor, String(req.params.id)));
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.delete('/users/:id/deposits', requireAuth, requireAdminRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      res.json(broker.clearUserDepositsByAdmin(actor, String(req.params.id)));
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.delete('/transactions/:id', requireAuth, requireAdminRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      res.json(broker.deleteTransactionByAdmin(actor, String(req.params.id)));
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.get('/transactions', requireAuth, requireDeskRole, (_req, res) => {
    res.json({ transactions: broker.getAllTransactions() });
  });

  router.get('/transactions/:id/proof', requireAuth, requireDeskRole, (req, res) => {
    res.json({ paymentScreenshot: broker.getTransactionProof(String(req.params.id)) });
  });

  router.post('/transactions/:id/review', requireAuth, requireDeskRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      res.json({
        transaction: broker.reviewTransaction(actor, String(req.params.id), req.body.decision, req.body.reason),
      });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.get('/positions', requireAuth, requireDeskRole, (_req, res) => {
    res.json({
      positions: broker.getAllPositions(),
      closedTrades: broker.getAllClosedTrades().slice(0, 100),
    });
  });

  router.post('/positions/:id/force-close', requireAuth, requireDeskRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      const rawPrice = req.body?.customExitPrice;
      const customPrice =
        rawPrice !== undefined && rawPrice !== null && rawPrice !== '' ? Number(rawPrice) : undefined;
      if (customPrice !== undefined && (!Number.isFinite(customPrice) || customPrice <= 0)) {
        res.status(400).json({ error: 'Invalid customExitPrice.' });
        return;
      }
      res.json({
        closed: broker.closePosition(String(req.params.id), 'ADMIN_CLOSE', undefined, actor, customPrice),
      });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.get('/risk', requireAuth, requireDeskRole, (_req, res) => {
    res.json({ riskConfig: broker.getRiskConfig() });
  });

  router.put('/risk', requireAuth, requireDeskRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      res.json({ riskConfig: broker.updateRiskConfig(actor, req.body) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.put('/payment-settings', requireAuth, requireDeskRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      res.json({ paymentSettings: broker.updatePaymentSettings(actor, req.body) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.get('/coupons', requireAuth, requireDeskRole, (_req, res) => {
    res.json({ coupons: broker.getCoupons() });
  });

  router.post('/coupons', requireAuth, requireDeskRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      res.json({ coupon: broker.createCoupon(actor, req.body) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/coupons/:id/toggle', requireAuth, requireDeskRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      res.json({ coupon: broker.toggleCoupon(actor, String(req.params.id)) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/instruments', requireAuth, requireDeskRole, (req, res) => {
    try {
      const created = market.addInstrument(req.body);
      res.json({ instrument: created });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.patch('/instruments/:symbol', requireAuth, requireDeskRole, (req, res) => {
    const symbol = decodeURIComponent(String(req.params.symbol));
    const updated = market.updateInstrument(symbol, req.body);
    if (!updated) {
      res.status(404).json({ error: 'Instrument not found.' });
      return;
    }
    res.json({ instrument: updated });
  });

  router.post('/users/:id/set-balances', requireAuth, requireDeskRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      const demoBalance = Number(req.body.demoBalance);
      const realBalance = Number(req.body.realBalance);
      if (!Number.isFinite(demoBalance) || !Number.isFinite(realBalance)) {
        res.status(400).json({ error: 'Invalid demoBalance or realBalance.' });
        return;
      }
      res.json({
        user: broker.setUserBalances(
          actor,
          String(req.params.id),
          demoBalance,
          realBalance
        ),
      });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.delete('/coupons/:id', requireAuth, requireDeskRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      res.json(broker.deleteCouponByDesk(actor, String(req.params.id)));
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.get('/security-logs', requireAuth, requireAdminRole, (_req, res) => {
    res.json({ securityLogs: securityFirewall.getSecurityLogs() });
  });

  router.get('/audit-logs', requireAuth, requireDeskRole, (_req, res) => {
    res.json({ logs: broker.getAuditLogs() });
  });

  router.get('/support/tickets', requireAuth, requireDeskRole, (_req, res) => {
    res.json({ tickets: support.getAllTickets() });
  });

  router.patch('/support/tickets/:id/status', requireAuth, requireDeskRole, (req, res) => {
    try {
      res.json({ ticket: support.updateStatus(String(req.params.id), req.body.status) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  router.post('/support/tickets/:id/reply', requireAuth, requireDeskRole, (req, res) => {
    try {
      const actor: UserAccount = (req as any).user;
      res.json({
        ticket: support.replyToTicket(
          String(req.params.id),
          { id: actor.id, name: actor.name, role: actor.role },
          req.body.text
        ),
      });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  return router;
}
