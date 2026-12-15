import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';

const PORT = process.env.PORT || 5000;

try {
  if (Buffer.byteLength(process.env.JWT_SECRET || '', 'utf8') < 32) {
    throw new Error('JWT_SECRET doit contenir au moins 32 octets dans le fichier .env');
  }
  await connectDB(process.env.MONGODB_URI);
  app.listen(PORT, () => console.log(`API démarrée sur http://localhost:${PORT}`));
} catch (error) {
  console.error('Échec du démarrage :', error.message);
  process.exit(1);
}
