import { NextResponse } from 'next/server';
import { getCurrentUser } from './auth';
import { UserRole } from '@/types';

interface CurrentUser {
  userId: string;
  username: string;
  name: string;
  role: string;
}

export async function requireAuth(requiredRoles?: UserRole[]): Promise<{ user: CurrentUser } | { error: string; status: number }> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: '未登录', status: 401 };
  }
  if (requiredRoles && requiredRoles.length > 0 && !requiredRoles.includes(user.role as UserRole)) {
    return { error: '无权限访问', status: 403 };
  }
  return { user };
}

export function jsonResponse(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function generateCode(prefix: string): string {
  const date = new Date();
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}${yyyy}${mm}${dd}${random}`;
}
