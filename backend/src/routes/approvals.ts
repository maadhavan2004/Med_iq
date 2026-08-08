import { Router, Response } from 'express';
import prisma from '../utils/prisma.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { auditLog } from '../services/audit.js';

const router = Router();
router.use(authMiddleware, requireRole('Admin', 'Pricing Manager', 'Finance Controller', 'Executive'));

router.get('/', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const { status, entityType, page = '1', limit = '20' } = req.query;
  const where: any = { organizationId: orgId };
  if (status) where.status = status;
  if (entityType) where.entityType = entityType;
  const approvals = await prisma.approval.findMany({
    where,
    include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
    orderBy: { createdAt: 'desc' },
    skip: (Number(page) - 1) * Number(limit),
    take: Number(limit),
  });
  res.json({ data: approvals });
});

router.post('/:id/approve', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const approval = await prisma.approval.update({ where: { id: req.params.id }, data: { status: 'approved', action: 'approve' } });
  await auditLog(orgId, req.user.id, 'approval.approve', 'approval', approval.entityId, req.ip, req.get('user-agent'), 'success', null, null, { approvalId: approval.id });
  res.json({ data: approval });
});

router.post('/:id/reject', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const { reason } = req.body;
  const approval = await prisma.approval.update({ where: { id: req.params.id }, data: { status: 'rejected', action: 'reject', reason } });
  await auditLog(orgId, req.user.id, 'approval.reject', 'approval', approval.entityId, req.ip, req.get('user-agent'), 'success', null, null, { approvalId: approval.id, reason });
  res.json({ data: approval });
});

router.post('/:id/override', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const { reason, prevValue, newValue } = req.body;
  const override = await prisma.override.create({
    data: { organizationId: orgId, userId: req.user.id, entityType: 'approval', entityId: req.params.id, reason, prevValue, newValue },
  });
  const approval = await prisma.approval.update({ where: { id: req.params.id }, data: { status: 'overridden', action: 'override' } });
  await auditLog(orgId, req.user.id, 'approval.override', 'approval', approval.entityId, req.ip, req.get('user-agent'), 'success', prevValue, newValue, { approvalId: approval.id, overrideId: override.id });
  res.json({ data: approval });
});

export default router;
