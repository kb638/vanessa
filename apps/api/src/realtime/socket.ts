import type { Server as HttpServer } from 'http';
import { Server } from 'socket.io';

let io: Server | undefined;

export function initSocket(server: HttpServer) {
  io = new Server(server, {
    cors: { origin: process.env.WEB_ORIGIN ?? true },
    transports: ['websocket'],
  });

  io.on('connection', (socket) => {
    setImmediate(() => socket.emit('hello', { ok: true, ts: Date.now() }));
  });

  return io;
}

export function getIO(): Server {
  if (!io) throw new Error('Socket not initialized');
  return io;
}
