import { apiClient } from '../../../shared/services/apiClient';
import { ApiSuccessResponse, PaginationMeta } from '../../../shared/types/api.types';

export type ReviewModerationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'HIDDEN';

export interface EligibleReviewBookingDto {
  bookingId: string;
  bookingNumber: string;
  trainerProfileId: string;
  trainerName: string;
  skillName: string;
  completedDate: string;
  trainingMode: string;
}

export interface TrainerReviewDto {
  id: string;
  bookingId: string | null;
  bookingNumber: string | null;
  trainerProfileId: string;
  trainerName: string;
  applicantUserId: string;
  applicantName: string;
  rating: number;
  title: string | null;
  comment: string | null;
  status: ReviewModerationStatus;
  isApproved: boolean;
  isReported: boolean;
  reportReason: string | null;
  moderationNotes: string | null;
  moderatedAt: string | null;
  createdAt: string;
}

export const REVIEW_STATUS_BADGE: Record<
  ReviewModerationStatus,
  { label: string; variant: 'warning' | 'success' | 'danger' | 'neutral' }
> = {
  PENDING: { label: 'Pending Moderation', variant: 'warning' },
  APPROVED: { label: 'Published', variant: 'success' },
  REJECTED: { label: 'Rejected', variant: 'danger' },
  HIDDEN: { label: 'Hidden', variant: 'neutral' },
};

export const reviewsApi = {
  async listEligibleBookings() {
    const res = await apiClient.get<ApiSuccessResponse<EligibleReviewBookingDto[]>>(
      '/reviews/eligible-bookings',
    );
    return res.data.data;
  },

  async listMyReviews() {
    const res = await apiClient.get<ApiSuccessResponse<TrainerReviewDto[]>>('/reviews/my');
    return res.data.data;
  },

  async submitReview(payload: {
    bookingId: string;
    rating: number;
    title?: string;
    comment?: string;
  }) {
    const res = await apiClient.post<ApiSuccessResponse<TrainerReviewDto>>('/reviews', payload);
    return res.data.data;
  },

  async adminListReviews(params: { page?: number; limit?: number; tab?: string }) {
    const res = await apiClient.get<ApiSuccessResponse<TrainerReviewDto[]>>('/admin/reviews', {
      params,
    });
    return { items: res.data.data, meta: res.data.meta as PaginationMeta | undefined };
  },

  async adminModerateReview(
    id: string,
    payload: { action: 'APPROVE' | 'REJECT' | 'HIDE' | 'DISMISS_REPORT'; moderationNotes?: string },
  ) {
    const res = await apiClient.patch<ApiSuccessResponse<TrainerReviewDto>>(
      `/admin/reviews/${id}/moderate`,
      payload,
    );
    return res.data.data;
  },
};
