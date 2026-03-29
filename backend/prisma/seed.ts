import fs from 'node:fs/promises';
import path from 'node:path';

import bcrypt from 'bcryptjs';

import { prisma } from '../src/prisma.js';

async function ensureSchema() {
  const sqlPath = path.join(process.cwd(), 'prisma', 'bootstrap.sql');
  const sql = await fs.readFile(sqlPath, 'utf8');
  const statements = sql
    .split(';')
    .map((statement) => statement.trim())
    .filter(Boolean);

  for (const statement of statements) {
    await prisma.$executeRawUnsafe(`${statement};`);
  }
}

async function main() {
  const password = await bcrypt.hash('password123', 10);

  try {
    await prisma.notification.deleteMany();
  } catch {
    await ensureSchema();
  }
  await prisma.pickupRequest.deleteMany();
  await prisma.foodDonation.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.user.deleteMany();

  const [admin, donor, ngo, rider] = await Promise.all([
    prisma.user.create({ data: { email: 'admin@sharebite.local', password, name: 'Admin Operator', role: 'ADMIN', city: 'Kolkata', isVerified: true } }),
    prisma.user.create({ data: { email: 'donor@sharebite.local', password, name: 'City Donor', role: 'DONOR', city: 'Kolkata', donorType: 'Restaurant', isVerified: true, karmaPoints: 120 } }),
    prisma.user.create({ data: { email: 'ngo@sharebite.local', password, name: 'Hope NGO', role: 'NGO', city: 'Kolkata', isVerified: true, karmaPoints: 95 } }),
    prisma.user.create({ data: { email: 'rider@sharebite.local', password, name: 'Rider One', role: 'RIDER', city: 'Kolkata', isVerified: true, isAvailable: true, karmaPoints: 70 } }),
  ]);

  const donation = await prisma.foodDonation.create({
    data: {
      title: 'Fresh Veg Biryani Packs',
      description: 'Leftover lunch packs prepared this afternoon.',
      quantity: 18,
      weight: 12.5,
      category: 'COOKED_FOOD',
      expiryTime: new Date(Date.now() + 4 * 60 * 60 * 1000),
      pickupStartTime: new Date(),
      pickupEndTime: new Date(Date.now() + 2 * 60 * 60 * 1000),
      pickupLocation: 'Salt Lake Sector V',
      city: 'Kolkata',
      donorId: donor.id,
      status: 'AVAILABLE',
    },
  });

  await prisma.notification.createMany({
    data: [
      { userId: admin.id, type: 'SYSTEM', title: 'Seeded backend ready', message: 'Local Sharebite backend has been initialized for mobile testing.', link: '/(tabs)/home' },
      { userId: ngo.id, type: 'NEW_DONATION', title: 'Fresh food available', message: `A new donation "${donation.title}" is ready in ${donation.city}.`, link: `/donation/${donation.id}` },
      { userId: donor.id, type: 'SYSTEM', title: 'Welcome back', message: 'Your seeded donor account is ready for testing.', link: '/(tabs)/profile' },
      { userId: rider.id, type: 'SYSTEM', title: 'Rider profile active', message: 'You can claim approved bounties from the mobile app.', link: '/(tabs)/requests' },
    ],
  });

  await prisma.auditLog.create({ data: { adminId: admin.id, action: 'SYSTEM_INIT', details: 'Seeded local backend for SharebiteApp mobile development.' } });

  console.log('Seed complete');
  console.log('Admin  : admin@sharebite.local / password123');
  console.log('Donor  : donor@sharebite.local / password123');
  console.log('NGO    : ngo@sharebite.local / password123');
  console.log('Rider  : rider@sharebite.local / password123');
}

main().catch((error) => { console.error(error); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });
