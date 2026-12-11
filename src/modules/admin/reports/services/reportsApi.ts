import { apiClient } from '../../../../shared/services/apiClient';
import { ApiSuccessResponse, PaginationMeta } from '../../../../shared/types/api.types';

export interface ReportsKpiDto {
  totalTrainers: number;
  publishedTrainers: number;
  pendingTrainerApprovals: number;
  pendingDemoReviews: number;
  totalApplicants: number;
  studentApplicants: number;
  corporateApplicants: number;
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  completedBookings: number;
  cancelledOrRejectedBookings: number;
  averageTurnaroundHours: number;
  repeatApplicantRatePct: number;
  totalCorporateRequests: number;
  confirmedCorporateBookings: number;
  pendingReviewsModeration: number;
  paymentGateway: {
    provider: string;
    configured: boolean;
    mode: 'live_gateway' | 'manual_invoicing';
    message: string;
  };
}

export interface ChartCountItemDto {
  label: string;
  count: number;
}

export interface TopTrainerReportDto {
  id: string;
  fullName: string;
  averageRating: number | null;
  reviewCount: number;
  completedSessions: number;
  confirmedSessions: number;
  isPublished: boolean;
}

export interface RecentActivityItemDto {
  id: string;
  action: string;
  targetEntity: string;
  actorName: string;
  createdAt: string;
}

export interface AdminReportsSummaryDto {
  kpis: ReportsKpiDto;
  bookingPayments: Array<{ currency: string; booked: string; received: string; outstanding: string }>;
  bookingStatusDistribution: ChartCountItemDto[];
  modeDistribution: ChartCountItemDto[];
  skillDemand: ChartCountItemDto[];
  monthlyBookingTrends: ChartCountItemDto[];
  topTrainers: TopTrainerReportDto[];
  recentActivity: RecentActivityItemDto[];
}

export interface NotificationTemplateDto {
  id: string;
  key: string;
  name: string;
  channel: string;
  subjectTemplate: string;
  bodyTemplate: string;
  placeholders: string[];
  isActive: boolean;
  updatedAt: string;
}

export interface EmailDeliveryLogDto {
  id: string;
  recipientEmail: string;
  subject: string;
  provider: string;
  status: string;
  templateKey: string | null;
  errorMessage: string | null;
  createdAt: string;
}

export const reportsApi = {
  async getSummary(months = 6) {
    const res = await apiClient.get<ApiSuccessResponse<AdminReportsSummaryDto>>(
      '/admin/reports/summary',
      { params: { months } },
    );
    return res.data.data;
  },

  async downloadCsv(type: 'bookings' | 'trainers' | 'applicants' | 'skills' | 'corporate') {
    const res = await apiClient.get<Blob>('/admin/reports/export', {
      params: { type },
      responseType: 'blob',
    });
    const url = URL.createObjectURL(res.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${type}-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },

  async listNotificationTemplates() {
    const res = await apiClient.get<ApiSuccessResponse<NotificationTemplateDto[]>>(
      '/admin/notifications/templates',
    );
    return res.data.data;
  },

  async updateNotificationTemplate(
    id: string,
    payload: { subjectTemplate: string; bodyTemplate: string; isActive?: boolean },
  ) {
    const res = await apiClient.patch<ApiSuccessResponse<NotificationTemplateDto>>(
      `/admin/notifications/templates/${id}`,
      payload,
    );
    return res.data.data;
  },

  async listEmailLogs(params: { page?: number; limit?: number; status?: string }) {
    const res = await apiClient.get<ApiSuccessResponse<EmailDeliveryLogDto[]>>(
      '/admin/notifications/email-logs',
      { params },
    );
    return { items: res.data.data, meta: res.data.meta as PaginationMeta | undefined };
  },
};
