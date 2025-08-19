
import express from 'express';
import { Router } from 'express';
import { verifyWebhook } from '../payments/stripe.js';
import Order from '../models/Order.js';
import CardCode from '../models/CardCode.js';
import Product from '../models/Product.js';

const router = Router();

router.post('/stripe', express.raw({ type: 'application/json' }), async (req,res) => {
  try {
    const sig = req.headers['stripe-signature'];
    const event = await verifyWebhook(sig, req.body);
    if (event.type === 'checkout.session.completed') {
      const orderId = event.data.object.metadata?.orderId;
      const order = await Order.findById(orderId).populate('items.product');
      if (order && order.status === 'pending') {
        order.status = 'paid';
        // fulfill: assign codes
        const delivered = [];
        for (const it of order.items) {
          const needed = it.quantity;
          const available = await CardCode.find({ product: it.product._id, used: false }).limit(needed);
          if (available.length < needed) continue;
          for (const cc of available) {
            cc.used = true;
            cc.assignedToOrder = order._id;
            await cc.save();
            delivered.push({ product: it.product._id, value: cc.code });
          }
        }
        if (delivered.length > 0) {
          order.deliveredCodes.push(...delivered);
          order.status = 'delivered';
        }
        await order.save();
        // update stock counts
        for (const it of order.items) {
          const count = await CardCode.countDocuments({ product: it.product._id, used: false });
          await Product.findByIdAndUpdate(it.product._id, { stock: count });
        }
      }
    }
    res.json({ received: true });
  } catch (e) {
    console.error('Webhook error', e.message);
    res.status(400).send(`Webhook Error: ${e.message}`);
  }
});

export default router;
