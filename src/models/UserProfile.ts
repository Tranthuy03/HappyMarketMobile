export type UserProfile = {
  userId: number;
  fullName: string | null;
  gender: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  username: string | null;
  roleId: number;
  roleName: string | null;
  loyaltyPoint: number | null;
  registerDate: string | null;
  status: string;
  createdAt?: string;
  updatedAt?: string | null;
};