import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import compression from 'compression';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { ForexMarketEngine } from './market/ForexMarketEngine.js';
import { ForexBrokerEngine } from './engine/ForexBrokerEngine.js';
import { SupportManager } from './services/SupportManager.js';
import { securityFirewall } from './security/SecurityFirewall.js';
import { checkSupabaseHealth, pingSupabaseKeepAlive, startSupabaseKeepAlive } from './db/supabase.js';
import { createAuthMiddleware, createAuthRoutes } from './routes/authRoutes.js';
import { createMarketRoutes } from './routes/marketRoutes.js';
import { createTraderRoutes } from './routes/traderRoutes.js';
import { createDeskRoutes } from './routes/deskRoutes.js';
import { createSupportRoutes } from './routes/supportRoutes.js';
import { attachWebSocketHub } from './ws/wsHub.js';

const PORT = Number(process.env.PORT || 4005);
const app = express();

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(securityFirewall.securityHeaders());
app.use(
  cors(
    allowedOrigins.length > 0
      ? {
          origin: (origin, cb) => {
            if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
            cb(new Error('Not allowed by CORS'));
          },
        }
      : undefined
  )
);
app.use(compression());
app.use(express.json({ limit: '10mb' }));

const market = new ForexMarketEngine();
const broker = new ForexBrokerEngine(market);
const support = new SupportManager();

const { requireAuth, requireDeskRole, requireAdminRole } = createAuthMiddleware(broker);

app.get('/api/health', async (_req, res) => {
  const supabase = await checkSupabaseHealth();
  res.json({ ok: true, service: 'Enomo Forex Trading API', supabase, timestamp: Date.now() });
});

app.post('/api/supabase/keepalive', securityFirewall.keepAliveRateLimiter(), async (_req, res) => {
  const result = await pingSupabaseKeepAlive();
  res.json(result);
});

app.use('/api/auth', createAuthRoutes(broker, securityFirewall.authRateLimiter(), requireAuth));
app.use('/api/market', createMarketRoutes(market));
app.use('/api', createTraderRoutes(broker, requireAuth));
app.use('/api/desk', createDeskRoutes(broker, market, support, requireAuth, requireDeskRole, requireAdminRole));
app.use('/api/support', createSupportRoutes(support, requireAuth));

// Serve built frontend (Render / production single-service deployment)
const frontendDist = [
  path.resolve(process.cwd(), 'frontend', 'dist'),
  path.resolve(process.cwd(), '..', 'frontend', 'dist'),
].find((p) => fs.existsSync(path.join(p, 'index.html')));

if (frontendDist) {
  app.use(express.static(frontendDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/ws')) return next();
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

const server = http.createServer(app);
const wss = attachWebSocketHub(server, market, broker);
market.setActiveCheck(() => wss.clients.size > 0 || broker.getAllPositions().length > 0);

market.start();
startSupabaseKeepAlive();
server.listen(PORT, () => {
  console.log(`[Enomo Forex Backend] Running on http://localhost:${PORT} (WS /ws)`);
});
