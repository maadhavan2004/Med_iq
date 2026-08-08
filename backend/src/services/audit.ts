import prisma from '../utils/prisma.js';
import { logger } from '../utils/logger.js';

export async function auditLog(
  orgId: string,
  userId: string,
  action: string,
  entityType: string | null,
  entityId: string | null,
  ipAddress?: string,
  userAgent?: string,
  outcome?: string,
  prevValue?: any,
  newValue?: any,
  metadata?: any
) {
  try {
    await prisma.auditLog.create({
      data: {
        organizationId: orgId,
        userId,
        action,
        entityType: entityType || 'system',
        entityId: entityId || null,
        ipAddress: ipAddress || null,
        userAgent: userAgent || null,
        outcome: outcome || 'unknown',
        prevValue: prevValue || null,
        newValue: newValue || null,
        metadata: metadata || null,
      },
    });
    logger.debug('Audit log created', { action, entityType, entityId, userId });
  } catch (err) {
    logger.error('Failed to create audit log', err);
  }
}
