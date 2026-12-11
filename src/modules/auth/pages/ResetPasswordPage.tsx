import React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Input } from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { authService } from '../../../shared/services/authService';
import {
  ResetPasswordFormValues,
  resetPasswordFormSchema,
} from '../../../shared/validations/authSchemas';
import { AuthCardLayout } from '../components/AuthCardLayout';

export const ResetPasswordPage: React.FC<{ invitation?: boolean }> = ({ invitation = false }) => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const showToast = useToastStore((s) => s.showToast);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: {
      token: params.get('token') || '',
    },
  });

  const mutation = useMutation({
    mutationFn: async (vals: ResetPasswordFormValues): Promise<void> => {
      await (invitation
        ? apiClient.post('/auth/accept-trainer-invite', { token: vals.token, newPassword: vals.newPassword })
        : authService.resetPassword(vals.token, vals.newPassword));
    },
    onSuccess: () => {
      showToast(invitation ? 'Invite accepted. Sign in to complete your trainer profile.' : 'Password reset successful. Please sign in.', 'success');
      navigate('/login');
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err, invitation ? 'Unable to accept invite' : 'Unable to reset password'), 'error');
    },
  });

  return (
    <AuthCardLayout
      title={invitation ? "Set up your trainer account" : "Reset Password"}
      subtitle={invitation ? "Create a password to verify your email and accept your invitation." : "Choose a strong new password for your account."}
    >
      <form onSubmit={handleSubmit((vals) => mutation.mutate(vals))} className="space-y-4">
        <input type="hidden" {...register('token')} />
        {errors.token && <p className="text-xs text-[#B91C1C]">{errors.token.message}</p>}
        <Input
          label="New Password"
          type="password"
          required
          placeholder="Min 8 chars, upper, lower & number"
          error={errors.newPassword?.message}
          {...register('newPassword')}
        />
        <Input
          label="Confirm New Password"
          type="password"
          required
          placeholder="Re-enter your new password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button type="submit" fullWidth loading={mutation.isPending}>
          {invitation ? "Accept Invite" : "Update Password"}
        </Button>
      </form>
    </AuthCardLayout>
  );
};
