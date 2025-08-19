
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const router = Router();

function setToken(res, user) {
  const token = jwt.sign({ id: user._id, role: user.role, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.cookie('token', token, { httpOnly: true, secure: process.env.NODE_ENV==='production', sameSite: 'lax', maxAge: 7*24*60*60*1000 });
}

router.post('/register', async (req,res) => {
  try {
    const { email, phone, password } = req.body;
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email in use' });
    const u = await User.create({ email, phone, password });
    setToken(res, u);
    res.json({ id: u._id, email: u.email, role: u.role });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.post('/login', async (req,res) => {
  const { email, password } = req.body;
  const u = await User.findOne({ email }).select('+password');
  if (!u) return res.status(400).json({ message: 'Invalid credentials' });
  const ok = await u.comparePassword(password);
  if (!ok) return res.status(400).json({ message: 'Invalid credentials' });
  setToken(res, u);
  res.json({ id: u._id, email: u.email, role: u.role });
});

router.post('/logout', (req,res) => {
  res.clearCookie('token');
  res.json({ ok: true });
});

router.get('/me', (req,res) => {
  const token = req.cookies.token;
  if (!token) return res.json(null);
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    res.json(decoded);
  } catch {
    res.json(null);
  }
});

// Seed admin via token (one-time setup)
router.post('/seed-admin', async (req,res) => {
  try {
    const { token, email, password } = req.body;
    if (!process.env.ADMIN_SETUP_TOKEN || token !== process.env.ADMIN_SETUP_TOKEN) {
      return res.status(403).json({ message: 'Invalid setup token' });
    }
    let u = await User.findOne({ email });
    if (!u) u = await User.create({ email, password, role:'admin' });
    else { u.role='admin'; if (password) u.password=password; await u.save(); }
    res.json({ ok:true, email: u.email, role:u.role });
  } catch(e){
    res.status(400).json({ message: e.message });
  }
});

export default router;
