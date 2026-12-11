import { apiClient } from './apiClient';
import { ApiSuccessResponse } from '../types/api.types';
import { AuthUser, LoginPayload, RegisterPayload } from '../types/auth.types';

export const authService = {
  async login(payload: LoginPayload): Promise<{ accessToken: string; user: AuthUser }> {
    const res = await apiClient.post<
      ApiSuccessResponse<{ accessToken: string; user: AuthUser }>
    >('/auth/login', payload);
    return res.data.data;
  },

  async register(payload: RegisterPayload): Promise<{ user: AuthUser; verificationRequired: boolean }> {
    const res = await apiClient.post<
      ApiSuccessResponse<{ user: AuthUser; verificationRequired: boolean }>
    >('/auth/register', payload);
    return res.data.data;
  },

  async verifyEmail(token: string): Promise<{ verified: boolean }> {
    const res = await apiClient.post<ApiSuccessResponse<{ verified: boolean }>>(
      '/auth/verify-email',
      { token },
    );
    return res.data.data;
  },

  async resendVerification(email: string): Promise<{ sent: boolean }> {
    const res = await apiClient.post<ApiSuccessResponse<{ sent: boolean }>>(
      '/auth/resend-verification',
      { email },
    );
    return res.data.data;
  },

  async forgotPassword(email: string): Promise<{ sent: boolean }> {
    const res = await apiClient.post<ApiSuccessResponse<{ sent: boolean }>>(
      '/auth/forgot-password',
      { email },
    );
    return res.data.data;
  },

  async resetPassword(token: string, newPassword: string): Promise<{ reset: boolean }> {
    const res = await apiClient.post<ApiSuccessResponse<{ reset: boolean }>>(
      '/auth/reset-password',
      { token, newPassword },
    );
    return res.data.data;
  },

  async refresh(): Promise<{ accessToken: string; user: AuthUser }> {
    const res = await apiClient.post<
      ApiSuccessResponse<{ accessToken: string; user: AuthUser }>
    >('/auth/refresh');
    return res.data.data;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },

  async me(): Promise<AuthUser> {
    const res = await apiClient.get<ApiSuccessResponse<AuthUser>>('/auth/me');
    return res.data.data;
  },
};
