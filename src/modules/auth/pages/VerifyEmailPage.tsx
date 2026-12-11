import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Button, LoadingSkeleton } from '../../../shared/components';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import { authService } from '../../../shared/services/authService';
import { AuthCardLayout } from '../components/AuthCardLayout';
import { ResendVerificationBox } from '../components/ResendVerificationBox';

export const VerifyEmailPage: React.FC = () => {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const verifiedTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Verification token is missing.');
      return;
    }

    if (verifiedTokenRef.current === token) {
      return;
    }
    verifiedTokenRef.current = token;

    authService
      .verifyEmail(token)
      .then(() => {
        setStatus('success');
        setMessage('Your email address has been verified. You can now sign in.');
      })
      .catch((err) => {
        setStatus('error');
        setMessage(getApiErrorMessage(err, 'Verification link is invalid or expired.'));
      });
  }, [token]);

  return (
    <AuthCardLayout>
      <div className="text-center space-y-4">
        {status === 'loading' && <LoadingSkeleton rows={3} />}
        {status === 'success' && (
          <>
            <CheckCircle2 className="h-12 w-12 text-[#15803D] mx-auto" />
            <h1 className="text-xl font-bold text-brand-text">Email Verified</h1>
            <p className="text-sm text-brand-muted">{message}</p>
            <Link to="/login" className="block pt-2">
              <Button fullWidth>Continue to Login</Button>
            </Link>
          </>
        )}
        {status === 'error' && (
          <>
            <XCircle className="h-12 w-12 text-[#B91C1C] mx-auto" />
            <h1 className="text-xl font-bold text-brand-text">Verification Failed</h1>
            <p className="text-sm text-brand-muted">{message}</p>
            <ResendVerificationBox
              allowEmailEdit
              title="Need a new verification link?"
              description="Enter your registered email below to receive a fresh verification email."
            />
            <Link to="/login" className="block pt-1">
              <Button variant="outline" fullWidth>
                Back to Login
              </Button>
            </Link>
          </>
        )}
      </div>
    </AuthCardLayout>
  );
};
