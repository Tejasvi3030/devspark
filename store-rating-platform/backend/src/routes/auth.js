import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../db.js';
import { authenticate } from '../middleware/auth.js';
import { validAddress, validEmail, validName, validPassword } from '../utils/validation.js';

const router = Router();

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, address, password } = req.body;
    if (!validName(name)) return res.status(400).json({ message: 'Name must be 20–60 characters.' });
    if (!validEmail(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
    if (!validAddress(address)) return res.status(400).json({ message: 'Address is required and must be at most 400 characters.' });
    if (!validPassword(password)) return res.status(400).json({ message: 'Password must be 8–16 characters and include an uppercase letter and a special character.' });

    const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [email.trim().toLowerCase()]);
    if (existing.length) return res.status(409).json({ message: 'Email is already registered.' });
    const hash = await bcrypt.hash(password, 12);
    const [result] = await pool.execute(
      'INSERT INTO users (name,email,password_hash,address,role) VALUES (?,?,?,?,?)',
      [name.trim(), email.trim().toLowerCase(), hash, address.trim(), 'USER']
    );
    res.status(201).json({ message: 'Registration successful.', userId: result.insertId });
  } catch (error) { next(error); }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!validEmail(email) || !password) return res.status(400).json({ message: 'Email and password are required.' });
    const [rows] = await pool.execute(
      'SELECT id,name,email,password_hash,address,role FROM users WHERE email = ?',
      [email.trim().toLowerCase()]
    );
    if (!rows.length || !(await bcrypt.compare(password, rows[0].password_hash))) {
      return res.status(401).json({ message: 'Incorrect email or password.' });
    }
    const user = rows[0];
    const token = jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: '12h' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, address: user.address, role: user.role } });
  } catch (error) { next(error); }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT id,name,email,address,role FROM users WHERE id = ?', [req.user.id]);
    if (!rows.length) return res.status(404).json({ message: 'User not found.' });
    res.json({ user: rows[0] });
  } catch (error) { next(error); }
});

export default router;
