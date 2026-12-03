import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import storeRoutes from './routes/stores.js';
import ratingRoutes from './routes/ratings.js';
import adminRoutes from './routes/admin.js';
import ownerRoutes from './routes/owner.js';

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req,res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/stores', storeRoutes);
app.use('/api/ratings', ratingRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/owner', ownerRoutes);

app.use((req,res) => res.status(404).json({ message: 'Endpoint not found.' }));
app.use((error,_req,res,_next) => {
  console.error(error);
  if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'A record with that unique value already exists.' });
  res.status(500).json({ message: 'Internal server error.' });
});

const port = Number(process.env.PORT || 5000);
app.listen(port, () => console.log(`API listening on http://localhost:${port}`));
