import { apiClient } from '../../../shared/services/apiClient';
import { ApiSuccessResponse, PaginationMeta } from '../../../shared/types/api.types';

export type CorporateDeliveryMode = 'ONLINE' | 'ONSITE' | 'HYBRID';

export type CorporateRequestStatus =
  | 'SUBMITTED'
  | 'SHORTLISTING'
  | 'QUOTED'
  | 'PROPOSAL_ACCEPTED'
  | 'PROPOSAL_DECLINED'
  | 'BOOKING_CONFIRMED'
  | 'CANCELLED';

export type CorporateShortlistStatus =
  | 'SHORTLISTED'
  | 'INQUIRY_SENT'
  | 'TRAINER_AVAILABLE'
  | 'TRAINER_DECLINED'
  | 'SELECTED';

export type CorporateQuotationStatus = 'DRAFT' | 'SENT' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED';

export interface QuotationLineItem {
  label: string;
  description?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface CorporateClientDto {
  id: string;
  companyName: string;
  contactPersonName: string;
  contactEmail: string;
  contactPhone: string;
  billingAddress: string | null;
  gstOrTaxId: string | null;
  createdAt: string;
  requestCount?: number;
}

export interface CorporateShortlistDto {
  id: string;
  corporateRequestId: string;
  trainerProfileId: string;
  trainerName: string;
  trainerEmail?: string;
  trainerHeadline?: string | null;
  trainerCity?: string | null;
  status: CorporateShortlistStatus;
  inquiryNotes: string | null;
  trainerResponseNote: string | null;
  trainerProposedFee: number | null;
  currency: string;
  respondedAt: string | null;
  createdAt: string;
}

export interface CorporateQuotationDto {
  id: string;
  quotationNumber: string;
  corporateRequestId: string;
  version: number;
  title: string;
  lineItems: QuotationLineItem[];
  subtotalAmount: number;
  taxAmount: number;
  totalAmount: number;
  currency: string;
  validUntil: string;
  termsAndConditions: string | null;
  status: CorporateQuotationStatus;
  createdByName: string;
  sentAt: string;
  decidedAt: string | null;
  decisionRemarks: string | null;
}

export interface CorporateRequestSummaryDto {
  id: string;
  referenceCode: string;
  companyName: string;
  contactPersonName: string;
  contactEmail: string;
  contactPhone: string;
  technologyScope: string;
  participantCount: number;
  deliveryMode: CorporateDeliveryMode;
  preferredStartDate: string;
  preferredEndDate: string | null;
  preferredStartTime: string;
  preferredEndTime: string;
  applicantTimezone: string;
  durationHours: number | null;
  durationDays: number | null;
  locationCity: string | null;
  status: CorporateRequestStatus;
  selectedTrainerProfileId: string | null;
  selectedTrainerName: string | null;
  bookingId: string | null;
  bookingNumber: string | null;
  shortlistCount: number;
  quotationCount: number;
  latestQuotation: CorporateQuotationDto | null;
  createdAt: string;
  updatedAt: string;
}

export interface CorporateRequestDetailDto extends CorporateRequestSummaryDto {
  corporateClient: CorporateClientDto;
  trainingObjectives: string | null;
  locationVenue: string | null;
  adminNotes: string | null;
  shortlists: CorporateShortlistDto[];
  quotations: CorporateQuotationDto[];
}

export interface TrainerCorporateInquiryDto {
  shortlistId: string;
  corporateRequestId: string;
  referenceCode: string;
  organizationSectorLabel: string;
  technologyScope: string;
  trainingObjectives: string | null;
  participantCount: number;
  deliveryMode: CorporateDeliveryMode;
  preferredStartDate: string;
  preferredEndDate: string | null;
  preferredStartTime: string;
  preferredEndTime: string;
  applicantTimezone: string;
  durationHours: number | null;
  durationDays: number | null;
  locationCity: string | null;
  requestStatus: CorporateRequestStatus;
  shortlistStatus: CorporateShortlistStatus;
  inquiryNotes: string | null;
  trainerResponseNote: string | null;
  trainerProposedFee: number | null;
  currency: string;
  respondedAt: string | null;
  createdAt: string;
}

export interface CreateCorporateRequestPayload {
  companyName: string;
  contactPersonName: string;
  contactEmail: string;
  contactPhone: string;
  billingAddress?: string;
  gstOrTaxId?: string;
  technologyScope: string;
  trainingObjectives?: string;
  participantCount: number;
  deliveryMode: CorporateDeliveryMode;
  preferredStartDate: string;
  preferredEndDate?: string;
  preferredStartTime: string;
  preferredEndTime: string;
  applicantTimezone: string;
  durationHours?: number;
  durationDays?: number;
  locationCity?: string;
  locationVenue?: string;
}

export interface CreateQuotationPayload {
  title: string;
  lineItems: Array<{
    label: string;
    description?: string;
    quantity: number;
    unitPrice: number;
  }>;
  taxAmount: number;
  currency: string;
  validUntil: string;
  termsAndConditions?: string;
}

export interface PaginatedResult<T> {
  items: T[];
  meta?: PaginationMeta;
}

export const CORPORATE_STATUS_LABELS: Record<
  CorporateRequestStatus,
  { label: string; variant: 'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'brand' }
> = {
  SUBMITTED: { label: 'Submitted', variant: 'info' },
  SHORTLISTING: { label: 'Trainer Shortlisting', variant: 'brand' },
  QUOTED: { label: 'Quotation Sent', variant: 'warning' },
  PROPOSAL_ACCEPTED: { label: 'Proposal Accepted', variant: 'success' },
  PROPOSAL_DECLINED: { label: 'Proposal Declined', variant: 'danger' },
  BOOKING_CONFIRMED: { label: 'Booking Confirmed', variant: 'success' },
  CANCELLED: { label: 'Cancelled', variant: 'neutral' },
};

export const SHORTLIST_STATUS_LABELS: Record<
  CorporateShortlistStatus,
  { label: string; variant: 'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'brand' }
> = {
  SHORTLISTED: { label: 'Shortlisted', variant: 'info' },
  INQUIRY_SENT: { label: 'Inquiry Sent', variant: 'warning' },
  TRAINER_AVAILABLE: { label: 'Trainer Available', variant: 'success' },
  TRAINER_DECLINED: { label: 'Declined', variant: 'danger' },
  SELECTED: { label: 'Finalized Trainer', variant: 'brand' },
};

export const QUOTATION_STATUS_LABELS: Record<
  CorporateQuotationStatus,
  { label: string; variant: 'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'brand' }
> = {
  DRAFT: { label: 'Draft', variant: 'neutral' },
  SENT: { label: 'Awaiting Review', variant: 'warning' },
  ACCEPTED: { label: 'Accepted', variant: 'success' },
  DECLINED: { label: 'Declined', variant: 'danger' },
  EXPIRED: { label: 'Superseded', variant: 'neutral' },
};

export const corporateApi = {
  // Applicant Corporate Endpoints
  async createRequest(payload: CreateCorporateRequestPayload) {
    const res = await apiClient.post<ApiSuccessResponse<CorporateRequestDetailDto>>(
      '/corporate/requests',
      payload,
    );
    return res.data.data;
  },

  async listApplicantRequests(params: { page?: number; limit?: number; status?: string; search?: string }) {
    const res = await apiClient.get<ApiSuccessResponse<CorporateRequestSummaryDto[]>>(
      '/corporate/requests',
      { params },
    );
    return { items: res.data.data, meta: res.data.meta } satisfies PaginatedResult<CorporateRequestSummaryDto>;
  },

  async getApplicantRequestDetail(id: string) {
    const res = await apiClient.get<ApiSuccessResponse<CorporateRequestDetailDto>>(
      `/corporate/requests/${id}`,
    );
    return res.data.data;
  },

  async decideQuotation(quoteId: string, payload: { decision: 'ACCEPT' | 'DECLINE'; remarks?: string }) {
    const res = await apiClient.post<ApiSuccessResponse<CorporateQuotationDto>>(
      `/corporate/quotations/${quoteId}/decision`,
      payload,
    );
    return res.data.data;
  },

  // Trainer Corporate Inquiry Endpoints
  async listTrainerInquiries(params: { page?: number; limit?: number; status?: string }) {
    const res = await apiClient.get<ApiSuccessResponse<TrainerCorporateInquiryDto[]>>(
      '/trainer/corporate-inquiries',
      { params },
    );
    return { items: res.data.data, meta: res.data.meta } satisfies PaginatedResult<TrainerCorporateInquiryDto>;
  },

  async respondToTrainerInquiry(
    id: string,
    payload: { available: boolean; trainerProposedFee?: number; currency?: string; responseNote?: string },
  ) {
    const res = await apiClient.post<ApiSuccessResponse<TrainerCorporateInquiryDto>>(
      `/trainer/corporate-inquiries/${id}/respond`,
      payload,
    );
    return res.data.data;
  },

  // Admin Corporate Governance Endpoints
  async adminListOrganizations(params: { page?: number; limit?: number; search?: string }) {
    const res = await apiClient.get<ApiSuccessResponse<CorporateClientDto[]>>(
      '/admin/corporate/organizations',
      { params },
    );
    return { items: res.data.data, meta: res.data.meta } satisfies PaginatedResult<CorporateClientDto>;
  },

  async adminListRequests(params: { page?: number; limit?: number; status?: string; search?: string }) {
    const res = await apiClient.get<ApiSuccessResponse<CorporateRequestSummaryDto[]>>(
      '/admin/corporate/requests',
      { params },
    );
    return { items: res.data.data, meta: res.data.meta } satisfies PaginatedResult<CorporateRequestSummaryDto>;
  },

  async adminGetRequestDetail(id: string) {
    const res = await apiClient.get<ApiSuccessResponse<CorporateRequestDetailDto>>(
      `/admin/corporate/requests/${id}`,
    );
    return res.data.data;
  },

  async adminShortlistTrainers(
    id: string,
    payload: { trainerProfileIds: string[]; inquiryNotes?: string },
  ) {
    const res = await apiClient.post<ApiSuccessResponse<CorporateShortlistDto[]>>(
      `/admin/corporate/requests/${id}/shortlist`,
      payload,
    );
    return res.data.data;
  },

  async adminSendQuotation(id: string, payload: CreateQuotationPayload) {
    const res = await apiClient.post<ApiSuccessResponse<CorporateQuotationDto>>(
      `/admin/corporate/requests/${id}/quotations`,
      payload,
    );
    return res.data.data;
  },

  async adminFinalizeBooking(
    id: string,
    payload: {
      trainerProfileId: string;
      confirmedStartDate?: string;
      confirmedStartTime?: string;
      confirmedEndTime?: string;
      meetingLinkOrVenue?: string;
      trainerPayoutFee?: number;
      trainerPayoutCurrency?: string;
      adminNotes?: string;
    },
  ) {
    const res = await apiClient.post<ApiSuccessResponse<CorporateRequestDetailDto>>(
      `/admin/corporate/requests/${id}/finalize`,
      payload,
    );
    return res.data.data;
  },
};
