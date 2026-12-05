import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { signAccess, signRefresh, verifyRefresh } from '../utils/jwt.js';
import { auth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { ApiError } from '../utils/ApiError.js';

const router = Router();

function issue(user) {
  const p = { sub: user._id.toString(), email: user.email };
  return { access: signAccess(p), refresh: signRefresh(p) };
}

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const { name, email, password, phone, city, preference } = req.body;
    if (!name || !email || !password) throw ApiError.badRequest('Missing required fields');
    if (password.length < 6) throw ApiError.badRequest('Password must be at least 6 characters');

    if (await User.findOne({ email })) throw ApiError.badRequest('Email already registered');

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashed, phone, city, preference });
    const tokens = issue(user);
    user.refreshTokens = [tokens.refresh];
    await user.save();

    res.status(201).json({ user, ...tokens });
  } catch (e) { next(e); }
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) throw ApiError.badRequest('Missing email or password');

    const user = await User.findOne({ email });
    if (!user) throw ApiError.unauthorized('Invalid credentials');

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) throw ApiError.unauthorized('Invalid credentials');

    const tokens = issue(user);
    user.refreshTokens = [...(user.refreshTokens || []).slice(-4), tokens.refresh];
    await user.save();

    res.json({ user, ...tokens });
  } catch (e) { next(e); }
});

router.post('/refresh', async (req, res, next) => {
  try {
    const { refresh } = req.body;
    if (!refresh) throw ApiError.badRequest('Missing refresh token');

    const p = verifyRefresh(refresh);
    const user = await User.findById(p.sub);
    if (!user || !user.refreshTokens.includes(refresh)) throw ApiError.unauthorized('Refresh revoked');

    const tokens = issue(user);
    user.refreshTokens = user.refreshTokens.filter(t => t !== refresh).concat(tokens.refresh);
    await user.save();

    res.json(tokens);
  } catch (e) { next(e); }
});

router.post('/logout', auth, async (req, res, next) => {
  try {
    const { refresh } = req.body;
    const user = await User.findById(req.user.id);
    if (user) {
      user.refreshTokens = user.refreshTokens.filter(t => t !== refresh);
      await user.save();
    }
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.get('/me', auth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) throw ApiError.notFound();
    res.json({ user });
  } catch (e) { next(e); }
});

export default router;
