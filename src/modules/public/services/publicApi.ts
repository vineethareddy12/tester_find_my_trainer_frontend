import { apiClient } from '../../../shared/services/apiClient';
import { ApiSuccessResponse, PaginationMeta } from '../../../shared/types/api.types';

export type TrainingMode = 'ONLINE' | 'OFFLINE';
export type TrainingType = 'ONE_TO_ONE' | 'SMALL_BATCH' | 'GROUP' | 'CORPORATE';
export type PublicSortOption =
  | 'relevance'
  | 'experience_desc'
  | 'rating_desc'
  | 'price_asc'
  | 'price_desc';

export interface PublicSkillBadge {
  id: string;
  skillId: string;
  name: string;
  categoryId: string;
  categoryName: string;
  proficiencyLevel: string;
  yearsOfExperience: number;
  approvedDemoCount: number;
}

export interface PublicTrainerCardItem {
  id: string;
  fullName: string;
  headline: string | null;
  primaryExpertise: string | null;
  photoUrl: string | null;
  experienceYears: number;
  city: string | null;
  state: string | null;
  country: string | null;
  languages: string[];
  modes: TrainingMode[];
  trainingTypes: TrainingType[];
  offlineCities: string[];
  preferredLocations: string[];
  skills: PublicSkillBadge[];
  startingPrice: number | null;
  currency: string;
  rating: number | null;
  reviewCount: number;
  hasApprovedDemo: boolean;
  approvedDemoCount: number;
  minCapacity: number | null;
  maxCapacity: number | null;
}

export interface PublicDemoItem {
  id: string;
  title: string;
  description: string | null;
  videoUrl: string;
  mediaManaged?: boolean;
  durationSeconds: number | null;
  skillId: string;
  skillName: string;
  categoryId: string;
  categoryName: string;
  trainerId: string;
  trainerName: string;
  trainerHeadline: string | null;
  trainerPhotoUrl: string | null;
  createdAt: string;
}

export interface PublicOfferingItem {
  id: string;
  trainerSkillId: string;
  skillId: string;
  skillName: string;
  trainingMode: TrainingMode;
  trainingType: TrainingType;
  title: string;
  description: string | null;
  courseDurationValue: number;
  courseDurationUnit: string;
  totalSessions: number;
  price: number | null;
  currency: string;
  minBatchSize: number;
  maxBatchSize: number;
  hasApprovedDemo: boolean;
}

export interface PublicTrainerDetail extends PublicTrainerCardItem {
  bio: string | null;
  onlinePlatforms: string[];
  primaryTimeZone: string;
  primaryTimeZoneShort: string;
  travelAvailable: boolean;
  maxTravelDistanceKm: number | null;
  experiences: Array<{
    id: string;
    organization: string;
    roleTitle: string;
    startDate: string;
    endDate: string | null;
    isCurrent: boolean;
    description: string | null;
  }>;
  certifications: Array<{
    id: string;
    title: string;
    issuingOrganization: string;
    issueDate: string | null;
    expiryDate: string | null;
    credentialId: string | null;
    credentialUrl: string | null;
  }>;
  approvedDemos: PublicDemoItem[];
  offerings: PublicOfferingItem[];
  reviews: Array<{
    id: string;
    rating: number;
    title: string | null;
    comment: string | null;
    reviewerName: string;
    createdAt: string;
  }>;
}

export interface PublicSkillCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  skills: Array<{
    id: string;
    name: string;
    slug: string;
    trainerCount: number;
  }>;
}

export interface PublicTrainersQuery {
  q?: string;
  skillId?: string;
  categoryId?: string;
  applicantType?: 'INDIVIDUAL' | 'CORPORATE';
  trainingMode?: TrainingMode;
  trainingType?: TrainingType;
  minExperience?: number;
  maxExperience?: number;
  city?: string;
  language?: string;
  minBatchCapacity?: number;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  hasApprovedDemo?: boolean;
  sort?: PublicSortOption;
  page?: number;
  limit?: number;
}

export const publicApi = {
  async listTrainers(
    params: PublicTrainersQuery,
  ): Promise<{ items: PublicTrainerCardItem[]; meta: PaginationMeta }> {
    const res = await apiClient.get<ApiSuccessResponse<PublicTrainerCardItem[]>>('/public/trainers', {
      params,
    });
    return {
      items: res.data.data,
      meta: res.data.meta ?? { page: 1, limit: 12, total: res.data.data.length, totalPages: 1 },
    };
  },

  async getTrainerDetail(id: string): Promise<PublicTrainerDetail> {
    const res = await apiClient.get<ApiSuccessResponse<PublicTrainerDetail>>(`/public/trainers/${id}`);
    return res.data.data;
  },

  async listDemos(params: {
    skillId?: string;
    categoryId?: string;
    q?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: PublicDemoItem[]; meta: PaginationMeta }> {
    const res = await apiClient.get<ApiSuccessResponse<PublicDemoItem[]>>('/public/demos', {
      params,
    });
    return {
      items: res.data.data,
      meta: res.data.meta ?? { page: 1, limit: 12, total: res.data.data.length, totalPages: 1 },
    };
  },

  async listSkills(): Promise<PublicSkillCategory[]> {
    const res = await apiClient.get<ApiSuccessResponse<PublicSkillCategory[]>>('/public/skills');
    return res.data.data;
  },

  async submitContact(payload: {
    name: string;
    email: string;
    phone?: string;
    subject: string;
    message: string;
  }) {
    const res = await apiClient.post<ApiSuccessResponse<{ id: string }>>('/public/contact', payload);
    return res.data;
  },

  async submitTrainerInquiry(payload: {
    name: string;
    email: string;
    phone: string;
    trainerProfileId?: string;
    trainerName?: string;
    skillName?: string;
    offeringTitle?: string;
    preferredMode?: string;
    preferredDate?: string;
    trainingType?: 'INDIVIDUAL' | 'CORPORATE';
    learnersCount?: number;
    message?: string;
  }) {
    const res = await apiClient.post<ApiSuccessResponse<{ id: string; trainerName: string | null }>>(
      '/public/trainer-inquiry',
      payload,
    );
    return res.data;
  },
};
