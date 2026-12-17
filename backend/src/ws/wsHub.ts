import http from 'http';
import { WebSocket, WebSocketServer } from 'ws';
import { ForexMarketEngine } from '../market/ForexMarketEngine.js';
import { ForexBrokerEngine } from '../engine/ForexBrokerEngine.js';

export function attachWebSocketHub(
  server: http.Server,
  market: ForexMarketEngine,
  broker: ForexBrokerEngine
) {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    ws.send(
      JSON.stringify({
        type: 'snapshot',
        quotes: market.getQuotes(),
        instruments: market.getInstruments(),
      })
    );
  });

  broker.on('tick_broadcast', (quotes) => {
    if (wss.clients.size === 0) return;
    const payload = JSON.stringify({ type: 'ticks', quotes });
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  });

  broker.on('user_update', (data) => {
    if (wss.clients.size === 0) return;
    const payload = JSON.stringify({ type: 'user_update', ...data });
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  });

  return wss;
}
