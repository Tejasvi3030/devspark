import { Router } from 'express';
import pool from '../db.js';
import { authenticate, allowRoles } from '../middleware/auth.js';

const router = Router();

router.post('/', authenticate, allowRoles('USER'), async (req, res, next) => {
  try {
    const storeId = Number(req.body.storeId);
    const rating = Number(req.body.rating);
    if (!Number.isInteger(storeId) || storeId < 1) return res.status(400).json({ message: 'Select a valid store.' });
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ message: 'Rating must be a whole number from 1 to 5.' });
    const [stores] = await pool.execute('SELECT id FROM stores WHERE id=?', [storeId]);
    if (!stores.length) return res.status(404).json({ message: 'Store not found.' });
    await pool.execute(
      `INSERT INTO ratings (store_id,user_id,rating) VALUES (?,?,?)
       ON DUPLICATE KEY UPDATE rating=VALUES(rating), updated_at=CURRENT_TIMESTAMP`,
      [storeId, req.user.id, rating]
    );
    res.json({ message: 'Rating saved.' });
  } catch (error) { next(error); }
});

export default router;
