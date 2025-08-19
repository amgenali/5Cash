
import jwt from 'jsonwebtoken';

export const requireAuth = (req,res,next)=>{
  const token = req.cookies.token;
  if (!token) return res.status(401).json({ message:'Not authenticated' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ message:'Invalid token' });
  }
};

export const requireAdmin = (req,res,next)=>{
  if (!req.user || req.user.role!=='admin') return res.status(403).json({ message:'Admins only' });
  next();
};
