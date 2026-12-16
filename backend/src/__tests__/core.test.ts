import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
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

  it('issues and verifies HMAC session tokens and rejects tampered tokens', () => {
    const token = securityFirewall.issueSessionToken('usr_1', 'TRADER');
    assert.ok(token.startsWith('enomo_'));
    const verified = securityFirewall.verifySessionToken(token);
    assert.equal(verified?.userId, 'usr_1');
    assert.equal(verified?.role, 'TRADER');
    assert.equal(securityFirewall.verifySessionToken(`${token}x`), null);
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
