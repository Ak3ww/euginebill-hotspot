import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { MikroTikAdapter, generateRandomCode } from '@/lib/mikrotik';

async function getDefaultUserId(): Promise<string> {
  let user = await prisma.user.findFirst();
  if (!user) {
    user = await prisma.user.create({
      data: {
        username: 'admin',
        passwordHash: 'admin',
        name: 'Admin EugineBill',
        role: 'ADMIN',
      },
    });
  }
  return user.id;
}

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

    const users = await adapter.getHotspotUsers();
    return NextResponse.json({ users });
  } catch (error) {
    console.error('GET /api/hotspot/vouchers error:', error);
    return NextResponse.json({ error: 'Failed to fetch hotspot users' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      routerId,
      profileName,
      quantity = 1,
      prefix = '',
      length = 6,
      mode = 'SAME',
      pricePerUnit = 0,
    } = body;

    if (!routerId || !profileName) {
      return NextResponse.json({ error: 'routerId and profileName are required' }, { status: 400 });
    }

    const qty = Math.min(Math.max(Number(quantity), 1), 200);
    const router = await prisma.router.findUnique({ where: { id: routerId } });
    if (!router) {
      return NextResponse.json({ error: 'Router not found' }, { status: 404 });
    }

    const generated: Array<{ name: string; password: string; profile: string; comment: string }> = [];
    const batchComment = `EBL-${new Date().toISOString().slice(0, 10)}`;

    for (let i = 0; i < qty; i++) {
      const code = `${prefix}${generateRandomCode(Number(length))}`;
      const password = mode === 'SAME' ? code : generateRandomCode(Number(length));
      generated.push({
        name: code,
        password,
        profile: profileName,
        comment: batchComment,
      });
    }

    const adapter = new MikroTikAdapter({
      host: router.host,
      port: router.port,
      username: router.username,
      password: router.password,
      rosVersion: router.rosVersion,
    });

    await adapter.createHotspotUsers(generated);

    const userId = await getDefaultUserId();
    const unitPrice = Number(pricePerUnit) || 0;
    const batch = await prisma.voucherBatch.create({
      data: {
        routerId: router.id,
        userId,
        profileName,
        prefix,
        quantity: qty,
        pricePerUnit: unitPrice,
        totalPrice: unitPrice * qty,
        mode,
        transactions: {
          create: generated.map((v) => ({
            userId,
            voucherCode: v.name,
            profileName,
            amount: unitPrice,
          })),
        },
      },
    });

    return NextResponse.json({
      batch,
      vouchers: generated,
    }, { status: 201 });
  } catch (error) {
    console.error('POST /api/hotspot/vouchers error:', error);
    return NextResponse.json({ error: 'Failed to generate vouchers' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const routerId = searchParams.get('routerId');
    const userId = searchParams.get('userId');

    if (!routerId || !userId) {
      return NextResponse.json({ error: 'routerId and userId are required' }, { status: 400 });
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

    await adapter.removeHotspotUser(userId);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/hotspot/vouchers error:', error);
    return NextResponse.json({ error: 'Failed to delete hotspot user' }, { status: 500 });
  }
}
