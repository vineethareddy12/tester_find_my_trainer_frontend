import { apiClient } from '../../../shared/services/apiClient';

export interface CurriculumModule {
  moduleTitle: string;
  duration?: string;
  topics: string[];
}

export interface Workshop {
  id: string;
  title: string;
  slug: string;
  category: string;
  shortDescription: string;
  fullDescription: string | null;
  mode: string;
  duration: string;
  fee: number | null;
  currency: string;
  upcomingDate: string | null;
  locationOrPlatform: string | null;
  curriculumJson: CurriculumModule[] | null;
  curriculumFileId: string | null;
  curriculumPdfUrl: string | null;
  isPublished: boolean;
  displayOrder: number;
  _count?: { inquiries: number };
}

export interface WorkshopInquiry {
  id: string;
  workshopId: string;
  name: string;
  email: string;
  phone: string;
  organization: string | null;
  participantsCount: number;
  message: string | null;
  status: string;
  adminNotes: string | null;
  createdAt: string;
  workshop: { id: string; title: string; slug: string };
}

export const workshopsApi = {
  async listPublic(params?: { search?: string; category?: string; mode?: string; upcomingOnly?: boolean }) {
    const res = await apiClient.get<{ success: boolean; data: Workshop[] }>('/public/workshops', { params });
    return res.data.data;
  },

  async getPublicBySlug(slug: string) {
    const res = await apiClient.get<{ success: boolean; data: Workshop }>(`/public/workshops/${slug}`);
    return res.data.data;
  },

  async submitInquiry(
    workshopId: string,
    payload: { name: string; email: string; phone: string; organization?: string; participantsCount?: number; message?: string },
  ) {
    const res = await apiClient.post<{ success: boolean; data: WorkshopInquiry }>(`/public/workshops/${workshopId}/inquire`, payload);
    return res.data.data;
  },

  async listAdmin() {
    const res = await apiClient.get<{ success: boolean; data: Workshop[] }>('/admin/workshops');
    return res.data.data;
  },

  async create(payload: Partial<Workshop>) {
    const res = await apiClient.post<{ success: boolean; data: Workshop }>('/admin/workshops', payload);
    return res.data.data;
  },

  async update(id: string, payload: Partial<Workshop>) {
    const res = await apiClient.patch<{ success: boolean; data: Workshop }>(`/admin/workshops/${id}`, payload);
    return res.data.data;
  },

  async remove(id: string) {
    await apiClient.delete(`/admin/workshops/${id}`);
  },

  async listInquiries(params?: { status?: string; workshopId?: string }) {
    const res = await apiClient.get<{ success: boolean; data: WorkshopInquiry[] }>('/admin/workshops/inquiries/list', { params });
    return res.data.data;
  },

  async updateInquiry(id: string, payload: { status?: string; adminNotes?: string }) {
    const res = await apiClient.patch<{ success: boolean; data: WorkshopInquiry }>(`/admin/workshops/inquiries/${id}`, payload);
    return res.data.data;
  },
};
