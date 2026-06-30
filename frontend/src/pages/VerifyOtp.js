import React, { useMemo, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { API_BASE_URL } from '../config';
import { useAuth } from '../context/AuthContext';

const VerifyOtp = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const queryEmail = useMemo(() => {
    const params = new URLSearchParams(location.search);
    return params.get('email') || '';
  }, [location.search]);
  const isLoginRedirect = location.state?.source === 'login';
  const otpWasJustSent = Boolean(location.state?.otpSent);
  const initialDevOtp = location.state?.devOtp || '';
  const otpPurpose = location.state?.otpPurpose || 'email_verification';
  const storedChallengeToken =
    typeof window !== 'undefined'
      ? sessionStorage.getItem('login_otp_challenge_token') || ''
      : '';

  const [email, setEmail] = useState(location.state?.email || queryEmail || '');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [notice, setNotice] = useState(location.state?.message || '');
  const [devOtp, setDevOtp] = useState(initialDevOtp);
  const [deliveryMode, setDeliveryMode] = useState(location.state?.deliveryMode || '');
  const [deliveryErrorCode, setDeliveryErrorCode] = useState(
    location.state?.deliveryErrorCode || ''
  );
  const [challengeToken, setChallengeToken] = useState(
    location.state?.challengeToken || storedChallengeToken
  );

  const otpInstruction = devOtp
    ? 'We could not deliver the OTP to the email inbox right now. Use the code shown below or resend after fixing the mail settings.'
    : otpPurpose === 'login'
      ? 'We sent a 6-digit login code to your email. Enter it below to finish signing in.'
      : 'We sent a 6-digit verification code to your email. Enter it below to activate your account.';

  const deliveryIssueMessage = (() => {
    if (deliveryErrorCode === 'EMAIL_AUTH_FAILED') {
      return 'The server email account is rejecting sign-in, so OTP mail is not reaching the user inbox yet.';
    }

    if (deliveryErrorCode === 'EMAIL_CONFIG_MISSING') {
      return 'The server email service is not configured yet, so OTP mail cannot be delivered.';
    }

    if (deliveryErrorCode === 'EMAIL_CONNECTION_FAILED') {
      return 'The server could not connect to the email provider, so OTP mail is not being delivered right now.';
    }

    return 'Email sending is not working in local development.';
  })();

  const handleVerify = async (event) => {
    event.preventDefault();

    if (!email || !otp) {
      toast.error('Email and OTP are required');
      return;
    }

    setLoading(true);
    try {
      const { data } = await axios.post(`${API_BASE_URL}/api/auth/verify-otp`, {
        email,
        otp,
        purpose: otpPurpose,
        challengeToken: otpPurpose === 'login' ? challengeToken : undefined
      });

      if (data?.token) {
        if (otpPurpose === 'login') {
          sessionStorage.removeItem('login_otp_challenge_token');
        }
        login(data.user || { email }, data.token);
        toast.success(otpPurpose === 'login' ? 'Login successful' : 'Email verified successfully');
        navigate('/');
      } else {
        toast.success(data?.message || 'OTP verified successfully');
        navigate('/login');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      toast.error('Please enter your email');
      return;
    }

    setResending(true);
    try {
      const { data } = await axios.post(`${API_BASE_URL}/api/auth/resend-otp`, {
        email,
        purpose: otpPurpose,
        challengeToken: otpPurpose === 'login' ? challengeToken : undefined
      });

      setNotice(data?.message || 'OTP resent successfully');
      setDevOtp(data?.devOtp || '');
      setDeliveryMode(data?.deliveryMode || '');
      setDeliveryErrorCode(data?.deliveryErrorCode || '');

      if (data?.challengeToken) {
        setChallengeToken(data.challengeToken);
        sessionStorage.setItem('login_otp_challenge_token', data.challengeToken);
      }

      if (data?.otpSent) {
        toast.success(data?.message || 'OTP resent successfully');
      } else {
        toast.error(data?.message || 'OTP email could not be delivered');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to resend OTP');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F9F5F1] py-12 px-4" data-testid="verify-otp-page">
      <div className="max-w-md w-full">
        <div className="bg-white p-8 md:p-12 shadow-sm">
          <p className="text-xs uppercase tracking-[0.3em] text-gray-500 mb-3">
            {otpPurpose === 'login' ? 'Login Security' : 'Email Verification'}
          </p>
          <h2 className="text-4xl mb-4 text-center" style={{ fontFamily: "'Playfair Display', serif" }}>
            {otpPurpose === 'login' ? 'Enter Login OTP' : 'Enter OTP'}
          </h2>
          {notice && (
            <div
              className={`mb-6 border px-4 py-3 text-sm ${
                deliveryMode === 'dev_fallback' || isLoginRedirect
                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
            >
              {notice}
              {isLoginRedirect && !otpWasJustSent && (
                <span className="block mt-1 text-xs text-amber-700">
                  If you did not receive the email yet, use the resend button below.
                </span>
              )}
            </div>
          )}
          {devOtp && (
            <div className="mb-6 border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
              {deliveryIssueMessage}
              <span className="block mt-1 text-xs text-sky-700">
                Fix the backend mail credentials to send OTPs directly to the user email inbox.
              </span>
              <span className="block mt-2 font-semibold tracking-[0.3em] text-center">
                {devOtp}
              </span>
            </div>
          )}
          <p className="text-sm text-gray-600 text-center mb-8">
            {otpInstruction}
          </p>

          <form onSubmit={handleVerify} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium uppercase tracking-wider mb-2">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full px-4 py-3 border-b border-gray-300 focus:border-[#6366F1] transition-colors bg-transparent"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label htmlFor="otp" className="block text-sm font-medium uppercase tracking-wider mb-2">
                {otpPurpose === 'login' ? 'Login OTP' : 'OTP Code'}
              </label>
              <input
                id="otp"
                name="otp"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                required
                value={otp}
                onChange={(event) => setOtp(event.target.value)}
                className="w-full px-4 py-3 border-b border-gray-300 focus:border-[#6366F1] transition-colors bg-transparent tracking-[0.5em] text-center"
                placeholder="••••••"
              />
            </div>

            <button type="submit" disabled={loading} className="w-full btn-primary disabled:opacity-50">
              {loading ? 'Verifying...' : otpPurpose === 'login' ? 'Verify Login OTP' : 'Verify Email'}
            </button>
          </form>

          <div className="mt-6 flex flex-col gap-3 items-center text-sm">
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="text-[#6366F1] font-medium hover:underline disabled:opacity-50"
            >
              {resending ? 'Resending...' : otpPurpose === 'login' ? 'Resend Login OTP' : 'Resend OTP'}
            </button>
            <Link to="/login" className="text-gray-600 hover:underline">
              Back to login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VerifyOtp;
