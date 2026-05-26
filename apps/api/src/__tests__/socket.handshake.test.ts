import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'http';
import express from 'express';
import { io as Client } from 'socket.io-client';
import { initSocket } from '../realtime/socket.js';

let server: http.Server;
let url: string;

describe('socket handshake', () => {
  beforeAll(async () => {
    const app = express();
    server = http.createServer(app);
    initSocket(server);

    await new Promise<void>((resolve) => server.listen(0, resolve));
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('no server address');
    url = `http://localhost:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('connects and receives hello', async () => {
    const client = Client(url, { transports: ['websocket'] });

    const hello = await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('timeout')), 5000);
      client.on('connect_error', (e) => { clearTimeout(t); reject(e); });
      client.on('hello', (payload) => { clearTimeout(t); resolve(payload); });
    });

    expect(hello).toMatchObject({ ok: true });
    client.close();
  });
});
