
import { Router } from 'express';
import multer from 'multer';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import CardCode from '../models/CardCode.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.use(requireAuth, requireAdmin);

// products CRUD
router.post('/products', async (req,res) => {
  const p = await Product.create(req.body);
  res.json(p);
});
router.put('/products/:id', async (req,res) => {
  const p = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(p);
});
router.delete('/products/:id', async (req,res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});
router.get('/products', async (req,res) => {
  const list = await Product.find().sort({ createdAt: -1 });
  res.json(list);
});

// upload codes as .txt (one code per line)
router.post('/products/:id/codes/upload', upload.single('file'), async (req,res) => {
  const productId = req.params.id;
  const buf = req.file?.buffer?.toString('utf-8') || '';
  const lines = buf.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  const payload = [];
  for (const line of lines) {
    const code = line.includes(',') ? line.split(',').pop().trim() : line;
    payload.push({ product: productId, code });
  }
  if (payload.length === 0) return res.status(400).json({ message: 'No codes found' });
  await CardCode.insertMany(payload, { ordered: false });
  const count = await CardCode.countDocuments({ product: productId, used: false });
  await Product.findByIdAndUpdate(productId, { stock: count });
  res.json({ uploaded: payload.length, available: count });
});

// dashboard stats
router.get('/stats', async (req,res) => {
  const orders = await Order.countDocuments({ status: { $in: ['paid','delivered'] } });
  const revenueAgg = await Order.aggregate([
    { $match: { status: { $in: ['paid','delivered'] } } },
    { $group: { _id: null, total: { $sum: '$amount' } } }
  ]);
  const revenue = revenueAgg[0]?.total || 0;
  const products = await Product.countDocuments();
  const codesAvailable = await CardCode.countDocuments({ used: false });
  res.json({ orders, revenue, products, codesAvailable });
});

export default router;
