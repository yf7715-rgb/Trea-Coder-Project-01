import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth, jsonResponse, errorResponse } from '@/lib/utils';
import { UserRole } from '@/types';

export async function GET(request: NextRequest) {
  const auth = await requireAuth();
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role') || '';
    const simple = searchParams.get('simple') === 'true';

    const where: Record<string, unknown> = {};
    if (role) where.role = role;

    const select = simple
      ? { id: true, name: true, role: true, phone: true }
      : { id: true, username: true, name: true, role: true, phone: true, createdAt: true };

    const users = await prisma.user.findMany({
      where,
      select,
      orderBy: { createdAt: 'asc' },
    });

    return jsonResponse(users);
  } catch (error) {
    console.error('Get users error:', error);
    return errorResponse('获取用户列表失败', 500);
  }
}
