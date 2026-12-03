import { Router } from 'express';
import bcrypt from 'bcryptjs';
import pool from '../db.js';
import { authenticate, allowRoles } from '../middleware/auth.js';
import { validAddress, validEmail, validName, validPassword } from '../utils/validation.js';

const router = Router();
router.use(authenticate, allowRoles('ADMIN'));

router.get('/dashboard', async (req, res, next) => {
  try {
    const [[users]] = await pool.query('SELECT COUNT(*) AS totalUsers FROM users');
    const [[stores]] = await pool.query('SELECT COUNT(*) AS totalStores FROM stores');
    const [[ratings]] = await pool.query('SELECT COUNT(*) AS totalRatings FROM ratings');
    res.json({ totalUsers: users.totalUsers, totalStores: stores.totalStores, totalRatings: ratings.totalRatings });
  } catch (error) { next(error); }
});

router.get('/users', async (req, res, next) => {
  try {
    const { name = '', email = '', address = '', role = '' } = req.query;
    const [users] = await pool.execute(
      `SELECT u.id,u.name,u.email,u.address,u.role,
        CASE WHEN u.role='OWNER' THEN ROUND(AVG(r.rating),2) ELSE NULL END AS storeRating
       FROM users u
       LEFT JOIN stores s ON s.owner_id=u.id
       LEFT JOIN ratings r ON r.store_id=s.id
       WHERE u.name LIKE ? AND u.email LIKE ? AND u.address LIKE ? AND (?='' OR u.role=?)
       GROUP BY u.id,u.name,u.email,u.address,u.role
       ORDER BY u.name ASC`,
      [`%${name}%`,`%${email}%`,`%${address}%`,role,role]
    );
    res.json({ users });
  } catch (error) { next(error); }
});

router.post('/users', async (req, res, next) => {
  try {
    const { name,email,address,password,role='USER' } = req.body;
    if (!validName(name)) return res.status(400).json({ message: 'Name must be 20–60 characters.' });
    if (!validEmail(email)) return res.status(400).json({ message: 'Enter a valid email.' });
    if (!validAddress(address)) return res.status(400).json({ message: 'Address is required and must be at most 400 characters.' });
    if (!validPassword(password)) return res.status(400).json({ message: 'Password must be 8–16 characters and include an uppercase letter and a special character.' });
    if (!['ADMIN','USER','OWNER'].includes(role)) return res.status(400).json({ message: 'Invalid role.' });
    const [existing] = await pool.execute('SELECT id FROM users WHERE email=?',[email.trim().toLowerCase()]);
    if (existing.length) return res.status(409).json({ message: 'Email is already registered.' });
    const hash = await bcrypt.hash(password,12);
    const [result] = await pool.execute('INSERT INTO users (name,email,password_hash,address,role) VALUES (?,?,?,?,?)',
      [name.trim(),email.trim().toLowerCase(),hash,address.trim(),role]);
    res.status(201).json({ message: 'User created.', userId: result.insertId });
  } catch (error) { next(error); }
});

router.get('/stores', async (req, res, next) => {
  try {
    const { name='', email='', address='' } = req.query;
    const [stores] = await pool.execute(
      `SELECT s.id,s.name,s.email,s.address,ROUND(AVG(r.rating),2) AS rating
       FROM stores s LEFT JOIN ratings r ON r.store_id=s.id
       WHERE s.name LIKE ? AND s.email LIKE ? AND s.address LIKE ?
       GROUP BY s.id,s.name,s.email,s.address ORDER BY s.name ASC`,
      [`%${name}%`,`%${email}%`,`%${address}%`]
    );
    res.json({ stores });
  } catch (error) { next(error); }
});

router.get('/users/:id', async (req, res, next) => {
  try {
    const [users] = await pool.execute(
      `SELECT u.id,u.name,u.email,u.address,u.role,
       CASE WHEN u.role='OWNER' THEN ROUND(AVG(r.rating),2) ELSE NULL END AS storeRating
       FROM users u LEFT JOIN stores s ON s.owner_id=u.id LEFT JOIN ratings r ON r.store_id=s.id
       WHERE u.id=? GROUP BY u.id,u.name,u.email,u.address,u.role`,
      [req.params.id]
    );
    if (!users.length) return res.status(404).json({ message: 'User not found.' });
    res.json({ user: users[0] });
  } catch (error) { next(error); }
});

export default router;
