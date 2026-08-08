import { Router, Response } from 'express';
import prisma from '../utils/prisma.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { auditLog } from '../services/audit.js';

const router = Router();
router.use(authMiddleware, requireRole('Admin', 'Sales User', 'Pricing Manager', 'Finance Controller', 'Executive'));

router.get('/price-lists', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const lists = await prisma.priceList.findMany({ where: { organizationId: orgId }, include: { items: { include: { product: true } } }, orderBy: { createdAt: 'desc' } });
  res.json({ data: lists });
});

router.post('/price-lists', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const { name, currency, validFrom, validTo } = req.body;
  const list = await prisma.priceList.create({ data: { organizationId: orgId, name, currency: currency || 'USD', validFrom: validFrom ? new Date(validFrom) : undefined, validTo: validTo ? new Date(validTo) : undefined } });
  await auditLog(orgId, req.user.id, 'price_list.create', 'price_list', list.id, req.ip, req.get('user-agent'), 'success', null, { name });
  res.status(201).json({ data: list });
});

router.get('/costs', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const costs = await prisma.cost.findMany({ where: { organizationId: orgId }, include: { product: true }, orderBy: { createdAt: 'desc' } });
  res.json({ data: costs });
});

router.get('/discounts', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const discounts = await prisma.discount.findMany({ where: { organizationId: orgId } });
  res.json({ data: discounts });
});

router.get('/elasticity', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const { productId, segmentId } = req.query;
  const { runPriceElasticity } = await import('../services/ai.js');
  const result = await runPriceElasticity(orgId, productId as string, segmentId as string);
  res.json({ data: result });
});

export default router;
