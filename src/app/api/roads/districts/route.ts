import { prisma } from '@/lib/prisma';
import { requireAuth, jsonResponse, errorResponse } from '@/lib/utils';

export async function GET() {
  const auth = await requireAuth();
  if ('error' in auth) return errorResponse(auth.error, auth.status);

  try {
    const districts = await prisma.road.findMany({
      select: { district: true },
      distinct: ['district'],
    });
    const roadTypes = await prisma.road.findMany({
      select: { roadType: true },
      distinct: ['roadType'],
    });

    return jsonResponse({
      districts: districts.map(d => d.district),
      roadTypes: roadTypes.map(t => t.roadType),
    });
  } catch (error) {
    console.error('Get options error:', error);
    return errorResponse('获取选项失败', 500);
  }
}
