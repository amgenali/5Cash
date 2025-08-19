
import { Router } from 'express';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { requireAuth } from '../middleware/auth.js';
import { createCheckoutSession } from '../payments/stripe.js';
import makeInvoiceNumber from '../utils/makeInvoiceNumber.js';

const router = Router();

router.get('/mine', requireAuth, async (req,res) => {
  const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
  res.json(orders);
});

router.post('/checkout', requireAuth, async (req,res) => {
  const { items } = req.body; // [{productId, quantity}]
  const dbItems = await Promise.all(items.map(async it => {
    const p = await Product.findById(it.productId);
    if (!p || !p.active) throw new Error('Invalid product');
    if (p.stock < it.quantity) throw new Error('Out of stock');
    return { product: p, quantity: it.quantity };
  }));
  const amount = dbItems.reduce((s, it) => s + it.product.price * it.quantity, 0);
  const order = await Order.create({
    user: req.user.id,
    items: dbItems.map(it => ({ product: it.product._id, title: it.product.title, quantity: it.quantity, unitPrice: it.product.price })),
    amount,
    currency: 'USD',
    status: 'pending',
    invoiceNumber: makeInvoiceNumber()
  });

  const successUrl = (process.env.FRONTEND_URL || '') + '/account?status=success';
  const cancelUrl = (process.env.FRONTEND_URL || '') + '/cart?status=cancel';
  const lineItems = dbItems.map(it => ({
    price_data: {
      currency: 'USD',
      product_data: { name: it.product.title },
      unit_amount: Math.round(it.product.price * 100)
    },
    quantity: it.quantity
  }));

  const session = await createCheckoutSession({
    lineItems,
    successUrl,
    cancelUrl,
    metadata: { orderId: String(order._id) }
  });

  order.paymentProvider = 'stripe';
  order.providerSessionId = session.id;
  await order.save();

  res.json({ checkoutUrl: session.url });
});

export default router;
