
import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  title: String,
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true }
});

const codeSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  value: String
}, { _id: false });

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [itemSchema],
  amount: { type: Number, required: true },
  currency: { type: String, default: 'USD' },
  status: { type: String, enum: ['pending','paid','failed','delivered','refunded'], default: 'pending' },
  paymentProvider: { type: String, enum: ['stripe','paypal','manual'], default: 'stripe' },
  providerSessionId: String,
  deliveredCodes: [codeSchema],
  invoiceNumber: { type: String, unique: true }
}, { timestamps: true });

export default mongoose.model('Order', orderSchema);
