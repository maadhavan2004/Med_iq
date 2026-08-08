import jwt from 'jsonwebtoken';
import { Request } from 'express';

export interface AuthRequest extends Request {
  user?: { id: string; email: string; roleId: string; organizationId: string };
}

export function signAccessToken(payload: object): string {
  return jwt.sign(payload, process.env.JWT_ACCESS_SECRET!, { expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m' } as jwt.SignOptions);
}

export function signRefreshToken(payload: object): string {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET!, { expiresIn: process.env.JWT_REFRESH_EXPIRY || '7d' } as jwt.SignOptions);
}

export function verifyAccessToken(token: string) {
  return jwt.verify(token, process.env.JWT_ACCESS_SECRET!) as { sub: string; email: string; roleId: string; organizationId: string };
}

export function verifyRefreshToken(token: string) {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET!) as { sub: string; email: string; roleId: string; organizationId: string };
}
