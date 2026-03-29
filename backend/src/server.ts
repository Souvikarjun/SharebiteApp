import 'dotenv/config';

import bcrypt from 'bcryptjs';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';

import { audit, extractBearerToken, safeUser, sendError, signToken, verifyToken, type SessionUser } from './auth.js';
import { prisma } from './prisma.js';

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json());

type AuthedRequest = Request & { session?: SessionUser };
const REQUEST_STATUS = 'REQUEST_STATUS';
const NEW_DONATION = 'NEW_DONATION';
const SYSTEM = 'SYSTEM';

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(2),
  role: z.enum(['DONOR', 'NGO', 'ADMIN', 'RIDER']).default('DONOR'),
  phoneNumber: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  district: z.string().optional(),
  pincode: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  imageUrl: z.string().optional(),
  verificationDoc: z.string().optional(),
  donorType: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  role: z.enum(['DONOR', 'NGO', 'ADMIN', 'RIDER']).optional(),
});

const donationSchema = z.object({
  title: z.string().min(3),
  description: z.string().optional().default(''),
  quantity: z.number().int().positive(),
  category: z.enum(['VEG', 'NON_VEG', 'DAIRY', 'BAKERY', 'FRUITS_AND_VEGGIES', 'COOKED_FOOD', 'STAPLES', 'PACKAGED_FOOD', 'OTHERS']),
  expiryTime: z.string(),
  pickupStartTime: z.string(),
  pickupEndTime: z.string(),
  pickupLocation: z.string().min(3),
  city: z.string().min(2),
  state: z.string().optional(),
  district: z.string().optional(),
  pincode: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  weight: z.number().nonnegative().optional().default(0),
  imageUrl: z.string().optional(),
});

function authRequired(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) return sendError(res, 401, 'Unauthorized');
    req.session = verifyToken(token);
    next();
  } catch {
    return sendError(res, 401, 'Invalid session');
  }
}

function requireRole(...roles: Array<'ADMIN' | 'DONOR' | 'NGO' | 'RIDER'>) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.session || !roles.includes(req.session.role)) return sendError(res, 403, 'Forbidden');
    next();
  };
}

async function createNotification(userId: string, type: string, title: string, message: string, link?: string) {
  await prisma.notification.create({ data: { userId, type, title, message, link } });
}

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.post('/api/auth/register', async (req, res) => {
  try {
    const payload = registerSchema.parse(req.body);
    const existingUser = await prisma.user.findUnique({ where: { email: payload.email } });
    if (existingUser) return sendError(res, 400, 'User already exists with this email');

    const password = await bcrypt.hash(payload.password, 10);
    const user = await prisma.user.create({ data: { ...payload, password } });
    const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } });
    await Promise.all(admins.map((admin) => createNotification(admin.id, SYSTEM, 'New registration', `${user.name} joined as ${user.role}.`, '/(tabs)/home')));
    res.status(201).json({ message: 'User registered successfully', user: safeUser(user) });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Registration failed' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const payload = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: payload.email } });
    if (!user) return sendError(res, 401, 'Invalid credentials');

    const isValid = await bcrypt.compare(payload.password, user.password);
    if (!isValid || (payload.role && payload.role !== user.role)) return sendError(res, 401, 'Invalid credentials');

    const token = signToken({ userId: user.id, email: user.email, role: user.role as SessionUser['role'] });
    if (user.role === 'ADMIN') await audit(user.id, 'LOGIN', `${user.email} logged in`);
    res.json({ message: 'Login successful', token, user: safeUser(user) });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Login failed' });
  }
});

app.get('/api/auth/me', authRequired, async (req: AuthedRequest, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.session!.userId } });
  if (!user) return sendError(res, 404, 'User not found');
  res.json(safeUser(user));
});

app.patch('/api/auth/me', authRequired, async (req: AuthedRequest, res) => {
  const user = await prisma.user.update({
    where: { id: req.session!.userId },
    data: { name: req.body.name, phoneNumber: req.body.phoneNumber, address: req.body.address, city: req.body.city, imageUrl: req.body.imageUrl },
  });
  res.json(safeUser(user));
});

app.get('/api/donations', authRequired, async (req: AuthedRequest, res) => {
  const role = req.session!.role;
  const queryStatus = typeof req.query.status === 'string' ? req.query.status : undefined;
  const where: Record<string, unknown> = {};
  if (role === 'DONOR') where.donorId = req.session!.userId;
  else if (queryStatus) where.status = queryStatus;
  else if (role !== 'ADMIN') where.status = 'AVAILABLE';

  const donations = await prisma.foodDonation.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      donor: { select: { id: true, name: true, city: true, imageUrl: true, donorType: true } },
      requests: { include: { ngo: { select: { id: true, name: true, city: true } }, rider: { select: { id: true, name: true } } } },
    },
  });
  const urgentCutoff = Date.now() + 3 * 60 * 60 * 1000;
  res.json(donations.map((donation) => ({ ...donation, isUrgent: new Date(donation.expiryTime).getTime() <= urgentCutoff })));
});

app.post('/api/donations', authRequired, requireRole('DONOR', 'ADMIN'), async (req: AuthedRequest, res) => {
  try {
    const payload = donationSchema.parse(req.body);
    const donation = await prisma.foodDonation.create({
      data: { ...payload, expiryTime: new Date(payload.expiryTime), pickupStartTime: new Date(payload.pickupStartTime), pickupEndTime: new Date(payload.pickupEndTime), donorId: req.session!.userId },
    });
    await prisma.user.update({ where: { id: req.session!.userId }, data: { karmaPoints: { increment: Math.max(1, Math.round(payload.weight ?? 0)) } } });
    const ngos = await prisma.user.findMany({ where: { role: 'NGO', isVerified: true }, select: { id: true } });
    await Promise.all(ngos.map((ngo) => createNotification(ngo.id, NEW_DONATION, 'Fresh food available', `${payload.title} is ready for pickup in ${payload.city}.`, `/donation/${donation.id}`)));
    res.status(201).json(donation);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Unable to create donation' });
  }
});

app.get('/api/donations/:id', authRequired, async (req: AuthedRequest, res) => {
  const donation = await prisma.foodDonation.findUnique({
    where: { id: String(req.params.id) },
    include: { donor: { select: { id: true, name: true, email: true, phoneNumber: true, address: true, city: true, imageUrl: true, donorType: true } }, requests: { include: { ngo: { select: { id: true, name: true, city: true } }, rider: { select: { id: true, name: true } } } } },
  });
  if (!donation) return sendError(res, 404, 'Donation not found');
  res.json(donation);
});

app.patch('/api/donations/:id', authRequired, async (req: AuthedRequest, res) => {
  const donation = await prisma.foodDonation.findUnique({ where: { id: String(req.params.id) } });
  if (!donation) return sendError(res, 404, 'Donation not found');
  if (donation.donorId !== req.session!.userId && req.session!.role !== 'ADMIN') return sendError(res, 403, 'Forbidden');
  const updated = await prisma.foodDonation.update({ where: { id: donation.id }, data: { status: req.body.status as string } });
  res.json(updated);
});

app.post('/api/requests', authRequired, requireRole('NGO'), async (req: AuthedRequest, res) => {
  const donationId = req.body.donationId as string | undefined;
  if (!donationId) return sendError(res, 400, 'Donation ID is required');
  const donation = await prisma.foodDonation.findUnique({ where: { id: donationId } });
  if (!donation || donation.status !== 'AVAILABLE') return sendError(res, 400, 'This donation is no longer available');
  try {
    const request = await prisma.pickupRequest.create({ data: { donationId, ngoId: req.session!.userId, message: req.body.message }, include: { donation: { include: { donor: true } }, ngo: true } });
    await createNotification(donation.donorId, REQUEST_STATUS, 'New pickup request', `Your donation "${donation.title}" has a new NGO request.`, `/request/${request.id}`);
    res.status(201).json(request);
  } catch {
    res.status(400).json({ error: 'You have already requested this donation' });
  }
});

app.get('/api/requests', authRequired, async (req: AuthedRequest, res) => {
  const role = req.session!.role;
  let where: Record<string, unknown> = {};
  if (role === 'NGO') where = { ngoId: req.session!.userId };
  else if (role === 'DONOR') where = { donation: { donorId: req.session!.userId } };
  else if (role === 'RIDER') where = { OR: [{ riderId: req.session!.userId }, { riderId: null, status: 'APPROVED' }] };

  const requests = await prisma.pickupRequest.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: { donation: { include: { donor: { select: { id: true, name: true, city: true, address: true } } } }, ngo: { select: { id: true, name: true, city: true, address: true } }, rider: { select: { id: true, name: true } } },
  });
  res.json(requests);
});

app.get('/api/requests/:id/detail', authRequired, async (req: AuthedRequest, res) => {
  const request = await prisma.pickupRequest.findUnique({
    where: { id: String(req.params.id) },
    include: { donation: { include: { donor: { select: { id: true, name: true, city: true, address: true } } } }, ngo: { select: { id: true, name: true, city: true, address: true } }, rider: { select: { id: true, name: true } } },
  });
  if (!request) return sendError(res, 404, 'Mission not found');
  res.json(request);
});

app.patch('/api/requests/:id', authRequired, async (req: AuthedRequest, res) => {
  const request = await prisma.pickupRequest.findUnique({ where: { id: String(req.params.id) }, include: { donation: true } });
  if (!request) return sendError(res, 404, 'Request not found');
  const isDonor = request.donation.donorId === req.session!.userId;
  const isNgo = request.ngoId === req.session!.userId;
  const isAdmin = req.session!.role === 'ADMIN';
  if (!isDonor && !isNgo && !isAdmin) return sendError(res, 403, 'Forbidden');

  const status = req.body.status as string | undefined;
  const step = req.body.step as number | undefined;
  const updateData: Record<string, unknown> = {};
  if (status === 'APPROVED' && (isDonor || isAdmin)) {
    updateData.status = 'APPROVED';
    updateData.step = 2;
    updateData.handoverPin = Math.floor(1000 + Math.random() * 9000).toString();
    await prisma.foodDonation.update({ where: { id: request.donationId }, data: { status: 'APPROVED' } });
    await prisma.pickupRequest.updateMany({ where: { donationId: request.donationId, id: { not: request.id }, status: 'PENDING' }, data: { status: 'REJECTED' } });
    await createNotification(request.ngoId, REQUEST_STATUS, 'Request approved', `Your request for "${request.donation.title}" was approved.`, `/request/${request.id}`);
  } else if (status === 'REJECTED' && (isDonor || isAdmin)) {
    updateData.status = 'REJECTED';
  } else if (step && isNgo) {
    updateData.step = step;
  } else if (status) {
    updateData.status = status;
  }

  const updated = await prisma.pickupRequest.update({ where: { id: request.id }, data: updateData, include: { donation: { include: { donor: true } }, ngo: true, rider: true } });
  res.json(updated);
});

app.patch('/api/requests/:id/assign', authRequired, requireRole('NGO', 'RIDER'), async (req: AuthedRequest, res) => {
  const request = await prisma.pickupRequest.findUnique({ where: { id: String(req.params.id) }, include: { donation: true } });
  if (!request) return sendError(res, 404, 'Request not found');
  if (request.status !== 'APPROVED') return sendError(res, 400, 'Rider can only be assigned to approved requests');
  const riderId = req.session!.role === 'RIDER' ? req.session!.userId : (req.body.riderId as string | undefined);
  if (!riderId) return sendError(res, 400, 'Rider ID is required');

  const pin = request.handoverPin || Math.floor(1000 + Math.random() * 9000).toString();
  const updated = await prisma.pickupRequest.update({ where: { id: request.id }, data: { riderId, handoverPin: pin, status: 'ASSIGNED', step: 2 } });
  await prisma.user.update({ where: { id: riderId }, data: { isAvailable: false } });
  await createNotification(riderId, REQUEST_STATUS, 'New delivery assigned', `Pickup "${request.donation.title}" is ready for you.`, `/request/${request.id}`);
  res.json({ message: 'Rider assigned successfully', requestId: updated.id, handoverPin: pin });
});

app.patch('/api/requests/:id/handover', authRequired, requireRole('RIDER'), async (req: AuthedRequest, res) => {
  const request = await prisma.pickupRequest.findUnique({ where: { id: String(req.params.id) }, include: { donation: true } });
  if (!request || request.riderId !== req.session!.userId) return sendError(res, 403, 'Unauthorized task access');
  if (request.handoverPin !== req.body.pin) return sendError(res, 400, 'Invalid handover PIN');
  const updated = await prisma.pickupRequest.update({ where: { id: request.id }, data: { status: 'ON_THE_WAY', step: 4, pickedUpAt: new Date() } });
  await prisma.foodDonation.update({ where: { id: request.donationId }, data: { status: 'COLLECTED' } });
  await createNotification(request.ngoId, REQUEST_STATUS, 'Food collected', 'The rider has picked up the donation and is on the way.', `/request/${request.id}`);
  res.json({ success: true, message: 'Handover verified', request: updated });
});

app.patch('/api/requests/:id/deliver', authRequired, requireRole('RIDER', 'ADMIN'), async (req: AuthedRequest, res) => {
  const request = await prisma.pickupRequest.findUnique({ where: { id: String(req.params.id) }, include: { donation: true } });
  if (!request) return sendError(res, 404, 'Request not found');
  if (req.session!.role === 'RIDER' && request.riderId !== req.session!.userId) return sendError(res, 403, 'Unauthorized task access');
  const updated = await prisma.pickupRequest.update({ where: { id: request.id }, data: { status: 'COMPLETED', deliveryImageUrl: req.body.deliveryProofUrl, step: 5, completedAt: new Date() } });
  if (request.riderId) await prisma.user.update({ where: { id: request.riderId }, data: { totalDeliveries: { increment: 1 }, isAvailable: true, karmaPoints: { increment: 10 } } });
  await createNotification(request.ngoId, REQUEST_STATUS, 'Food delivered', 'The rider marked this mission complete.', `/request/${request.id}`);
  res.json({ success: true, message: 'Delivery marked as complete', request: updated });
});

app.post('/api/requests/:id/verify', authRequired, requireRole('NGO'), async (req: AuthedRequest, res) => {
  const request = await prisma.pickupRequest.findUnique({ where: { id: String(req.params.id) }, include: { donation: true } });
  if (!request || request.ngoId !== req.session!.userId) return sendError(res, 403, 'Forbidden');
  if (request.handoverPin !== req.body.pin) return sendError(res, 400, 'Invalid PIN');
  const updated = await prisma.pickupRequest.update({ where: { id: request.id }, data: { status: 'COMPLETED', step: 4, deliveryImageUrl: req.body.deliveryImageUrl, completedAt: new Date() } });
  await prisma.foodDonation.update({ where: { id: request.donationId }, data: { status: 'COLLECTED' } });
  await prisma.user.update({ where: { id: request.donation.donorId }, data: { karmaPoints: { increment: 50 } } });
  await createNotification(request.donation.donorId, REQUEST_STATUS, 'Donation completed', `The NGO verified "${request.donation.title}".`, `/request/${request.id}`);
  res.json({ message: 'Handover verified successfully', request: updated });
});

app.get('/api/notifications', authRequired, async (req: AuthedRequest, res) => {
  res.json(await prisma.notification.findMany({ where: { userId: req.session!.userId }, orderBy: { createdAt: 'desc' }, take: 50 }));
});

app.patch('/api/notifications', authRequired, async (req: AuthedRequest, res) => {
  await prisma.notification.updateMany({ where: { userId: req.session!.userId, isRead: false }, data: { isRead: true } });
  res.json({ message: 'All notifications marked as read' });
});

app.get('/api/leaderboard', authRequired, async (_req, res) => {
  const users = await prisma.user.findMany({ orderBy: { karmaPoints: 'desc' }, take: 10, select: { id: true, name: true, imageUrl: true, role: true, karmaPoints: true } });
  res.json(users.map((user) => ({ userId: user.id, name: user.name, imageUrl: user.imageUrl, role: user.role, karma: user.karmaPoints })));
});

app.get('/api/ngo/stats', authRequired, requireRole('NGO'), async (req: AuthedRequest, res) => {
  const userId = req.session!.userId;
  const [totalRequests, pendingRequests, approvedRequests, completedRequests, activeRequests, availableDonations] = await Promise.all([
    prisma.pickupRequest.count({ where: { ngoId: userId } }),
    prisma.pickupRequest.count({ where: { ngoId: userId, status: 'PENDING' } }),
    prisma.pickupRequest.count({ where: { ngoId: userId, status: 'APPROVED' } }),
    prisma.pickupRequest.count({ where: { ngoId: userId, status: 'COMPLETED' } }),
    prisma.pickupRequest.findMany({ where: { ngoId: userId, status: { in: ['APPROVED', 'ASSIGNED', 'ON_THE_WAY'] } }, include: { donation: { include: { donor: true } }, ngo: true, rider: true } }),
    prisma.foodDonation.findMany({ where: { status: 'AVAILABLE' }, orderBy: { createdAt: 'desc' }, take: 5, include: { donor: { select: { id: true, name: true, city: true } } } }),
  ]);
  const completed = await prisma.pickupRequest.findMany({ where: { ngoId: userId, status: 'COMPLETED' }, include: { donation: true } });
  const ngo = await prisma.user.findUnique({ where: { id: userId } });
  res.json({ userName: ngo?.name || 'NGO Hub', totalRequests, pendingRequests, approvedRequests, completedRequests, totalWeightCollected: completed.reduce((sum, entry) => sum + (entry.donation.weight || 0), 0), availableDonations, activeRequests });
});

app.get('/api/admin/stats', authRequired, requireRole('ADMIN'), async (req: AuthedRequest, res) => {
  const [users, donations, requests, recentLogs] = await Promise.all([
    prisma.user.findMany(),
    prisma.foodDonation.findMany({ orderBy: { createdAt: 'desc' }, include: { donor: { select: { name: true } } } }),
    prisma.pickupRequest.findMany(),
    prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 10 }),
  ]);
  const totalWeightSaved = donations.filter((item) => item.status === 'COLLECTED').reduce((sum, item) => sum + (item.weight || 0), 0);
  const monthlyDonations = Object.entries(donations.reduce<Record<string, number>>((acc, donation) => { const date = new Date(donation.createdAt); const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`; acc[key] = (acc[key] || 0) + 1; return acc; }, {})).map(([month, count]) => ({ month, count }));
  const categoryBreakdown = Object.entries(donations.reduce<Record<string, number>>((acc, donation) => { acc[donation.category] = (acc[donation.category] || 0) + 1; return acc; }, {})).map(([category, count]) => ({ category, count }));
  await audit(req.session!.userId, 'ADMIN_STATS_VIEW', 'Admin opened the mobile overview dashboard');
  res.json({
    stats: { totalUsers: users.length, totalDonations: donations.length, totalRequests: requests.length, totalWeightSaved, pendingReports: 0, pendingVerifications: users.filter((user) => user.role === 'NGO' && !user.isVerified).length },
    userRoles: { donors: users.filter((user) => user.role === 'DONOR').length, ngos: users.filter((user) => user.role === 'NGO').length, admins: users.filter((user) => user.role === 'ADMIN').length, riders: users.filter((user) => user.role === 'RIDER').length },
    deliveryStats: { activeRiders: users.filter((user) => user.role === 'RIDER' && user.isAvailable).length, assignedTasks: requests.filter((request) => request.status === 'ASSIGNED').length, onTheWayTasks: requests.filter((request) => request.status === 'ON_THE_WAY').length },
    donationStatuses: { available: donations.filter((donation) => donation.status === 'AVAILABLE').length, requested: donations.filter((donation) => donation.status === 'REQUESTED').length, approved: donations.filter((donation) => donation.status === 'APPROVED').length, collected: donations.filter((donation) => donation.status === 'COLLECTED').length, expired: donations.filter((donation) => donation.status === 'EXPIRED').length },
    monthlyDonations,
    categoryBreakdown,
    recentDonations: donations.slice(0, 10),
    recentLogs,
  });
});

app.get('/api/admin/requests', authRequired, requireRole('ADMIN'), async (_req, res) => {
  const requests = await prisma.pickupRequest.findMany({ orderBy: { createdAt: 'desc' }, take: 50, include: { ngo: { select: { id: true, name: true, email: true, city: true } }, donation: { include: { donor: { select: { id: true, name: true, email: true, city: true } } } }, rider: { select: { id: true, name: true } } } });
  res.json(requests);
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(error);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SharebiteApp backend running on http://0.0.0.0:${PORT}`);
});
