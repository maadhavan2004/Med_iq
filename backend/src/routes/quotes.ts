import { Router, Response } from 'express';
import prisma from '../utils/prisma.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { auditLog } from '../services/audit.js';

const router = Router();
router.use(authMiddleware, requireRole('Admin', 'Sales User', 'Pricing Manager', 'Finance Controller', 'Executive'));

router.get('/', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const { customerId, status, page = '1', limit = '20' } = req.query;
  const where: any = { organizationId: orgId };
  if (customerId) where.customerId = customerId;
  if (status) where.status = status;
  const quotes = await prisma.quote.findMany({
    where,
    include: { customer: true, lines: { include: { product: true } } },
    orderBy: { createdAt: 'desc' },
    skip: (Number(page) - 1) * Number(limit),
    take: Number(limit),
  });
  res.json({ data: quotes });
});

router.post('/', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const { customerId, discount, tax, validUntil, lines } = req.body;
  const totalAmount = lines.reduce((s: number, l: any) => s + l.lineTotal, 0);
  const quote = await prisma.quote.create({
    data: {
      organizationId: orgId,
      quoteNumber: `QT-${Date.now()}`,
      customerId,
      totalAmount,
      discount: discount || 0,
      tax: tax || 0,
      validUntil: validUntil ? new Date(validUntil) : undefined,
      lines: { create: lines },
    },
    include: { lines: true },
  });
  await auditLog(orgId, req.user.id, 'quote.create', 'quote', quote.id, req.ip, req.get('user-agent'), 'success');
  res.status(201).json({ data: quote });
});

router.get('/:id', async (req: any, res: Response) => {
  const quote = await prisma.quote.findUnique({ where: { id: req.params.id }, include: { customer: true, lines: { include: { product: true } } } });
  if (!quote || quote.organizationId !== req.user.organizationId) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Quote not found' } });
  res.json({ data: quote });
});

router.post('/:id/score', async (req: any, res: Response) => {
  const { runDealScoring } = await import('../services/ai.js');
  const result = await runDealScoring(req.user.organizationId, req.params.id);
  await auditLog(req.user.organizationId, req.user.id, 'quote.score', 'quote', req.params.id, req.ip, req.get('user-agent'), 'success');
  res.json({ data: result });
});

export default router;
