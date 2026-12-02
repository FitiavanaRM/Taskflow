import { Router } from 'express';
import mongoose from 'mongoose';

const router = Router();

// 1 = connecté
// 0 = déconnecté
// 2 = connexion en cours
router.get('/', (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.status(dbConnected ? 200 : 503).json({
    success: dbConnected,
    api: 'ok',
    database: dbConnected ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

export default router;