import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../utils/prisma.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { logger } from '../utils/logger.js';
import { auditLog } from '../services/audit.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.post('/register', async (req: any, res: Response) => {
  const { email, password, firstName, lastName, roleId, organizationName } = req.body;
  if (!email || !password || !firstName || !lastName) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Missing required fields' } });
  }

  const existing = await prisma.user.findFirst({ where: { email } });
  if (existing) return res.status(409).json({ error: { code: 'EMAIL_EXISTS', message: 'Email already registered' } });

  let organizationId: string
  if (organizationName) {
    const org = await prisma.organization.create({ data: { name: organizationName, slug: organizationName.toLowerCase().replace(/\s+/g, '-') } })
    organizationId = org.id
  } else {
    const org = await prisma.organization.findFirst()
    if (!org) return res.status(500).json({ error: { code: 'NO_ORGANIZATION', message: 'No organization found' } })
    organizationId = org.id
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      firstName,
      lastName,
      roleId: roleId || 'role-sales',
      organizationId,
      status: 'pending',
    },
  });

  await auditLog(organizationId, user.id, 'auth.register', 'user', user.id, req.ip, req.get('user-agent'), 'pending');
  logger.info('User registered', { userId: user.id, email, organizationId });

  res.status(201).json({ message: 'Registration submitted for approval', userId: user.id });
});

router.post('/login', async (req: any, res: Response) => {
  const { email, password } = req.body;
  const user = await prisma.user.findFirst({ where: { email, active: true, status: 'active' }, include: { role: true } });
  if (!user) return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password, or account not approved' } });
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password, or account not approved' } });
  const accessToken = signAccessToken({ sub: user.id, email: user.email, roleId: user.roleId, organizationId: user.organizationId });
  const refreshToken = signRefreshToken({ sub: user.id, email: user.email, roleId: user.roleId, organizationId: user.organizationId });
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await auditLog(user.organizationId, user.id, 'auth.login', 'user', user.id, req.ip, req.get('user-agent'), 'success');
  logger.info('User logged in', { userId: user.id, email: user.email });
  res.json({ accessToken, refreshToken, user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role.name, organizationId: user.organizationId } });
});

router.post('/refresh', async (req: any, res: Response) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Refresh token required' } });
  try {
    const payload = verifyRefreshToken(refreshToken);
    const user = await prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, active: true, status: true } });
    if (!user || !user.active || user.status !== 'active') return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'User inactive or not approved' } });
    const accessToken = signAccessToken({ sub: user.id, email: payload.email, roleId: payload.roleId, organizationId: payload.organizationId });
    res.json({ accessToken });
  } catch {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid refresh token' } });
  }
});

router.get('/me', authMiddleware, async (req: any, res: Response) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id }, include: { role: true } });
  if (!user) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
  res.json({ user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role.name, organizationId: user.organizationId } });
});

router.post('/logout', (_req: any, res: Response) => {
  res.json({ message: 'Logged out successfully' });
});

export default router;
