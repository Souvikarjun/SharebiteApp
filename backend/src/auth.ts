import jwt from 'jsonwebtoken';
import type { Response } from 'express';

import { prisma } from './prisma.js';

const JWT_SECRET = process.env.JWT_SECRET || 'sharebite-mobile-dev-secret';

export type SessionUser = {
  email: string;
  role: 'ADMIN' | 'DONOR' | 'NGO' | 'RIDER';
  userId: string;
};

export function signToken(payload: SessionUser) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string) {
  return jwt.verify(token, JWT_SECRET) as SessionUser;
}

export function extractBearerToken(headerValue?: string | null) {
  if (!headerValue?.startsWith('Bearer ')) return null;
  return headerValue.slice(7).trim() || null;
}

export async function audit(adminId: string, action: string, details?: string) {
  await prisma.auditLog.create({ data: { adminId, action, details } });
}

export function safeUser<T extends { password: string }>(user: T) {
  const { password, ...rest } = user;
  return rest;
}

export function sendError(res: Response, status: number, error: string) {
  return res.status(status).json({ error });
}
