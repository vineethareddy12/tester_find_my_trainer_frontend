import React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import {
  ActiveSessionsCard,
  Button,
  Input,
  LoadingSkeleton,
  PageHeader,
} from '../../shared/components';
import { useToastStore } from '../../shared/components/ToastNotification';
import { apiClient, getApiErrorMessage } from '../../shared/services/apiClient';
import { useAuthStore } from '../../shared/stores/authStore';
import { ApiSuccessResponse } from '../../shared/types/api.types';

const accountSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required'),
  phone: z.string().trim().optional(),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'Minimum 8 characters')
      .regex(/[A-Z]/, 'Include an uppercase letter')
      .regex(/[a-z]/, 'Include a lowercase letter')
      .regex(/[0-9]/, 'Include a number'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const AccountSettingsPage: React.FC = () => {
  const showToast = useToastStore((s) => s.showToast);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, accessToken, setSession, clearSession } = useAuthStore();
  const dashboardPath = user?.roles.includes('TRAINER')
    ? '/trainer/dashboard'
    : '/applicant/dashboard';

  const accountQuery = useQuery({
    queryKey: ['users', 'me'],
    queryFn: async () => {
      const res = await apiClient.get<
        ApiSuccessResponse<{ fullName: string; email: string; phone: string | null }>
      >('/users/me');
      return res.data.data;
    },
  });

  const profileForm = useForm<z.infer<typeof accountSchema>>({
    resolver: zodResolver(accountSchema),
    values: accountQuery.data
      ? { fullName: accountQuery.data.fullName, phone: accountQuery.data.phone || '' }
      : { fullName: '', phone: '' },
  });

  const passwordForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
  });

  const updateMutation = useMutation({
    mutationFn: (vals: z.infer<typeof accountSchema>) =>
      apiClient.patch('/users/me', {
        fullName: vals.fullName,
        phone: vals.phone || null,
      }),
    onSuccess: (_res, vals) => {
      queryClient.invalidateQueries({ queryKey: ['users', 'me'] });
      if (user && accessToken) {
        setSession({ ...user, fullName: vals.fullName, phone: vals.phone || null }, accessToken);
      }
      showToast('Account details updated', 'success');
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const passwordMutation = useMutation({
    mutationFn: (vals: z.infer<typeof passwordSchema>) =>
      apiClient.post('/users/me/change-password', {
        currentPassword: vals.currentPassword,
        newPassword: vals.newPassword,
      }),
    onSuccess: () => {
      passwordForm.reset();
      clearSession();
      showToast('Password updated. Please sign in again with your new password.', 'success');
      navigate('/login', { replace: true });
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Account Settings"
        description="Update your basic contact details and security credentials."
        breadcrumbs={[
          { label: 'Dashboard', to: dashboardPath },
          { label: 'Account Settings' },
        ]}
        actions={
          <Link to={dashboardPath}>
            <Button variant="outline" icon={<ArrowLeft className="h-4 w-4" />}>
              Back to Dashboard
            </Button>
          </Link>
        }
      />

      {accountQuery.isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={profileForm.handleSubmit((v) => updateMutation.mutate(v))}
            className="rounded-card border border-brand-border bg-white p-5 space-y-4"
          >
            <h2 className="text-base font-semibold text-brand-text">Personal Information</h2>
            <Input label="Email" value={accountQuery.data?.email || ''} disabled />
            <Input
              label="Full Name"
              required
              error={profileForm.formState.errors.fullName?.message}
              {...profileForm.register('fullName')}
            />
            <Input
              label="Phone Number"
              error={profileForm.formState.errors.phone?.message}
              {...profileForm.register('phone')}
            />
            <Button type="submit" loading={updateMutation.isPending}>
              Save Changes
            </Button>
          </form>

          <form
            onSubmit={passwordForm.handleSubmit((v) => passwordMutation.mutate(v))}
            className="rounded-card border border-brand-border bg-white p-5 space-y-4"
          >
            <div>
              <h2 className="text-base font-semibold text-brand-text">Change Password</h2>
              <p className="mt-1 text-xs text-brand-muted">
                For your security, updating your password logs out all active sessions and asks you
                to sign in again.
              </p>
            </div>
            <Input
              label="Current Password"
              type="password"
              required
              error={passwordForm.formState.errors.currentPassword?.message}
              {...passwordForm.register('currentPassword')}
            />
            <Input
              label="New Password"
              type="password"
              required
              error={passwordForm.formState.errors.newPassword?.message}
              {...passwordForm.register('newPassword')}
            />
            <Input
              label="Confirm New Password"
              type="password"
              required
              error={passwordForm.formState.errors.confirmPassword?.message}
              {...passwordForm.register('confirmPassword')}
            />
            <Button type="submit" variant="outline" loading={passwordMutation.isPending}>
              Update Password &amp; Sign Out
            </Button>
          </form>

          <ActiveSessionsCard className="lg:col-span-2" />
        </div>
      )}
    </div>
  );
};
