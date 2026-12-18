import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { MikroTikAdapter } from '@/lib/mikrotik';

export async function GET() {
  try {
    const routers = await prisma.router.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        host: true,
        port: true,
        username: true,
        rosVersion: true,
        hotspotName: true,
        dnsName: true,
        isActive: true,
        createdAt: true,
      },
    });
    return NextResponse.json({ routers });
  } catch (error) {
    console.error('GET /api/routers error:', error);
    return NextResponse.json({ error: 'Failed to fetch routers' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, host, port = 8728, username, password, rosVersion = 'v7', hotspotName, dnsName, testOnly } = body;

    if (!host || !username || !password) {
      return NextResponse.json({ error: 'Host, username, and password are required' }, { status: 400 });
    }

    const adapter = new MikroTikAdapter({
      host,
      port: Number(port),
      username,
      password,
      rosVersion,
    });

    const testResult = await adapter.testConnection();

    if (testOnly) {
      return NextResponse.json(testResult, { status: testResult.success ? 200 : 400 });
    }

    if (!name) {
      return NextResponse.json({ error: 'Router name is required' }, { status: 400 });
    }

    const router = await prisma.router.create({
      data: {
        name,
        host,
        port: Number(port),
        username,
        password,
        rosVersion,
        hotspotName: hotspotName || name,
        dnsName: dnsName || '',
      },
    });

    return NextResponse.json({
      router: {
        id: router.id,
        name: router.name,
        host: router.host,
        port: router.port,
        rosVersion: router.rosVersion,
      },
      connection: testResult,
    }, { status: 201 });
  } catch (error) {
    console.error('POST /api/routers error:', error);
    return NextResponse.json({ error: 'Failed to save router' }, { status: 500 });
  }
}
