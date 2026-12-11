import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Mail } from 'lucide-react';
import { Button, Input } from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { getApiErrorCode, getApiErrorMessage } from '../../../shared/services/apiClient';
import { authService } from '../../../shared/services/authService';
import { useAuthStore } from '../../../shared/stores/authStore';
import { LoginFormValues, loginFormSchema } from '../../../shared/validations/authSchemas';
import { AuthCardLayout } from '../components/AuthCardLayout';
import { ResendVerificationBox } from '../components/ResendVerificationBox';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const setSession = useAuthStore((s) => s.setSession);
  const showToast = useToastStore((s) => s.showToast);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
  });

  const mutation = useMutation({
    mutationFn: authService.login,
    onSuccess: (data) => {
      setUnverifiedEmail(null);
      setSession(data.user, data.accessToken);
      showToast('Welcome back to Find My Trainer', 'success');

      const redirectParam = searchParams.get('redirect');
      if (redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')) {
        navigate(redirectParam, { replace: true });
        return;
      }

      const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
      if (fromPath) {
        navigate(fromPath, { replace: true });
        return;
      }

      if (data.user.roles.includes('ADMIN')) {
        navigate('/admin', { replace: true });
      } else if (data.user.roles.includes('TRAINER')) {
        navigate('/trainer', { replace: true });
      } else {
        navigate('/applicant', { replace: true });
      }
    },
    onError: (err) => {
      const code = getApiErrorCode(err);
      const message = getApiErrorMessage(err, 'Invalid login credentials');
      if (code === 'EMAIL_NOT_VERIFIED' || message.toLowerCase().includes('verify your email')) {
        setUnverifiedEmail(getValues('email'));
      } else {
        setUnverifiedEmail(null);
      }
      showToast(message, 'error');
    },
  });

  return (
    <AuthCardLayout
      title="Sign in to your account"
      subtitle="Access your Admin, Trainer, or Applicant portal"
    >
      {unverifiedEmail && (
        <ResendVerificationBox
          initialEmail={unverifiedEmail}
          title="Email not verified"
          description={`Please verify ${unverifiedEmail} before signing in, or resend the verification email below.`}
        />
      )}

      <form onSubmit={handleSubmit((vals) => mutation.mutate(vals))} className="space-y-4">
        <Input
          label="Email Address"
          type="email"
          placeholder="you@example.com"
          required
          leftIcon={<Mail className="h-4 w-4" />}
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="Password"
          type="password"
          placeholder="Enter your password"
          required
          leftIcon={<Lock className="h-4 w-4" />}
          error={errors.password?.message}
          {...register('password')}
        />

        <div className="flex items-center justify-end">
          <Link
            to="/forgot-password"
            className="text-xs font-medium text-brand-secondary hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" fullWidth loading={mutation.isPending}>
          Sign In
        </Button>
      </form>

      <div className="pt-4 border-t border-brand-border text-center text-sm text-brand-muted">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="font-semibold text-brand-primary hover:underline">
          Create an account
        </Link>
      </div>
    </AuthCardLayout>
  );
};
