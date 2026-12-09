import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { HttpError } from './http.js'

export type Role = 'student' | 'officer' | 'recruiter'

export type AuthUser = {
  id: number
  role: Role
  email: string
  fullName: string
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser
    }
  }
}

export function jwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret && process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET is required in production')
  }
  return secret || 'spcms-dev-secret-change-me'
}

export function signToken(user: AuthUser) {
  return jwt.sign(user, jwtSecret(), { expiresIn: 60 * 60 * 12 })
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.header('authorization') ?? ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) return next(new HttpError(401, 'Authentication required'))
  try {
    const payload = jwt.verify(token, jwtSecret()) as AuthUser
    if (!payload?.id || !payload.role) return next(new HttpError(401, 'Invalid or expired token'))
    req.user = {
      id: Number(payload.id),
      role: payload.role,
      email: payload.email,
      fullName: payload.fullName,
    }
    next()
  } catch {
    next(new HttpError(401, 'Invalid or expired token'))
  }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new HttpError(401, 'Authentication required'))
    if (!roles.includes(req.user.role)) return next(new HttpError(403, 'You do not have access to this action'))
    next()
  }
}
