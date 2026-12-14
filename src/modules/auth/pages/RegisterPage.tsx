import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { Button, Input, RadioGroup, Select } from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { getApiErrorCode, getApiErrorDetails, getApiErrorMessage } from '../../../shared/services/apiClient';
import { authService } from '../../../shared/services/authService';
import { RegisterFormValues, registerFormSchema } from '../../../shared/validations/authSchemas';
import { AuthCardLayout } from '../components/AuthCardLayout';
import { ResendVerificationBox } from '../components/ResendVerificationBox';

export const RegisterPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get('redirect');
  const loginLink =
    redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')
      ? `/login?redirect=${encodeURIComponent(redirectParam)}`
      : '/login';
  const showToast = useToastStore((s) => s.showToast);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      role: 'APPLICANT',
      applicantType: 'INDIVIDUAL',
    },
  });

  const selectedRole = watch('role');
  const applicantType = watch('applicantType');

  const mutation = useMutation({
    mutationFn: ({ confirmPassword: _cp, applicantType, primaryExpertise, ...payload }: RegisterFormValues) =>
      authService.register({
        ...payload,
        ...(payload.role === 'APPLICANT' ? { applicantType } : { primaryExpertise: primaryExpertise || undefined }),
      }),
    onSuccess: (data) => {
      setRegisteredEmail(data.user.email);
      showToast(import.meta.env.VITE_PREVIEW_MAIL_LOGGED === 'true' ? 'Test account created.' : 'Account created! Please verify your email.', 'success');
    },
    onError: (err) => {
      if (getApiErrorCode(err) === 'CONFLICT') {
        setError('email', { type: 'server', message: 'This email is already registered. Sign in or resend verification.' }, { shouldFocus: true });
        return;
      }
      const fields = getApiErrorDetails<Record<string, string[]>>(err);
      let focused = false;
      for (const name of ['fullName', 'phone', 'email', 'password', 'city', 'primaryExpertise', 'applicantType'] as const) {
        const problem = fields?.[name]?.[0];
        if (typeof problem === 'string') {
          setError(name, { type: 'server', message: problem }, { shouldFocus: !focused });
          focused = true;
        }
      }
      if (!focused) showToast(getApiErrorMessage(err, 'Registration failed'), 'error');
    },
  });

  if (registeredEmail) {
    const previewMail = import.meta.env.VITE_PREVIEW_MAIL_LOGGED === 'true';
    return (
      <AuthCardLayout title={previewMail ? 'Test registration created' : 'Check your inbox'}>
        <div className="text-center space-y-4">
          <CheckCircle2 className="h-12 w-12 text-[#15803D] mx-auto" />
          <p className="text-sm text-brand-muted">
            {previewMail ? 'This test environment logs verification emails instead of sending them. The test account is ' : 'We sent a verification link to '}
            <span className="font-semibold text-brand-text">{registeredEmail}</span>.
            {!previewMail && ' Verify your email to activate your account.'}
          </p>
          {!previewMail && <ResendVerificationBox
            initialEmail={registeredEmail}
            title="Didn't receive the email?"
            description="Check your spam folder or click below to resend the verification link."
          />}
          <Link to={loginLink} className="block pt-1">
            <Button fullWidth>Go to Login</Button>
          </Link>
        </div>
      </AuthCardLayout>
    );
  }

  return (
    <AuthCardLayout
      maxWidth="lg"
      title="Create your account"
      subtitle="Join Find My Trainer as a Learner / Corporate Client or Trainer"
    >
      <form noValidate onSubmit={handleSubmit((vals) => mutation.mutate(vals))} className="space-y-4">
        <RadioGroup
          label="I want to register as"
          name="role"
          direction="horizontal"
          value={selectedRole}
          onChange={(val) => setValue('role', val as 'APPLICANT' | 'TRAINER', { shouldValidate: Boolean(errors.phone) })}
          options={[
            { label: 'Applicant (Individual / Corporate)', value: 'APPLICANT' },
            { label: 'Trainer', value: 'TRAINER' },
          ]}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Full Name"
          maxLength={120}
            required
            placeholder="e.g. Priya Sharma"
            error={errors.fullName?.message}
            {...register('fullName')}
          />
          <Input
            label="Phone Number"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            required={selectedRole === 'TRAINER'}
            maxLength={10}
            helperText="Enter a 10-digit mobile number."
            placeholder="9876543210"
            error={errors.phone?.message}
            {...register('phone', {
              onChange: (e) => {
                e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
              },
              validate: (val) =>
                !val || /^\d{10}$/.test(val) || 'Phone number must be exactly 10 digits.',
            })}
          />
        </div>

        <Input
          label="Email Address"
          maxLength={160}
          type="email"
          required
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email')}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Password"
            type="password"
            required
            placeholder="Create a password"
            autoComplete="new-password"
            helperText="At least 8 characters with an uppercase letter, a lowercase letter and a number."
            error={errors.password?.message}
            {...register('password')}
          />
          <Input
            label="Confirm Password"
            type="password"
            required
            placeholder="Re-enter your password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
        </div>

        <Input
          label="City / Location"
          maxLength={100}
          placeholder="e.g. Bengaluru"
          error={errors.city?.message}
          {...register('city')}
        />

        {selectedRole === 'TRAINER' ? (
          <Input
            label="Primary Expertise"
          maxLength={150}
            placeholder="e.g. Java Full Stack, AWS, React"
            helperText="Admin will review your trainer registration before granting full portal access."
            error={errors.primaryExpertise?.message}
            {...register('primaryExpertise')}
          />
        ) : (
          <Select
            label="Applicant Type"
            error={errors.applicantType?.message}
            required
            value={applicantType || 'INDIVIDUAL'}
            onChange={(e) => setValue('applicantType', e.target.value as 'INDIVIDUAL' | 'CORPORATE')}
            options={[
              { label: 'Individual', value: 'INDIVIDUAL' },
              { label: 'Corporate', value: 'CORPORATE' },
            ]}
          />
        )}

        <Button type="submit" fullWidth loading={mutation.isPending}>
          Create Account
        </Button>
      </form>

      <div className="pt-4 border-t border-brand-border text-center text-sm text-brand-muted">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-brand-primary hover:underline">
          Sign in
        </Link>
      </div>
    </AuthCardLayout>
  );
};
