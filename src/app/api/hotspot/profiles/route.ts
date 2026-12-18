import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { MikroTikAdapter } from '@/lib/mikrotik';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const routerId = searchParams.get('routerId');

    if (!routerId) {
      return NextResponse.json({ error: 'routerId is required' }, { status: 400 });
    }

    const router = await prisma.router.findUnique({ where: { id: routerId } });
    if (!router) {
      return NextResponse.json({ error: 'Router not found' }, { status: 404 });
    }

    const adapter = new MikroTikAdapter({
      host: router.host,
      port: router.port,
      username: router.username,
      password: router.password,
      rosVersion: router.rosVersion,
    });

    const profiles = await adapter.getHotspotProfiles();
    return NextResponse.json({ profiles });
  } catch (error) {
    console.error('GET /api/hotspot/profiles error:', error);
    return NextResponse.json({ error: 'Failed to fetch hotspot profiles from router' }, { status: 500 });
  }
}
