import { clearAuthCookie } from '@/lib/auth';
import { jsonResponse } from '@/lib/utils';

export async function POST() {
  await clearAuthCookie();
  return jsonResponse({ message: '已退出登录' });
}
