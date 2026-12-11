import { apiClient } from '../../../shared/services/apiClient';
import { ApiSuccessResponse, PaginationMeta } from '../../../shared/types/api.types';

export type BookingStatus =
  | 'REQUESTED'
  | 'UNDER_ADMIN_REVIEW'
  | 'ASSIGNED_TO_TRAINER'
  | 'ACCEPTED_BY_TRAINER'
  | 'REJECTED_BY_TRAINER'
  | 'ALTERNATIVE_TRAINER_ASSIGNED'
  | 'RESCHEDULE_REQUESTED'
  | 'PENDING_ADMIN_CONFIRMATION'
  | 'CONFIRMED'
  | 'CANCELLED'
  | 'COMPLETED';

export type AdminBookingQueueKey =
  | 'ALL'
  | 'NEW_REQUESTS'
  | 'UNDER_ADMIN_REVIEW'
  | 'ASSIGNED_TO_TRAINERS'
  | 'AWAITING_TRAINER_RESPONSE'
  | 'TRAINER_ACCEPTED'
  | 'TRAINER_REJECTED'
  | 'ALTERNATIVE_TRAINER_ASSIGNMENT'
  | 'PENDING_ADMIN_CONFIRMATION'
  | 'CONFIRMED'
  | 'RESCHEDULE_REQUESTS'
  | 'CANCELLED'
  | 'COMPLETED';

export interface ScheduleProposalDto {
  id: string;
  trainerId: string;
  date: string;
  startTime: string;
  endTime: string;
  timeZone: string;
  applicantFee?: number;
  applicantCurrency?: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'STALE';
}

export interface TrainerOccupiedScheduleDto {
  trainerId: string;
  date: string;
  timeZone: string;
  occupied: Array<{ startTime: string; endTime: string; kind: 'BOOKING' | 'BLOCKED' }>;
}

export interface BookingSummaryDto {
  id: string;
  bookingNumber: string;
  status: BookingStatus;
  applicantId: string;
  applicantName: string;
  applicantEmail: string;
  requestedTrainerId: string;
  requestedTrainerName: string;
  assignedTrainerId: string | null;
  assignedTrainerName: string | null;
  skillName: string;
  offeringTitle: string | null;
  trainingMode: 'ONLINE' | 'OFFLINE';
  trainingType: 'ONE_TO_ONE' | 'SMALL_BATCH' | 'GROUP' | 'CORPORATE';
  learnersCount: number;
  preferredDate: string | null;
  preferredStartTime: string | null;
  preferredEndTime: string | null;
  coordinationMode?: boolean;
  confirmedDate: string | null;
  confirmedStartTime: string | null;
  confirmedEndTime: string | null;
  timeZone: string;
  meetingLinkOrVenue: string | null;
  requiresReplacementApproval: boolean;
  replacementApprovedByApplicant: boolean | null;
  adminQuotedFee: number | null;
  adminQuotedCurrency: string | null;
  trainerPayoutFee: number | null;
  trainerPayoutCurrency: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingMessageDto {
  id: string;
  bookingId: string;
  senderRole: 'ADMIN' | 'TRAINER' | 'APPLICANT';
  senderLabel: string;
  channel: 'APPLICANT_ADMIN' | 'TRAINER_ADMIN';
  body: string;
  relayedFromId: string | null;
  createdAt: string;
}

export interface AdminBookingMessagesDto {
  applicantChannel: BookingMessageDto[];
  trainerChannel: BookingMessageDto[];
}

export interface BookingDetailDto extends BookingSummaryDto {
  confirmedSessionEndsAt: string | null;
  guestBooking?: boolean;
  scheduleProposal?: ScheduleProposalDto | null;
  learningGoals: string | null;
  applicantNotes: string | null;
  adminNotes: string | null;
  cancellationReason: string | null;
  rescheduleRequestedDate: string | null;
  rescheduleRequestedStart: string | null;
  rescheduleRequestedEnd: string | null;
  rescheduleReason: string | null;
  availabilitySlotId: string | null;
  trainingOfferingId: string | null;
  offeringPrice: number | null;
  offeringCurrency: string | null;
  confirmation: {
    id: string;
    confirmedDate: string;
    confirmedStartTime: string;
    confirmedEndTime: string;
    timeZone: string;
    meetingLinkOrVenue: string | null;
    finalFee: number;
    currency: string;
    confirmedAt: string;
  } | null;
  assignments: Array<{
    id: string;
    trainerProfileId: string;
    trainerName: string;
    isAlternative: boolean;
    status: string;
    notes: string | null;
    assignedAt: string;
    respondedAt: string | null;
  }>;
  responses: Array<{
    id: string;
    trainerProfileId: string;
    trainerName: string;
    decision: string;
    reason: string | null;
    suggestedDatesJson: Array<{ date: string; startTime: string; endTime: string }> | null;
    remarksForAdmin: string | null;
    createdAt: string;
  }>;
  statusHistory: Array<{
    id: string;
    actorUserId: string;
    actorName: string;
    actorRole: string;
    fromStatus: BookingStatus | null;
    toStatus: BookingStatus;
    reason: string | null;
    metadata: unknown;
    createdAt: string;
  }>;
}

export const bookingsApi = {
  // Applicant
  async createRequest(payload: {
    trainerId: string;
    trainerSkillId: string;
    trainingOfferingId?: string;
    availabilitySlotId?: string;
    trainingMode: 'ONLINE' | 'OFFLINE';
    trainingType: 'ONE_TO_ONE' | 'SMALL_BATCH' | 'GROUP' | 'CORPORATE';
    learnersCount: number;
    preferredDate?: string;
    preferredStartTime?: string;
    preferredEndTime?: string;
    timeZone: string;
    learningGoals?: string;
    applicantNotes?: string;
  }): Promise<BookingDetailDto> {
    const res = await apiClient.post<ApiSuccessResponse<BookingDetailDto>>('/bookings/requests', payload);
    return res.data.data;
  },

  async listMyBookings(params: {
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: BookingSummaryDto[]; meta: PaginationMeta }> {
    const res = await apiClient.get<ApiSuccessResponse<BookingSummaryDto[]>>('/bookings/my', { params });
    return {
      items: res.data.data,
      meta: res.data.meta ?? { page: 1, limit: 15, total: res.data.data.length, totalPages: 1 },
    };
  },

  async getMyBookingDetail(id: string): Promise<BookingDetailDto> {
    const res = await apiClient.get<ApiSuccessResponse<BookingDetailDto>>(`/bookings/${id}`);
    return res.data.data;
  },

  async cancelMyBooking(id: string, reason: string): Promise<BookingDetailDto> {
    const res = await apiClient.post<ApiSuccessResponse<BookingDetailDto>>(`/bookings/${id}/cancel`, { reason });
    return res.data.data;
  },

  async replacementDecision(id: string, approved: boolean, remarks?: string): Promise<BookingDetailDto> {
    const res = await apiClient.post<ApiSuccessResponse<BookingDetailDto>>(`/bookings/${id}/replacement-decision`, {
      approved,
      remarks,
    });
    return res.data.data;
  },

  async decideScheduleProposal(id: string, payload: { proposalId: string; accepted: boolean }): Promise<BookingDetailDto> {
    const res = await apiClient.post<ApiSuccessResponse<BookingDetailDto>>(
      `/bookings/${id}/schedule-proposal/decision`,
      payload,
    );
    return res.data.data;
  },

  async requestReschedule(
    id: string,
    payload: { preferredDate: string; preferredStartTime: string; preferredEndTime: string; reason: string },
  ): Promise<BookingDetailDto> {
    const res = await apiClient.post<ApiSuccessResponse<BookingDetailDto>>(`/bookings/${id}/reschedule-request`, payload);
    return res.data.data;
  },

  // Admin
  async adminListBookings(params: {
    queue?: AdminBookingQueueKey;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: BookingSummaryDto[]; meta: PaginationMeta }> {
    const res = await apiClient.get<ApiSuccessResponse<BookingSummaryDto[]>>('/admin/bookings', { params });
    return {
      items: res.data.data,
      meta: res.data.meta ?? { page: 1, limit: 15, total: res.data.data.length, totalPages: 1 },
    };
  },

  async adminGetBookingDetail(id: string): Promise<BookingDetailDto> {
    const res = await apiClient.get<ApiSuccessResponse<BookingDetailDto>>(`/admin/bookings/${id}`);
    return res.data.data;
  },

  async adminReviewBooking(id: string, adminNotes?: string): Promise<BookingDetailDto> {
    const res = await apiClient.post<ApiSuccessResponse<BookingDetailDto>>(`/admin/bookings/${id}/review`, { adminNotes });
    return res.data.data;
  },

  async adminAssignTrainer(id: string, payload: { trainerId?: string; notes?: string }): Promise<BookingDetailDto> {
    const res = await apiClient.post<ApiSuccessResponse<BookingDetailDto>>(`/admin/bookings/${id}/assign`, payload);
    return res.data.data;
  },

  async adminReassignAlternative(
    id: string,
    payload: { trainerId: string; requiresApplicantApproval: boolean; notes: string },
  ): Promise<BookingDetailDto> {
    const res = await apiClient.post<ApiSuccessResponse<BookingDetailDto>>(`/admin/bookings/${id}/reassign`, payload);
    return res.data.data;
  },

  async adminListAllotmentCandidates(id: string): Promise<Array<{ id: string; fullName: string }>> {
    const res = await apiClient.get<ApiSuccessResponse<Array<{ id: string; fullName: string }>>>(
      `/admin/bookings/${id}/allotment-candidates`,
    );
    return res.data.data;
  },

  async adminGetOccupiedSchedule(id: string, params: { date: string; trainerId?: string }): Promise<TrainerOccupiedScheduleDto> {
    const res = await apiClient.get<ApiSuccessResponse<TrainerOccupiedScheduleDto>>(
      `/admin/bookings/${id}/occupied-schedule`,
      { params },
    );
    return res.data.data;
  },

  async adminSendScheduleProposal(id: string, payload: { date: string; startTime: string; endTime: string }): Promise<BookingDetailDto> {
    const res = await apiClient.post<ApiSuccessResponse<BookingDetailDto>>(
      `/admin/bookings/${id}/schedule-proposal`,
      payload,
    );
    return res.data.data;
  },

  async adminConfirmBooking(
    id: string,
    payload: {
      confirmedDate?: string;
      confirmedStartTime?: string;
      confirmedEndTime?: string;
      availabilitySlotId?: string;
      meetingLinkOrVenue?: string;
      finalFee?: number;
      currency?: string;
      trainerPayoutFee?: number;
      trainerPayoutCurrency?: string;
      adminNotes?: string;
    },
  ): Promise<BookingDetailDto> {
    const res = await apiClient.post<ApiSuccessResponse<BookingDetailDto>>(`/admin/bookings/${id}/confirm`, payload);
    return res.data.data;
  },

  async adminCompleteBooking(id: string, adminNotes?: string): Promise<BookingDetailDto> {
    const res = await apiClient.post<ApiSuccessResponse<BookingDetailDto>>(`/admin/bookings/${id}/complete`, { adminNotes });
    return res.data.data;
  },

  async adminCancelBooking(id: string, reason: string): Promise<BookingDetailDto> {
    const res = await apiClient.post<ApiSuccessResponse<BookingDetailDto>>(`/admin/bookings/${id}/cancel`, { reason });
    return res.data.data;
  },

  async adminDecideReschedule(
    id: string,
    payload: { approved: boolean; meetingLinkOrVenue?: string; reason?: string },
  ): Promise<BookingDetailDto> {
    const res = await apiClient.post<ApiSuccessResponse<BookingDetailDto>>(
      `/admin/bookings/${id}/reschedule-decision`,
      payload,
    );
    return res.data.data;
  },

  async adminUpdatePricing(
    id: string,
    payload: {
      finalFee: number;
      currency: string;
      trainerPayoutFee?: number;
      trainerPayoutCurrency?: string;
      notes?: string;
    },
  ): Promise<BookingDetailDto> {
    const res = await apiClient.patch<ApiSuccessResponse<BookingDetailDto>>(
      `/admin/bookings/${id}/pricing`,
      payload,
    );
    return res.data.data;
  },

  async listApplicantMessages(id: string): Promise<BookingMessageDto[]> {
    const res = await apiClient.get<ApiSuccessResponse<BookingMessageDto[]>>(`/bookings/${id}/messages`);
    return res.data.data;
  },

  async sendApplicantMessage(id: string, body: string): Promise<BookingMessageDto> {
    const res = await apiClient.post<ApiSuccessResponse<BookingMessageDto>>(`/bookings/${id}/messages`, {
      body,
    });
    return res.data.data;
  },

  async listTrainerMessages(id: string): Promise<BookingMessageDto[]> {
    const res = await apiClient.get<ApiSuccessResponse<BookingMessageDto[]>>(
      `/trainer/bookings/${id}/messages`,
    );
    return res.data.data;
  },

  async sendTrainerMessage(id: string, body: string): Promise<BookingMessageDto> {
    const res = await apiClient.post<ApiSuccessResponse<BookingMessageDto>>(
      `/trainer/bookings/${id}/messages`,
      { body },
    );
    return res.data.data;
  },

  async adminListMessages(id: string): Promise<AdminBookingMessagesDto> {
    const res = await apiClient.get<ApiSuccessResponse<AdminBookingMessagesDto>>(
      `/admin/bookings/${id}/messages`,
    );
    return res.data.data;
  },

  async adminSendMessage(
    id: string,
    payload: { channel: 'APPLICANT_ADMIN' | 'TRAINER_ADMIN'; body: string },
  ): Promise<BookingMessageDto> {
    const res = await apiClient.post<ApiSuccessResponse<BookingMessageDto>>(
      `/admin/bookings/${id}/messages`,
      payload,
    );
    return res.data.data;
  },

  async adminRelayMessage(
    id: string,
    payload: {
      sourceMessageId?: string;
      targetChannel: 'APPLICANT_ADMIN' | 'TRAINER_ADMIN';
      body: string;
    },
  ): Promise<BookingMessageDto> {
    const res = await apiClient.post<ApiSuccessResponse<BookingMessageDto>>(
      `/admin/bookings/${id}/messages/relay`,
      payload,
    );
    return res.data.data;
  },

  // Trainer
  async trainerListBookings(params: {
    tab?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: BookingSummaryDto[]; meta: PaginationMeta }> {
    const res = await apiClient.get<ApiSuccessResponse<BookingSummaryDto[]>>('/trainer/bookings/assigned', {
      params,
    });
    return {
      items: res.data.data,
      meta: res.data.meta ?? { page: 1, limit: 15, total: res.data.data.length, totalPages: 1 },
    };
  },

  async trainerGetBookingDetail(id: string): Promise<BookingDetailDto> {
    const res = await apiClient.get<ApiSuccessResponse<BookingDetailDto>>(`/trainer/bookings/${id}`);
    return res.data.data;
  },

  async trainerRespond(
    id: string,
    payload: {
      decision: 'ACCEPT' | 'REJECT' | 'SUGGEST_ALTERNATIVE_TIMING';
      reason?: string;
      remarksForAdmin?: string;
      suggestedSlots?: Array<{ date: string; startTime: string; endTime: string }>;
    },
  ): Promise<BookingDetailDto> {
    const res = await apiClient.post<ApiSuccessResponse<BookingDetailDto>>(`/trainer/bookings/${id}/respond`, payload);
    return res.data.data;
  },

  async trainerListSessions(params: {
    tab?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: BookingSummaryDto[]; meta: PaginationMeta }> {
    const res = await apiClient.get<ApiSuccessResponse<BookingSummaryDto[]>>('/trainer/sessions', { params });
    return {
      items: res.data.data,
      meta: res.data.meta ?? { page: 1, limit: 15, total: res.data.data.length, totalPages: 1 },
    };
  },
};
