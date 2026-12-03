import { Router } from 'express';
import pool from '../db.js';
import { authenticate, allowRoles } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const like = `%${search}%`;
    const [stores] = await pool.execute(
      `SELECT s.id,s.name,s.email,s.address,
        ROUND(AVG(r.rating),2) AS overallRating,
        MAX(CASE WHEN r.user_id = ? THEN r.rating END) AS userRating
       FROM stores s
       LEFT JOIN ratings r ON r.store_id=s.id
       WHERE s.name LIKE ? OR s.address LIKE ?
       GROUP BY s.id,s.name,s.email,s.address
       ORDER BY s.name ASC`,
      [req.user.id, like, like]
    );
    res.json({ stores });
  } catch (error) { next(error); }
});

router.post('/', authenticate, allowRoles('ADMIN'), async (req, res, next) => {
  try {
    const { name, email, address, ownerId } = req.body;
    if (!name?.trim() || name.trim().length > 120) return res.status(400).json({ message: 'Store name is required (max 120 characters).' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '')) return res.status(400).json({ message: 'Enter a valid store email.' });
    if (!address?.trim() || address.trim().length > 400) return res.status(400).json({ message: 'Address is required (max 400 characters).' });
    if (ownerId) {
      const [owners] = await pool.execute('SELECT id FROM users WHERE id=? AND role=?', [ownerId, 'OWNER']);
      if (!owners.length) return res.status(400).json({ message: 'Owner ID must belong to a store owner.' });
    }
    const [result] = await pool.execute(
      'INSERT INTO stores (name,email,address,owner_id) VALUES (?,?,?,?)',
      [name.trim(), email.trim().toLowerCase(), address.trim(), ownerId || null]
    );
    res.status(201).json({ message: 'Store created.', storeId: result.insertId });
  } catch (error) { next(error); }
});

export default router;
