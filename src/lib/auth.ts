import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { UserRole } from '@/types';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'road-inspection-system-secret-key-2024');
const TOKEN_NAME = 'auth_token';
const TOKEN_EXPIRE = '7d';

export interface JwtPayload {
  userId: string;
  username: string;
  name: string;
  role: string;
}

export async function signToken(payload: JwtPayload): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    username: payload.username,
    name: payload.name,
    role: payload.role,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(TOKEN_EXPIRE)
    .sign(JWT_SECRET);
}

export async function verifyToken(token: string): Promise<JwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return {
      userId: String(payload.userId || ''),
      username: String(payload.username || ''),
      name: String(payload.name || ''),
      role: String(payload.role || ''),
    };
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<JwtPayload | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(TOKEN_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function setAuthCookie(token: string) {
  cookies().set(TOKEN_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60,
    path: '/',
  });
}

export async function clearAuthCookie() {
  cookies().delete(TOKEN_NAME);
}

export function requireRole(...roles: UserRole[]): (payload: JwtPayload) => boolean {
  return (user: JwtPayload) => roles.includes(user.role);
}

export const ROLES = {
  INSPECTOR: UserRole.INSPECTOR,
  MAINTENANCE_TEAM: UserRole.MAINTENANCE_TEAM,
  DISPATCHER: UserRole.DISPATCHER,
  ADMIN: UserRole.ADMIN,
};
