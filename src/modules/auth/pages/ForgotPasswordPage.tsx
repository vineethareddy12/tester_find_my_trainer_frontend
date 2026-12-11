import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { Button, Input } from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import { authService } from '../../../shared/services/authService';
import {
  ForgotPasswordFormValues,
  forgotPasswordFormSchema,
} from '../../../shared/validations/authSchemas';
import { AuthCardLayout } from '../components/AuthCardLayout';

export const ForgotPasswordPage: React.FC = () => {
  const showToast = useToastStore((s) => s.showToast);
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordFormSchema),
  });

  const mutation = useMutation({
    mutationFn: (vals: ForgotPasswordFormValues) => authService.forgotPassword(vals.email),
    onSuccess: () => {
      setSubmitted(true);
      showToast('Password reset instructions sent if the account exists.', 'success');
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err), 'error');
    },
  });

  return (
    <AuthCardLayout
      title="Forgot Password"
      subtitle="Enter your registered email to receive a password reset link."
    >
      {submitted ? (
        <div className="rounded-control border border-brand-border bg-brand-light p-4 text-sm text-brand-text text-center space-y-3">
          <p>If an account matches that email, a reset link has been sent.</p>
          <Link to="/login" className="block">
            <Button variant="outline" fullWidth>
              Return to Login
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit((vals) => mutation.mutate(vals))} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            required
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Button type="submit" fullWidth loading={mutation.isPending}>
            Send Reset Link
          </Button>
          <div className="text-center">
            <Link to="/login" className="text-xs font-medium text-brand-secondary hover:underline">
              Back to Sign In
            </Link>
          </div>
        </form>
      )}
    </AuthCardLayout>
  );
};
