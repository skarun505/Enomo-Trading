import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import { securityFirewall } from '../security/SecurityFirewall.js';
import {
  calculateAccountMetrics,
  calculatePips,
  calculatePnlUSD,
  calculateRequiredMarginUSD,
} from '../forexMath.js';
import { ForexMarketEngine } from '../market/ForexMarketEngine.js';

describe('SecurityFirewall', () => {
  it('hashes and verifies scrypt passwords', () => {
    const hash = securityFirewall.hashPassword('EnomoFX@2026');
    assert.ok(hash.startsWith('scrypt:'));
    assert.equal(securityFirewall.verifyPassword('EnomoFX@2026', hash), true);
    assert.equal(securityFirewall.verifyPassword('WrongPass', hash), false);
  });

  it('verifies legacy sha256 hashes safely', () => {
    const legacy = crypto.createHash('sha256').update('LegacyPass123').digest('hex');
    assert.equal(securityFirewall.verifyPassword('LegacyPass123', legacy), true);
    assert.equal(securityFirewall.verifyPassword('WrongPass123', legacy), false);
  });

  it('issues and verifies HMAC session tokens and rejects tampered tokens', () => {
    const token = securityFirewall.issueSessionToken('usr_1', 'TRADER');
    assert.ok(token.startsWith('enomo_'));
    const verified = securityFirewall.verifySessionToken(token);
    assert.equal(verified?.userId, 'usr_1');
    assert.equal(verified?.role, 'TRADER');
    assert.equal(securityFirewall.verifySessionToken(`${token}x`), null);
  });

  it('rejects expired session tokens', () => {
    const secret =
      process.env.SESSION_SECRET ||
      process.env.JWT_SECRET ||
      'enomo-fx-default-dev-secret-change-in-prod';
    const expiredPayload = Buffer.from(
      JSON.stringify({
        userId: 'usr_old',
        role: 'TRADER',
        iat: Date.now() - 30 * 24 * 60 * 60 * 1000,
        nonce: 'abc',
      })
    ).toString('base64url');
    const sig = crypto.createHmac('sha256', secret).update(expiredPayload).digest('base64url');
    assert.equal(securityFirewall.verifySessionToken(`enomo_${expiredPayload}.${sig}`), null);
  });

  it('rejects duplicate idempotency keys within TTL', () => {
    const key = `test-idem-${Date.now()}`;
    assert.equal(securityFirewall.claimIdempotencyKey(key, 5000), true);
    assert.equal(securityFirewall.claimIdempotencyKey(key, 5000), false);
  });

  it('sanitizes HTML and script strings', () => {
    assert.equal(securityFirewall.sanitizeString('<script>x</script>Hello'), 'xHello');
    assert.equal(securityFirewall.sanitizeString('javascript:alert(1)'), 'alert(1)');
  });
});

describe('ForexMath', () => {
  const market = new ForexMarketEngine();
  const eurusd = market.getInstrument('EUR/USD')!;

  it('computes pips and P&L for EUR/USD 0.10 mini lot', () => {
    const pips = calculatePips(eurusd, 'BUY', 1.0840, 1.0860);
    assert.equal(pips, 20);
    const pnl = calculatePnlUSD(eurusd, 'BUY', 0.10, 1.0840, 1.0860);
    assert.equal(pnl, 20); // 20 pips * $1/pip = $20
  });

  it('computes required margin and account metrics', () => {
    const margin = calculateRequiredMarginUSD(eurusd, 0.10, 1.0850, 100);
    assert.equal(margin, 108.5);
    const metrics = calculateAccountMetrics(1000, [], 80, 50);
    assert.equal(metrics.equity, 1000);
    assert.equal(metrics.freeMargin, 1000);
    assert.equal(metrics.isStopOut, false);
  });
});
