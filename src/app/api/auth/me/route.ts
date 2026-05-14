import { getCurrentUser } from '@/lib/auth';
import { jsonResponse, errorResponse } from '@/lib/utils';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return errorResponse('未登录', 401);
  }
  return jsonResponse({ user });
}
