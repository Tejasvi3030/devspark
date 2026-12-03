import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pool from './db.js';

try {
  const name = process.env.ADMIN_NAME || 'Initial Administrator Account';
  const email = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'ChangeMe!123';
  if (password.length < 8 || password.length > 16 || !/[A-Z]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    throw new Error('ADMIN_PASSWORD must be 8–16 characters and include an uppercase letter and special character.');
  }
  const [existing] = await pool.execute('SELECT id FROM users WHERE email=?',[email]);
  if (existing.length) {
    console.log(`Administrator ${email} already exists; no changes made.`);
  } else {
    const hash = await bcrypt.hash(password,12);
    await pool.execute('INSERT INTO users (name,email,password_hash,address,role) VALUES (?,?,?,?,?)',
      [name,email,hash,'Administrator account','ADMIN']);
    console.log(`Administrator created: ${email}`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
