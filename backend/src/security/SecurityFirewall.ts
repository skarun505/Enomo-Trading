import crypto from 'crypto';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { UserRole } from '../types.js';

export interface SecurityAuditEntry {
  timestamp: number;
  type: 'FORGED_TOKEN' | 'RATE_LIMIT_HIT' | 'DUPLICATE_IDEMPOTENCY' | 'INVALID_INPUT';
  endpoint: string;
  details: string;
}

class SecurityFirewall {
  private idempotencyKeys = new Map<string, number>();
  private securityLogs: SecurityAuditEntry[] = [];

  private getSecret(): string {
    const secret = process.env.SESSION_SECRET || process.env.JWT_SECRET;
    if (secret) return secret;
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SESSION_SECRET (or JWT_SECRET) must be set in production.');
    }
    return 'enomo-fx-default-dev-secret-change-in-prod';
  }

  private getTokenTtlMs(): number {
    const days = Number(process.env.SESSION_TTL_DAYS || 7);
    return Math.max(1, Number.isFinite(days) ? days : 7) * 24 * 60 * 60 * 1000;
  }

  public securityHeaders() {
    return helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    });
  }

  public authRateLimiter() {
    return rateLimit({
      windowMs: 60 * 1000,
      max: 40,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many authentication attempts. Please wait a minute.' },
    });
  }

  public keepAliveRateLimiter() {
    return rateLimit({
      windowMs: 60 * 1000,
      max: 6,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many keepalive requests. Please wait a minute.' },
    });
  }

  public sanitizeString(val: unknown): string {
    if (typeof val !== 'string') return '';
    return val
      .replace(/<[^>]*>/g, '')
      .replace(/javascript:/gi, '')
      .replace(/[\x00-\x1F\x7F]/g, '')
      .trim();
  }

  public validateBase64Image(val: unknown): { valid: boolean; error?: string } {
    if (typeof val !== 'string') return { valid: false, error: 'Invalid image payload.' };
    if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(val)) {
      return { valid: false, error: 'Only PNG, JPG, WEBP, or GIF images are allowed.' };
    }
    if (val.length > 6_000_000) {
      return { valid: false, error: 'Image size must be under 4.5 MB.' };
    }
    return { valid: true };
  }

  public hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return `scrypt:${salt}:${derived}`;
  }

  public verifyPassword(password: string, storedHash: string): boolean {
    if (storedHash.startsWith('scrypt:')) {
      const [, salt, key] = storedHash.split(':');
      if (!salt || !key) return false;
      const derived = crypto.scryptSync(password, salt, 64);
      const keyBuf = Buffer.from(key, 'hex');
      if (derived.length !== keyBuf.length) return false;
      return crypto.timingSafeEqual(derived, keyBuf);
    }
    // Backward compatibility with legacy sha256 hashes (constant-time compare)
    const legacy = Buffer.from(crypto.createHash('sha256').update(password).digest('hex'));
    const stored = Buffer.from(storedHash);
    if (legacy.length !== stored.length) return false;
    return crypto.timingSafeEqual(legacy, stored);
  }

  public issueSessionToken(userId: string, role: UserRole): string {
    const payload = {
      userId,
      role,
      iat: Date.now(),
      nonce: crypto.randomBytes(12).toString('hex'),
    };
    const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const sig = crypto
      .createHmac('sha256', this.getSecret())
      .update(payloadB64)
      .digest('base64url');
    return `enomo_${payloadB64}.${sig}`;
  }

  public verifySessionToken(
    token?: string
  ): { userId: string; role: UserRole; iat: number } | null {
    if (!token || !token.startsWith('enomo_')) return null;
    const raw = token.slice(6);
    const dotIdx = raw.indexOf('.');
    if (dotIdx <= 0) return null;
    const payloadB64 = raw.slice(0, dotIdx);
    const sig = raw.slice(dotIdx + 1);
    const expectedSig = crypto
      .createHmac('sha256', this.getSecret())
      .update(payloadB64)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      this.logSecurity('FORGED_TOKEN', 'auth', 'Invalid HMAC signature on session token');
      return null;
    }
    try {
      const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
      if (!parsed?.userId || !parsed?.role || typeof parsed?.iat !== 'number') return null;
      if (Date.now() - parsed.iat > this.getTokenTtlMs()) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  public claimIdempotencyKey(key?: string, ttlMs = 15000): boolean {
    if (!key) return true;
    const now = Date.now();
    if (this.idempotencyKeys.size > 500) {
      for (const [k, exp] of this.idempotencyKeys.entries()) {
        if (exp <= now) this.idempotencyKeys.delete(k);
      }
    }
    const existing = this.idempotencyKeys.get(key);
    if (existing && existing > now) {
      this.logSecurity('DUPLICATE_IDEMPOTENCY', 'api', `Duplicate key rejected: ${key}`);
      return false;
    }
    this.idempotencyKeys.set(key, now + ttlMs);
    return true;
  }

  public logSecurity(
    type: SecurityAuditEntry['type'],
    endpoint: string,
    details: string
  ) {
    this.securityLogs.unshift({ timestamp: Date.now(), type, endpoint, details });
    if (this.securityLogs.length > 300) this.securityLogs.pop();
  }

  public getSecurityLogs() {
    return this.securityLogs;
  }
}

export const securityFirewall = new SecurityFirewall();
