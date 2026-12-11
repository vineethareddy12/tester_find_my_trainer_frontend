import { apiClient } from '../../../shared/services/apiClient';
import { ApiSuccessResponse, PaginationMeta } from '../../../shared/types/api.types';

export type ApplicantType = 'INDIVIDUAL' | 'CORPORATE';
export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
export type TrainingMode = 'ONLINE' | 'OFFLINE';

export interface ApplicantProfileDto {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: UserStatus;
  applicantType: ApplicantType;
  city: string | null;
  state: string | null;
  country: string | null;
  organizationName: string | null;
  educationOrRole: string | null;
  preferredMode: TrainingMode | null;
  bio: string | null;
  learningGoals: string | null;
  profileCompletionPct: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminApplicantDetailDto extends ApplicantProfileDto {
  bookingSummary: {
    totalRequests: number;
    pendingRequests: number;
    confirmedBookings: number;
    note: string;
  };
}

export const applicantApi = {
  async getMyProfile(): Promise<ApplicantProfileDto> {
    const res = await apiClient.get<ApiSuccessResponse<ApplicantProfileDto>>('/applicants/me/profile');
    return res.data.data;
  },

  async updateMyProfile(payload: Partial<Omit<ApplicantProfileDto, 'id' | 'userId' | 'email' | 'status' | 'profileCompletionPct' | 'createdAt' | 'updatedAt'>>): Promise<ApplicantProfileDto> {
    const res = await apiClient.patch<ApiSuccessResponse<ApplicantProfileDto>>('/applicants/me/profile', payload);
    return res.data.data;
  },

  async adminListApplicants(params: {
    page?: number;
    limit?: number;
    search?: string;
    applicantType?: ApplicantType;
    status?: UserStatus;
  }): Promise<{ items: ApplicantProfileDto[]; meta: PaginationMeta }> {
    const res = await apiClient.get<ApiSuccessResponse<ApplicantProfileDto[]>>('/admin/applicants', {
      params,
    });
    return {
      items: res.data.data,
      meta: res.data.meta ?? { page: 1, limit: 10, total: res.data.data.length, totalPages: 1 },
    };
  },

  async adminGetApplicantDetail(id: string): Promise<AdminApplicantDetailDto> {
    const res = await apiClient.get<ApiSuccessResponse<AdminApplicantDetailDto>>(`/admin/applicants/${id}`);
    return res.data.data;
  },

  async adminUpdateApplicantStatus(
    id: string,
    payload: { status: 'ACTIVE' | 'SUSPENDED'; reason?: string },
  ): Promise<AdminApplicantDetailDto> {
    const res = await apiClient.patch<ApiSuccessResponse<AdminApplicantDetailDto>>(
      `/admin/applicants/${id}/status`,
      payload,
    );
    return res.data.data;
  },
};
