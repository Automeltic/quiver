import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createServer } from 'http';
import { config } from './config';
import { pool } from './models/db';
import { initSearchIndex } from './models/search';
import { setupWebSocket } from './services/websocket';
import authRoutes from './routes/auth';
import snippetRoutes from './routes/snippets';
import searchRoutes from './routes/search';
import tagRoutes from './routes/tags';
import embedRoutes from './routes/embed';

const app = express();
const httpServer = createServer(app);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: config.client.origin,
  credentials: true,
}));
app.use(express.json({ limit: '5mb' }));
app.use(morgan('dev'));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
});

app.use('/v1/auth', authRoutes);
app.use('/v1/snippets', snippetRoutes);
app.use('/v1/search', searchRoutes);
app.use('/v1/tags', tagRoutes);
app.use('/embed', embedRoutes);

app.use((_req, res) => {
  res.status(404).json({ success: false, error: 'Not found' });
});

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

const io = setupWebSocket(httpServer);

async function start() {
  try {
    await pool.query('SELECT 1');
    console.log('Database connected');

    try {
      await initSearchIndex();
      console.log('Search index initialized');
    } catch (err) {
      console.warn('Search index initialization skipped (Meilisearch may not be available):', (err as Error).message);
    }

    httpServer.listen(config.port, config.host, () => {
      console.log(`Quiver API running on http://${config.host}:${config.port}`);
      console.log(`WebSocket server ready`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();

export { app, httpServer, io };
