import express from 'express';
import http from 'http';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config.js';
import admin from './routes/admin.js';
import adminDnc from './routes/admin.dnc.js';
import twilioRoute from './routes/twilio.js';
import callsRoutes from './routes/calls.js';
import { initSocket } from './realtime/socket.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.WEB_ORIGIN ?? true }));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// routes
app.use('/admin', admin);
app.use('/admin', adminDnc);
app.use('/twilio', twilioRoute);
app.use('/calls', callsRoutes);

app.get('/health', (_req, res) => res.json({ ok: true, env: env.NODE_ENV }));

// single HTTP server + socket.io
const server = http.createServer(app);
initSocket(server);

server.listen(env.PORT, () => {
  console.log(`API listening on :${env.PORT}`);
});
