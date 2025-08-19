
import { Router } from 'express';
import Product from '../models/Product.js';

const router = Router();

router.get('/', async (req,res) => {
  const products = await Product.find({ active: true }).sort({ createdAt: -1 });
  res.json(products);
});

router.get('/:slug', async (req,res) => {
  const p = await Product.findOne({ slug: req.params.slug, active: true });
  if (!p) return res.status(404).json({ message: 'Not found' });
  res.json(p);
});

export default router;
