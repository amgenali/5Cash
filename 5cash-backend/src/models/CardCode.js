
import mongoose from 'mongoose';

const cardCodeSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  code: { type: String, required: true },
  used: { type: Boolean, default: false },
  assignedToOrder: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' }
}, { timestamps: true });

cardCodeSchema.index({ product: 1, used: 1 });

export default mongoose.model('CardCode', cardCodeSchema);
