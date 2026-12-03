import { Router } from 'express';
import pool from '../db.js';
import { authenticate, allowRoles } from '../middleware/auth.js';

const router = Router();
router.use(authenticate, allowRoles('OWNER'));

router.get('/dashboard', async (req, res, next) => {
  try {
    const [stores] = await pool.execute('SELECT id,name,address FROM stores WHERE owner_id=? ORDER BY name', [req.user.id]);
    const [ratings] = await pool.execute(
      `SELECT r.id,r.rating,r.updated_at AS updatedAt,u.name AS userName,u.email AS userEmail,s.name AS storeName
       FROM ratings r JOIN users u ON u.id=r.user_id JOIN stores s ON s.id=r.store_id
       WHERE s.owner_id=? ORDER BY r.updated_at DESC`,
      [req.user.id]
    );
    const [averages] = await pool.execute(
      `SELECT s.id AS storeId,s.name,ROUND(AVG(r.rating),2) AS averageRating,COUNT(r.id) AS ratingCount
       FROM stores s LEFT JOIN ratings r ON r.store_id=s.id WHERE s.owner_id=?
       GROUP BY s.id,s.name ORDER BY s.name`,
      [req.user.id]
    );
    res.json({ stores, ratings, averages });
  } catch (error) { next(error); }
});

export default router;
