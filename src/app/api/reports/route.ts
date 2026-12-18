import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [todayAgg, monthAgg, recentBatches] = await Promise.all([
      prisma.transaction.aggregate({
        where: { createdAt: { gte: startOfDay } },
        _sum: { amount: true },
        _count: { id: true },
      }),
      prisma.transaction.aggregate({
        where: { createdAt: { gte: startOfMonth } },
        _sum: { amount: true },
        _count: { id: true },
      }),
      prisma.voucherBatch.findMany({
        take: 20,
        orderBy: { createdAt: 'desc' },
        include: {
          router: { select: { name: true } },
          createdBy: { select: { name: true } },
        },
      }),
    ]);

    return NextResponse.json({
      today: {
        revenue: todayAgg._sum.amount || 0,
        count: todayAgg._count.id || 0,
      },
      month: {
        revenue: monthAgg._sum.amount || 0,
        count: monthAgg._count.id || 0,
      },
      recentBatches,
    });
  } catch (error) {
    console.error('GET /api/reports error:', error);
    return NextResponse.json({ error: 'Failed to fetch reports' }, { status: 500 });
  }
}
