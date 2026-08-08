import { Router, Response } from 'express';
import prisma from '../utils/prisma.js';
import { authMiddleware } from '../middleware/auth.js';
import { auditLog } from '../services/audit.js';
import { runPriceElasticity, runDealScoring, runMarginAnomalyDetection, runDynamicRecommendation, runForecast, searchMarketIntelligence, runAI, callGemini, callGroq, callTavily } from '../services/ai.js';

const router = Router();
router.use(authMiddleware);

router.post('/elasticity', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const { productId, segmentId, provider = 'groq' } = req.body;
  const result = await runPriceElasticity(orgId, productId, segmentId);
  await auditLog(orgId, req.user.id, 'ai.elasticity', 'product', productId, req.ip, req.get('user-agent'), 'success');
  res.json({ data: result });
});

router.post('/deal-score', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const { quoteId, provider = 'groq' } = req.body;
  const result = await runDealScoring(orgId, quoteId);
  await auditLog(orgId, req.user.id, 'ai.deal_score', 'quote', quoteId, req.ip, req.get('user-agent'), 'success');
  res.json({ data: result });
});

router.post('/anomalies', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const result = await runMarginAnomalyDetection(orgId);
  await auditLog(orgId, req.user.id, 'ai.anomalies', 'quote', null, req.ip, req.get('user-agent'), 'success');
  res.json({ data: result });
});

router.post('/recommend', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const { entityType, entityId, provider = 'gemini' } = req.body;
  const result = await runDynamicRecommendation(orgId, entityType, entityId);
  await auditLog(orgId, req.user.id, 'ai.recommend', entityType, entityId, req.ip, req.get('user-agent'), 'success');
  res.json({ data: result });
});

router.post('/forecast', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const { stream, periodStart, periodEnd, provider = 'gemini' } = req.body;
  const result = await runForecast(orgId, stream, periodStart, periodEnd);
  await auditLog(orgId, req.user.id, 'ai.forecast', 'forecast', null, req.ip, req.get('user-agent'), 'success');
  res.json({ data: result });
});

router.post('/narrative', async (req: any, res: Response) => {
  const { context, provider = 'gemini' } = req.body;
  const systemInstruction = 'You are a financial analyst assistant. Provide concise variance narratives based on the provided data. Do not reveal internal reasoning.';
  const prompt = `Provide a concise variance narrative for the following data: ${JSON.stringify(context)}`;
  const result = provider === 'groq' ? await callGroq(prompt, systemInstruction) : await callGemini(prompt, systemInstruction);
  await auditLog(req.user.organizationId, req.user.id, 'ai.narrative', 'forecast', null, req.ip, req.get('user-agent'), 'success');
  res.json({ data: { narrative: result.text, provider: result.provider, latencyMs: result.latencyMs } });
});

router.post('/market-intelligence', async (req: any, res: Response) => {
  const orgId = req.user.organizationId;
  const { query } = req.body;
  const result = await searchMarketIntelligence(query);
  await auditLog(orgId, req.user.id, 'ai.market_intelligence', 'search', null, req.ip, req.get('user-agent'), 'success');
  res.json({ data: result });
});

router.post('/chat', async (req: any, res: Response) => {
  try {
    const { message, provider = 'gemini' } = req.body;
    const systemInstruction = 'You are MedPrice IQ, an AI assistant for medical device pricing and margin intelligence. Answer concisely and professionally.';
    const result = await runAI(message, systemInstruction, provider);
    await auditLog(req.user.organizationId, req.user.id, 'ai.chat', 'chat', null, req.ip, req.get('user-agent'), 'success');
    res.json({ data: { response: result.text, provider: result.provider, latencyMs: result.latencyMs } });
  } catch (error: any) {
    res.status(500).json({ error: { code: 'AI_ERROR', message: error.message || 'AI service failed' } });
  }
});

export default router;
