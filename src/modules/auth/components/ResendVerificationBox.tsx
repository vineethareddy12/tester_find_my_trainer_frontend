import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { MailCheck, Send } from 'lucide-react';
import { Button, Input } from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import { authService } from '../../../shared/services/authService';

interface ResendVerificationBoxProps {
  initialEmail?: string;
  allowEmailEdit?: boolean;
  title?: string;
  description?: string;
}

export const ResendVerificationBox: React.FC<ResendVerificationBoxProps> = ({
  initialEmail = '',
  allowEmailEdit = false,
  title = 'Email verification required',
  description = 'Your account is not verified yet. Check your inbox or request a new verification link.',
}) => {
  const [email, setEmail] = useState(initialEmail);
  const [resent, setResent] = useState(false);
  const showToast = useToastStore((s) => s.showToast);

  const resendMutation = useMutation({
    mutationFn: (targetEmail: string) => authService.resendVerification(targetEmail.trim()),
    onSuccess: () => {
      setResent(true);
      showToast('Verification email sent. Please check your inbox.', 'success');
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err, 'Unable to resend verification email'), 'error');
    },
  });

  const handleResend = () => {
    const target = (email || initialEmail).trim();
    if (!target) {
      showToast('Please enter your email address first.', 'error');
      return;
    }
    resendMutation.mutate(target);
  };

  return (
    <div className="rounded-control border border-[#FDE68A] bg-[#FEF3C7]/60 p-4 space-y-3 text-left">
      <div className="space-y-1">
        <p className="text-sm font-semibold text-[#92400E]">{title}</p>
        <p className="text-xs text-[#78350F] leading-relaxed">{description}</p>
      </div>

      {allowEmailEdit && (
        <Input
          type="email"
          placeholder="Enter your registered email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setResent(false);
          }}
        />
      )}

      {resent ? (
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
          <MailCheck className="h-4 w-4 shrink-0" />
          <span>Verification link sent to {email || initialEmail}.</span>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          fullWidth
          loading={resendMutation.isPending}
          icon={<Send className="h-3.5 w-3.5" />}
          onClick={handleResend}
        >
          Resend Verification Email
        </Button>
      )}
    </div>
  );
};
