import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt.js';
import prisma from '../utils/prisma.js';

export async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing or invalid token' } });
  }
  const token = authHeader.split(' ')[1];
  try {
    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, roleId: true, organizationId: true, active: true, mfaEnabled: true }
    });
    if (!user || !user.active) {
      return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'User inactive or not found' } });
    }
    (req as any).user = { id: user.id, email: user.email, roleId: user.roleId, organizationId: user.organizationId };
    next();
  } catch {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' } });
  }
}

export function requireRole(...allowedRoles: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    if (!user) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } });
    const role = await prisma.role.findUnique({ where: { id: user.roleId } });
    if (!role) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Role not found' } });
    const perms: string[] = role.permissions && typeof role.permissions === 'object' 
      ? Object.entries(role.permissions).filter(([_, v]) => v === true || v === '*').map(([k]) => k)
      : [];
    const has = allowedRoles.includes(role.name) || perms.includes('*') || allowedRoles.some(r => perms.includes(r));
    if (!has) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Insufficient permissions' } });
    next();
  };
}
