import React, { useEffect, useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import axios from 'axios';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Heart,
  LockKeyhole,
  Mail,
  ShieldCheck,
  ShoppingBag
} from 'lucide-react';
import { API_BASE_URL } from '../config';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import AuthShell from '../components/auth/AuthShell';
import AuthField from '../components/auth/AuthField';

const valuePoints = [
  {
    icon: ShieldCheck,
    title: 'Secure Sign-In',
    description: 'Password validation starts the session and OTP confirmation finishes access before protected routes open.'
  },
  {
    icon: ShoppingBag,
    title: 'Order Continuity',
    description: 'Pick up tracked orders, saved addresses, and checkout progress from the same account space.'
  },
  {
    icon: Heart,
    title: 'Member Experience',
    description: 'Keep wishlist activity, review history, and future purchases connected to one premium profile.'
  }
];

const Login = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      const destination = location.state?.from?.pathname || '/';
      navigate(destination, { replace: true });
    }
  }, [isAuthenticated, location.state, navigate]);

  const handleChange = (event) => {
    setFormData((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      const { data } = await axios.post(`${API_BASE_URL}/api/auth/login`, formData);
      if (data?.requiresVerification || data?.requiresLoginOtp || data?.requiresOtp || !data?.token) {
        if (data?.otpPurpose === 'login' && data?.challengeToken) {
          sessionStorage.setItem('login_otp_challenge_token', data.challengeToken);
        } else {
          sessionStorage.removeItem('login_otp_challenge_token');
        }
        navigate('/verify-otp', {
          state: {
            email: data?.email || formData.email,
            message: data?.message || 'Enter the OTP sent to your email.',
            source: 'login',
            otpSent: Boolean(data?.otpSent),
            deliveryMode: data?.deliveryMode || '',
            deliveryErrorCode: data?.deliveryErrorCode || '',
            devOtp: data?.devOtp || '',
            otpPurpose: data?.otpPurpose || (data?.requiresLoginOtp ? 'login' : 'email_verification'),
            challengeToken: data?.challengeToken || ''
          }
        });
        return;
      }

      login(data, data.token);
      toast.success('Login successful');
      const destination = location.state?.from?.pathname || '/';
      navigate(destination, { replace: true });
    } catch (error) {
      if (
        error.response?.data?.requiresVerification ||
        error.response?.data?.requiresLoginOtp ||
        error.response?.data?.requiresOtp
      ) {
        if (
          error.response?.data?.otpPurpose === 'login' &&
          error.response?.data?.challengeToken
        ) {
          sessionStorage.setItem(
            'login_otp_challenge_token',
            error.response.data.challengeToken
          );
        } else {
          sessionStorage.removeItem('login_otp_challenge_token');
        }
        navigate('/verify-otp', {
          state: {
            email: error.response?.data?.email || formData.email,
            message: error.response?.data?.message || 'Enter the OTP sent to your email.',
            source: 'login',
            otpSent: Boolean(error.response?.data?.otpSent),
            deliveryMode: error.response?.data?.deliveryMode || '',
            deliveryErrorCode: error.response?.data?.deliveryErrorCode || '',
            devOtp: error.response?.data?.devOtp || '',
            otpPurpose: error.response?.data?.otpPurpose || (
              error.response?.data?.requiresLoginOtp ? 'login' : 'email_verification'
            ),
            challengeToken: error.response?.data?.challengeToken || ''
          }
        });
      } else {
        toast.error(error.response?.data?.message || 'Login failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      pageTestId="login-page"
      heroLabel="Elite Fashion Access"
      heroTitle="Sign in with a calmer, more premium customer flow"
      heroTitleTestId="login-heading"
      heroDescription="Access your saved wishlist, order history, delivery details, and protected checkout journey from one refined member account."
      heroHighlights={valuePoints}
      heroFooterTags={['Secure login', 'OTP confirmation', 'Protected routes']}
      badgeIcon={LockKeyhole}
      badgeLabel="Customer Login"
      formTitle="Welcome back"
      formDescription="Sign in with your email and password. If your account uses login OTP, the next step will guide you into verification automatically."
      formNotice="Password validation comes first. OTP confirmation follows only when required, so your customer session opens with the same flow every time."
      secondaryActions={[
        {
          to: '/register',
          eyebrow: 'New Here',
          label: 'Create Account',
          testId: 'register-link'
        },
        {
          to: '/shop',
          eyebrow: 'Explore',
          label: 'Continue Shopping'
        }
      ]}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <AuthField
          id="email"
          name="email"
          type="email"
          label="Email Address"
          icon={Mail}
          required
          autoComplete="email"
          value={formData.email}
          onChange={handleChange}
          placeholder="you@example.com"
          testId="email-input"
        />

        <AuthField
          id="password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          label="Password"
          icon={LockKeyhole}
          required
          autoComplete="current-password"
          value={formData.password}
          onChange={handleChange}
          placeholder="Enter your password"
          testId="password-input"
          rightAdornment={
            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              className="text-[#7A665B] transition-colors hover:text-[#A0522D]"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-sm">
          <span className="text-[#1A1A1A]/55">Need admin access?</span>
          <Link to="/admin/login" className="font-medium text-[#A0522D] hover:underline">
            Admin Login
          </Link>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-[1.25rem] bg-[#A0522D] px-5 py-4 text-sm font-semibold uppercase tracking-[0.28em] text-white shadow-[0_16px_34px_rgba(160,82,45,0.28)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#8C4625] hover:shadow-[0_20px_40px_rgba(160,82,45,0.32)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
          data-testid="login-button"
        >
          <span>{loading ? 'Signing In...' : 'Sign In'}</span>
          {!loading && <ArrowRight size={16} />}
        </button>
      </form>
    </AuthShell>
  );
};

export default Login;
