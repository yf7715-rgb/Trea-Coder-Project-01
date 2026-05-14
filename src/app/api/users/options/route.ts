import { prisma } from '@/lib/prisma';
import { requireAuth, jsonResponse, errorResponse } from '@/lib/utils';
import { UserRole } from '@/types';

export async function GET() {
  const auth = await requireAuth();
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    const users = await prisma.user.findMany({
      select: { id: true, name: true, role: true, phone: true },
      orderBy: { role: 'asc' },
    });

    return jsonResponse({
      all: users.map((u) => ({
        value: u.id,
        label: `${u.name} (${roleLabel(u.role)})`,
        role: u.role,
        phone: u.phone,
      })),
      inspectors: users
        .filter((u) => u.role === UserRole.INSPECTOR)
        .map((u) => ({ value: u.id, label: u.name, phone: u.phone })),
      maintenance: users
        .filter((u) => u.role === UserRole.MAINTENANCE_TEAM)
        .map((u) => ({ value: u.id, label: u.name, phone: u.phone })),
      dispatchers: users
        .filter((u) => u.role === UserRole.DISPATCHER)
        .map((u) => ({ value: u.id, label: u.name, phone: u.phone })),
    });
  } catch (error) {
    console.error('Get user options error:', error);
    return errorResponse('获取用户选项失败', 500);
  }
}

function roleLabel(role: UserRole): string {
  const map: Record<UserRole, string> = {
    [UserRole.INSPECTOR]: '巡检员',
    [UserRole.MAINTENANCE_TEAM]: '养护队',
    [UserRole.DISPATCHER]: '调度员',
    [UserRole.ADMIN]: '管理员',
  };
  return map[role];
}
