import { apiClient } from '../../../shared/services/apiClient';
import { ApiSuccessResponse, PaginationMeta } from '../../../shared/types/api.types';

export interface NotificationItemDto {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationsFeedResponse {
  items: NotificationItemDto[];
  unreadCount: number;
  meta: PaginationMeta;
}

export const notificationsApi = {
  async list(params?: { unreadOnly?: boolean; page?: number; limit?: number }): Promise<NotificationsFeedResponse> {
    const res = await apiClient.get<
      ApiSuccessResponse<{ items: NotificationItemDto[]; unreadCount: number }>
    >('/notifications', { params });
    return {
      items: res.data.data.items,
      unreadCount: res.data.data.unreadCount,
      meta: res.data.meta ?? { page: 1, limit: 20, total: res.data.data.items.length, totalPages: 1 },
    };
  },

  async markRead(id: string): Promise<NotificationItemDto> {
    const res = await apiClient.patch<ApiSuccessResponse<NotificationItemDto>>(`/notifications/${id}/read`);
    return res.data.data;
  },

  async markAllRead(): Promise<void> {
    await apiClient.patch('/notifications/read-all');
  },
};
