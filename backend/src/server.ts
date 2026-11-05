import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import authRoutes from './routes/authRoutes.js';
import restaurantRoutes from './routes/restaurantRoutes.js';
import randomRoutes from './routes/randomRoutes.js';
import favoriteRoutes from './routes/favoriteRoutes.js';
import historyRoutes from './routes/historyRoutes.js';
import placesRoutes from './routes/placesRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { db } from './database/db.js';
import { googlePlacesService } from './services/googlePlacesService.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDist = path.resolve(__dirname, '../../frontend/dist');

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';

// Security & Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'คำขอมากเกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง' },
});

app.use(limiter);
app.use(
  cors({
    origin: '*',
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend dist static assets if available
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
}

// Health check endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  const placesStatus = googlePlacesService.getStatus();
  res.json({
    success: true,
    status: 'ok',
    app: 'KIN RAI DEE BANGSAEN API',
    tagline: 'ไม่รู้จะกินอะไร ให้เราสุ่มให้!',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    database: {
      engine: db.isUsingMySQL ? 'MySQL 8.0+' : 'Embedded Relational Engine (Fallback)',
      connected: true,
    },
    googlePlaces: placesStatus,
  });
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/restaurants', restaurantRoutes);
app.use('/api/random', randomRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/places', placesRoutes);
app.use('/api/admin', adminRoutes);

// Single Page Application (SPA) fallback to index.html
app.get('*', (req: Request, res: Response, next: NextFunction) => {
  if (req.url.startsWith('/api')) {
    return res.status(404).json({
      success: false,
      message: `API endpoint ไม่ถูกต้อง: ${req.method} ${req.url}`,
    });
  }

  const indexPath = path.join(frontendDist, 'index.html');
  if (fs.existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }
  next();
});

// Error handling middleware
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[Internal Server Error]', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์',
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`
  ======================================================
  KIN RAI DEE BANGSAEN - BACKEND SERVER RUNNING
  ======================================================
  URL: http://localhost:${PORT}
  Location: Bangsaen, Chonburi, Thailand
  Database Mode: ${db.isUsingMySQL ? 'MySQL Database' : 'Embedded High-Performance Engine'}
  Places Mode: ${googlePlacesService.getStatus().mode.toUpperCase()}
  ======================================================
  `);
});
