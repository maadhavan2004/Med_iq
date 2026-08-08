import prisma from '../utils/prisma.js';
import { logger } from '../utils/logger.js';

type AIProvider = 'gemini' | 'groq' | 'tavily';

interface AIResponse {
  provider: AIProvider;
  text: string;
  confidence?: number;
  latencyMs?: number;
}

async function callGemini(prompt: string, systemInstruction?: string): Promise<AIResponse> {
  const start = Date.now();
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY not configured');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    systemInstruction: systemInstruction ? { parts: [{ text: systemInstruction }] } : undefined,
  };
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Gemini API error: ${res.status} - ${errorText}`);
  }
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return { provider: 'gemini', text, latencyMs: Date.now() - start };
}

async function callGroq(prompt: string, systemInstruction?: string): Promise<AIResponse> {
  const start = Date.now();
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error('GROQ_API_KEY not configured');
  const url = 'https://api.groq.com/openai/v1/chat/completions';
  const body = {
    model: 'openai/gpt-oss-20b',
    messages: [
      ...(systemInstruction ? [{ role: 'system', content: systemInstruction }] : []),
      { role: 'user', content: prompt },
    ],
    temperature: 0.3,
    max_tokens: 2048,
  };
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Groq API error: ${res.status}`);
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content || '';
  return { provider: 'groq', text, latencyMs: Date.now() - start };
}

async function callTavily(query: string, searchDepth: 'basic' | 'advanced' = 'basic'): Promise<AIResponse> {
  const start = Date.now();
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) throw new Error('TAVILY_API_KEY not configured');
  const url = 'https://api.tavily.com/search';
  const body = {
    api_key: apiKey,
    query,
    search_depth: searchDepth,
    max_results: 5,
    include_answer: true,
    include_raw_content: false,
  };
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Tavily API error: ${res.status}`);
  const data = await res.json();
  const text = data.answer || JSON.stringify(data.results?.slice(0, 3)?.map((r: any) => ({ title: r.title, snippet: r.content })));
  return { provider: 'tavily', text, latencyMs: Date.now() - start };
}

export async function runAI(prompt: string, systemInstruction?: string, provider: AIProvider = 'gemini'): Promise<AIResponse> {
  try {
    switch (provider) {
      case 'groq':
        return await callGroq(prompt, systemInstruction);
      case 'tavily':
        return await callTavily(prompt);
      case 'gemini':
      default:
        try {
          return await callGemini(prompt, systemInstruction);
        } catch (geminiError: any) {
          if (geminiError.message.includes('429')) {
            logger.warn('Gemini rate limited, falling back to Groq');
            return await callGroq(prompt, systemInstruction);
          }
          throw geminiError;
        }
    }
  } catch (error) {
    logger.error('AI provider failed', { provider, error });
    throw error;
  }
}

export async function runPriceElasticity(orgId: string, productId: string, segmentId?: string) {
  const costs = await prisma.cost.findMany({ where: { organizationId: orgId, productId }, orderBy: { createdAt: 'desc' }, take: 1 });
  const priceItems = await prisma.priceListItem.findMany({
    where: { priceList: { organizationId: orgId, status: 'active' }, productId },
    include: { priceList: true },
  });
  const discounts = await prisma.discount.findMany({ where: { organizationId: orgId, productId, status: 'active' } });
  const quotes = await prisma.quote.findMany({ where: { organizationId: orgId }, include: { lines: { where: { productId } } }, take: 100 });

  const avgPrice = priceItems.length ? priceItems.reduce((s: number, p: any) => s + Number(p.unitPrice), 0) / priceItems.length : 0;
  const totalCost = costs.length ? costs.reduce((s: number, c: any) => s + Number(c.amount), 0) : 0;
  const quoteCount = quotes.length;

  const recommendedPrice = avgPrice > 0 ? Math.max(avgPrice * 1.05, totalCost * 1.15) : totalCost * 1.2;
  const confidence = Math.min(0.95, 0.5 + (quoteCount / 100) + (priceItems.length ? 0.2 : 0));

  const prompt = `Analyze price elasticity for product ${productId}. Current avg price: ${avgPrice}, recommended: ${recommendedPrice}, cost: ${totalCost}, quote count: ${quoteCount}. Provide concise recommendation.`;
  const ai = await runAI(prompt, 'You are a pricing analyst.', 'groq');

  return {
    productId,
    segmentId,
    avgPrice: Math.round(avgPrice * 100) / 100,
    recommendedPrice: Math.round(recommendedPrice * 100) / 100,
    expectedImpact: Math.round((recommendedPrice - avgPrice) * (quoteCount || 10) * 100) / 100,
    confidence: Math.round(confidence * 100) / 100,
    drivers: [
      { factor: 'historical_price', weight: 0.4 },
      { factor: 'cost_floor', weight: 0.35 },
      { factor: 'market_discount_level', weight: 0.15 },
      { factor: 'quote_volume', weight: 0.1 },
    ],
    assumptions: ['demand_elasticity_constant', 'costs_current'],
    constraints: ['min_price_policy', 'contract_lock_ins'],
    modelVersion: `v2.0.0-${ai.provider}`,
    aiResponse: ai.text,
  };
}

export async function runDealScoring(orgId: string, quoteId: string) {
  const quote = await prisma.quote.findUnique({ where: { id: quoteId }, include: { customer: true, lines: { include: { product: true } } } });
  if (!quote) throw new Error('Quote not found');

  const costs = await prisma.cost.findMany({ where: { organizationId: orgId, productId: { in: quote.lines.map((l: any) => l.productId) } }, orderBy: { createdAt: 'desc' } });
  const costMap = new Map(costs.map((c: any) => [c.productId, Number(c.amount)]));
  const totalCost = quote.lines.reduce((s: number, l: any) => s + (costMap.get(l.productId) || 0) * l.quantity, 0);
  const margin = Number(quote.totalAmount) > 0 ? ((Number(quote.totalAmount) - totalCost) / Number(quote.totalAmount)) * 100 : 0;
  const score = Math.max(0, Math.min(100, margin * 1.5 + (quote.customer?.tier === 'strategic' ? 15 : 0) + (Number(quote.discount) > 0 ? -5 : 0)));

  const prompt = `Score this deal: margin ${margin.toFixed(2)}%, customer tier: ${quote.customer?.tier || 'standard'}, discount: ${quote.discount}%. Provide score and rationale.`;
  const ai = await runAI(prompt, 'You are a deal scoring assistant.', 'groq');

  return {
    quoteId,
    score: Math.round(score * 100) / 100,
    marginPct: Math.round(margin * 100) / 100,
    expectedImpact: Math.round(margin * Number(quote.totalAmount) * 0.1) / 100,
    confidence: 0.85,
    drivers: [
      { factor: 'contribution_margin', weight: 0.6 },
      { factor: 'customer_tier', weight: 0.25 },
      { factor: 'discount_level', weight: 0.15 },
    ],
    assumptions: ['costs_representative'],
    constraints: ['approval_thresholds'],
    modelVersion: `v2.0.0-${ai.provider}`,
    aiResponse: ai.text,
  };
}

export async function runMarginAnomalyDetection(orgId: string) {
  const quotes = await prisma.quote.findMany({ where: { organizationId: orgId, status: 'accepted' }, take: 200 });
  const anomalies: any[] = [];
  for (const q of quotes) {
    if (q.marginPct && Number(q.marginPct) < 5) anomalies.push({ quoteId: q.id, quoteNumber: q.quoteNumber, marginPct: q.marginPct, severity: 'high' });
    else if (q.marginPct && Number(q.marginPct) < 10) anomalies.push({ quoteId: q.id, quoteNumber: q.quoteNumber, marginPct: q.marginPct, severity: 'medium' });
  }
  return {
    count: anomalies.length,
    anomalies: anomalies.slice(0, 20),
    confidence: 0.9,
    drivers: [{ factor: 'margin_threshold_breach', weight: 1 }],
    assumptions: ['historical_cost_accuracy'],
    constraints: [],
    modelVersion: 'v2.0.0-groq',
  };
}

export async function runDynamicRecommendation(orgId: string, entityType: string, entityId: string) {
  if (entityType === 'quote') {
    const quote = await prisma.quote.findUnique({ where: { id: entityId } });
    if (!quote) throw new Error('Quote not found');
    const suggestedDiscount = Math.max(0, Number(quote.discount) - 2);
    const expectedRevenue = Math.round((Number(quote.totalAmount) * (1 - suggestedDiscount / 100)) * 100) / 100;
    const prompt = `Recommend pricing for quote ${quote.quoteNumber}. Current discount: ${quote.discount}%, total: ${quote.totalAmount}. Suggest optimal discount and expected revenue impact.`;
    const ai = await runAI(prompt, 'You are a pricing recommendation engine.', 'gemini');
    return {
      entityType,
      entityId,
      recommendedDiscount: Math.round(suggestedDiscount * 100) / 100,
      expectedRevenue,
      expectedImpact: Math.round((expectedRevenue - Number(quote.totalAmount)) * 100) / 100,
      confidence: 0.78,
      drivers: [{ factor: 'elasticity_model', weight: 0.6 }, { factor: 'customer_history', weight: 0.4 }],
      assumptions: ['linear_response'],
      constraints: ['min_margin_floor', 'contract_terms'],
      modelVersion: `v2.0.0-${ai.provider}`,
      aiResponse: ai.text,
    };
  }
  return { entityType, entityId, recommendation: 'No change', confidence: 0.5, drivers: [], assumptions: [], constraints: [], modelVersion: 'v2.0.0-mock' };
}

export async function runForecast(orgId: string, stream: string, periodStart: string, periodEnd: string) {
  const historical = await prisma.invoice.findMany({ where: { organizationId: orgId, createdAt: { gte: new Date(new Date().setMonth(new Date().getMonth() - 12)) } }, take: 50 });
  const avg = historical.length ? historical.reduce((s: number, i: any) => s + Number(i.totalAmount), 0) / historical.length : 10000;
  const forecast = avg * 1.05;
  const prompt = `Generate a revenue forecast for ${stream} from ${periodStart} to ${periodEnd}. Historical average: ${avg}. Provide forecast amount, confidence, and key drivers.`;
  const ai = await runAI(prompt, 'You are a financial forecasting assistant.', 'gemini');
  return {
    stream,
    periodStart,
    periodEnd,
    forecastAmount: Math.round(forecast * 100) / 100,
    confidence: 0.75,
    drivers: [{ factor: 'trailing_average', weight: 0.7 }, { factor: 'seasonality', weight: 0.3 }],
    assumptions: ['no_major_changes'],
    constraints: [],
    modelVersion: `v2.0.0-${ai.provider}`,
    aiResponse: ai.text,
  };
}

export async function searchMarketIntelligence(query: string) {
  const enrichedQuery = `Comprehensive market intelligence report for medical device industry: "${query}". Include: 1) Top 5-7 competitors with their market positioning, 2) Competitive advantages and differentiators, 3) Key partnerships, distributors, and M&A activity, 4) Market statistics including size (USD), growth rate (CAGR%), pricing benchmarks, 5) Regulatory environment and reimbursement trends, 6) Regional market breakdown. Provide data where available.`;
  const tavilyResult = await callTavily(enrichedQuery, 'advanced');

  let structured = null;
  try {
    const parsePrompt = `Based on the following market intelligence data, generate a structured JSON report with these exact keys and arrays. If data is unavailable, use empty arrays. Return ONLY valid JSON, no markdown:\n\n{\n  "competitors": [{"name": "string", "market_position": "string", "key_advantages": ["string"]}],\n  "partnerships": [{"partner": "string", "type": "string", "region": "string"}],\n  "statistics": [{"metric": "string", "value": "string", "source": "string", "period": "string"}],\n  "regulatory": [{"region": "string", "policy": "string", "impact": "string"}]\n}\n\nData:\n${tavilyResult.text}`;
    const parsed = await runAI(parsePrompt, 'You are a data extraction assistant. Return only valid JSON matching the schema.', 'groq');
    const jsonMatch = parsed.text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      structured = JSON.parse(jsonMatch[0]);
    }
  } catch (e) {
    logger.warn('Failed to parse market intelligence structured data', e);
  }

  return {
    query,
    answer: tavilyResult.text,
    structured,
    provider: `tavily+groq`,
    latencyMs: tavilyResult.latencyMs,
  };
}

export { callGemini, callGroq, callTavily };
