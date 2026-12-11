export type RoleCode = 'ADMIN' | 'TRAINER' | 'APPLICANT';

export type UserStatus = 'PENDING_VERIFICATION' | 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  status: UserStatus;
  emailVerifiedAt: string | null;
  roles: RoleCode[];
  roleName?: string;
  permissions: string[];
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  role: 'TRAINER' | 'APPLICANT';
  city?: string;
  primaryExpertise?: string;
  applicantType?: 'INDIVIDUAL' | 'CORPORATE';
}
