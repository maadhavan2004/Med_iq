import { Router, Response } from 'express';
import prisma from '../utils/prisma.js';
import bcrypt from 'bcryptjs';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { auditLog } from '../services/audit.js';

const router = Router();
router.use(authMiddleware, requireRole('Admin'));

router.get('/roles', async (req: any, res: Response) => {
  const roles = await prisma.role.findMany();
  res.json({ data: roles });
});

router.get('/users', async (req: any, res: Response) => {
  const users = await prisma.user.findMany({ where: { organizationId: req.user.organizationId }, include: { role: true }, orderBy: { createdAt: 'desc' } });
  res.json({ data: users });
});

router.get('/users/pending', async (req: any, res: Response) => {
  const users = await prisma.user.findMany({ where: { organizationId: req.user.organizationId, status: 'pending' }, include: { role: true }, orderBy: { createdAt: 'asc' } });
  res.json({ data: users });
});

router.post('/users', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const { email, password, firstName, lastName, roleId } = req.body;
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({ data: { organizationId: orgId, email, passwordHash, firstName, lastName, roleId, status: 'active' } });
  await auditLog(orgId, req.user.id, 'user.create', 'user', user.id, req.ip, req.get('user-agent'), 'success');
  res.status(201).json({ data: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, roleId: user.roleId } });
});

router.patch('/users/:id/approve', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const user = await prisma.user.update({ where: { id: req.params.id }, data: { status: 'active' } });
  await auditLog(orgId, req.user.id, 'user.approve', 'user', user.id, req.ip, req.get('user-agent'), 'success', null, { status: 'active' });
  res.json({ data: user });
});

router.patch('/users/:id/reject', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const { reason } = req.body;
  const user = await prisma.user.update({ where: { id: req.params.id }, data: { status: 'rejected', active: false } });
  await auditLog(orgId, req.user.id, 'user.reject', 'user', user.id, req.ip, req.get('user-agent'), 'success', null, { status: 'rejected', reason });
  res.json({ data: user });
});

router.get('/audit-logs', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const { action, entityType, page = '1', limit = '50' } = req.query;
  const where: any = { organizationId: orgId };
  if (action) where.action = action;
  if (entityType) where.entityType = entityType;
  const logs = await prisma.auditLog.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    skip: (Number(page) - 1) * Number(limit),
    take: Number(limit),
  });
  res.json({ data: logs });
});

router.get('/config', async (req: any, res: Response) => {
  const config = await prisma.configuration.findUnique({ where: { organizationId: req.user.organizationId } });
  res.json({ data: config });
});

router.put('/config', async (req: any, res: Response) => {
  const config = await prisma.configuration.upsert({
    where: { organizationId: req.user.organizationId },
    update: req.body,
    create: { organizationId: req.user.organizationId, ...req.body },
  });
  await auditLog(req.user.organizationId, req.user.id, 'config.update', 'configuration', config.id, req.ip, req.get('user-agent'), 'success');
  res.json({ data: config });
});

export default router;
