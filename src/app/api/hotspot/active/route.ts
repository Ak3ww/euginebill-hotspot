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

    const [activeUsers, resource] = await Promise.all([
      adapter.getActiveUsers(),
      adapter.getSystemResource(),
    ]);

    return NextResponse.json({ activeUsers, resource });
  } catch (error) {
    console.error('GET /api/hotspot/active error:', error);
    return NextResponse.json({ error: 'Failed to fetch active hotspot users' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const routerId = searchParams.get('routerId');
    const activeId = searchParams.get('activeId');

    if (!routerId || !activeId) {
      return NextResponse.json({ error: 'routerId and activeId are required' }, { status: 400 });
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

    await adapter.kickActiveUser(activeId);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/hotspot/active error:', error);
    return NextResponse.json({ error: 'Failed to kick active user' }, { status: 500 });
  }
}
