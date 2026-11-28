import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import { apiRouter } from './routes/api.js';
import { initSocketServer } from './socket/index.js';

const PORT = Number(process.env.PORT || 4000);
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/socketio_chat';
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:3000';

const app = express();
app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));
app.use(express.json());

const httpServer = http.createServer(app);
const io = initSocketServer(httpServer, { clientOrigin: CLIENT_ORIGIN });

app.set('io', io);
app.use('/api', apiRouter);

async function bootstrap() {
  try {
    await connectDB(MONGODB_URI);
  } catch (err) {
    console.error('[Startup] Could not connect to MongoDB:', err.message);
    console.error('[Startup] Make sure local MongoDB (Compass / mongod) is running on', MONGODB_URI);
  }

  httpServer.listen(PORT, () => {
    console.log(`[Server] Express + Socket.IO listening on http://localhost:${PORT}`);
  });
}

bootstrap();
