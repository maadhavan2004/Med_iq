import { Router, Response } from 'express';
import prisma from '../utils/prisma.js';
import { authMiddleware } from '../middleware/auth.js';
import { auditLog } from '../services/audit.js';

const router = Router();
router.use(authMiddleware);

router.get('/revenue', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const { startDate, endDate } = req.query;
  const where: any = { organizationId: orgId };
  if (startDate && !isNaN(Date.parse(startDate as string))) {
    where.createdAt = { ...(where.createdAt || {}), gte: new Date(startDate as string) };
  }
  if (endDate && !isNaN(Date.parse(endDate as string))) {
    where.createdAt = { ...(where.createdAt || {}), lte: new Date(endDate as string) };
  }
  const invoices = await prisma.invoice.findMany({
    where,
    include: { customer: true },
  });
  const revenue = invoices.reduce((s: number, i: any) => s + Number(i.totalAmount), 0);
  res.json({ data: { totalRevenue: revenue, count: invoices.length, invoices } });
});

router.get('/margin', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const quotes = await prisma.quote.findMany({ where: { organizationId: orgId, status: 'accepted' } });
  const avgMargin = quotes.length ? quotes.reduce((s: number, q: any) => s + (q.marginPct || 0), 0) / quotes.length : 0;
  res.json({ data: { avgMargin, count: quotes.length } });
});

router.get('/export/csv', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const quotes = await prisma.quote.findMany({ where: { organizationId: orgId }, include: { customer: true } });
  let csv = 'Quote Number,Customer,Amount,Status\n';
  quotes.forEach((q: any) => { csv += `${q.quoteNumber},${q.customer?.name || ''},${q.totalAmount},${q.status}\n`; });
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=quotes.csv');
  res.send(csv);
  await auditLog(orgId, req.user.id, 'report.export', 'quote', null, req.ip, req.get('user-agent'), 'success', null, null, { format: 'csv' });
});

export default router;
