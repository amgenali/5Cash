
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Product from './models/Product.js';

dotenv.config();
await mongoose.connect(process.env.MONGODB_URI);

const products = [
  { title: 'شدات PUBG 60 UC', slug: 'pubg-60uc', price: 1.99, currency: 'USD', description: 'كود فوري بعد الدفع', image: '' },
  { title: 'iTunes $10 (US)', slug: 'itunes-10-us', price: 9.99, currency: 'USD', description: 'رصيد متجر آبل أمريكا', image: '' },
  { title: 'Google Play $25', slug: 'googleplay-25', price: 24.99, currency: 'USD', description: 'شحن متجر Google Play', image: '' }
];

await Product.deleteMany({ slug: { $in: products.map(p => p.slug) } });
await Product.insertMany(products);
console.log('Seeded products:', products.length);
await mongoose.disconnect();
