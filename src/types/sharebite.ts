export type UserRole = 'ADMIN' | 'DONOR' | 'NGO' | 'RIDER';

export type SafeUser = {
  address?: string | null;
  city?: string | null;
  email: string;
  id: string;
  imageUrl?: string | null;
  isLicenseSuspended?: boolean;
  isVerified?: boolean;
  name: string;
  phoneNumber?: string | null;
  role: UserRole;
  strikeCount?: number;
  suspensionExpiresAt?: string | null;
};

export type LoginPayload = { email: string; password: string; role?: UserRole };
export type RegisterPayload = {
  address?: string;
  city?: string;
  district?: string;
  donorType?: string;
  email: string;
  imageUrl?: string;
  latitude?: number;
  longitude?: number;
  name: string;
  password: string;
  phoneNumber?: string;
  pincode?: string;
  role: UserRole;
  state?: string;
  verificationDoc?: string;
};

export type AuthResponse = { message: string; token: string; user: SafeUser };
export type DonationStatus = 'APPROVED' | 'AVAILABLE' | 'COLLECTED' | 'EXPIRED' | 'REQUESTED';
export type RequestStatus = 'APPROVED' | 'ASSIGNED' | 'COMPLETED' | 'ON_THE_WAY' | 'PENDING' | 'REJECTED';
export type FoodCategory = 'BAKERY' | 'COOKED_FOOD' | 'DAIRY' | 'FRUITS_AND_VEGGIES' | 'NON_VEG' | 'OTHERS' | 'PACKAGED_FOOD' | 'STAPLES' | 'VEG';

export type PickupRequest = {
  completedAt?: string | null;
  createdAt: string;
  deliveryImageUrl?: string | null;
  donation?: Donation;
  donationId: string;
  handoverPin?: string | null;
  id: string;
  message?: string | null;
  ngo?: Partial<SafeUser>;
  ngoId: string;
  pickedUpAt?: string | null;
  rider?: Partial<SafeUser> | null;
  riderId?: string | null;
  status: RequestStatus;
  step?: number;
};

export type Donation = {
  category: FoodCategory;
  city: string;
  createdAt: string;
  description?: string | null;
  donor?: Partial<SafeUser> & { donorType?: string | null };
  donorId: string;
  expiryTime: string;
  id: string;
  imageUrl?: string | null;
  isUrgent?: boolean;
  pickupEndTime: string;
  pickupLocation: string;
  pickupStartTime: string;
  quantity: number;
  requests?: PickupRequest[];
  status: DonationStatus;
  title: string;
  weight?: number | null;
};

export type NotificationItem = { createdAt: string; id: string; isRead: boolean; link?: string | null; message: string; title: string; type: string };
export type LeaderboardEntry = { imageUrl?: string | null; karma: number; name: string; role?: UserRole; userId: string };
export type AdminStats = {
  categoryBreakdown: Array<{ category: string; count: number }>;
  deliveryStats?: { activeRiders: number; assignedTasks: number; onTheWayTasks: number };
  donationStatuses: Record<string, number>;
  monthlyDonations: Array<{ count: number; month: string }>;
  recentDonations: Donation[];
  recentLogs: Array<{ action: string; createdAt: string; details?: string | null; id: string }>;
  stats: { pendingReports: number; pendingVerifications: number; totalDonations: number; totalRequests: number; totalUsers: number; totalWeightSaved: number };
  userRoles: Record<string, number>;
};
export type NgoStats = { activeRequests: PickupRequest[]; approvedRequests: number; availableDonations: Donation[]; completedRequests: number; pendingRequests: number; totalRequests: number; totalWeightCollected: number; userName: string };
export type DonationPayload = {
  category: FoodCategory;
  city: string;
  description?: string;
  expiryTime: string;
  imageUrl?: string;
  latitude?: number;
  longitude?: number;
  pickupEndTime: string;
  pickupLocation: string;
  pickupStartTime: string;
  pincode?: string;
  quantity: number;
  state?: string;
  title: string;
  weight?: number;
};

export type AuthContextValue = {
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  token: string | null;
  user: SafeUser | null;
};
