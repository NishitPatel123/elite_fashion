import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserRound
} from 'lucide-react';
import { API_BASE_URL } from '../config';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import AuthShell from '../components/auth/AuthShell';
import AuthField from '../components/auth/AuthField';

const memberBenefits = [
  {
    icon: Sparkles,
    title: 'Better First Session',
    description: 'Create one profile that immediately supports wishlist saving, account-linked shopping, and smoother repeat visits.'
  },
  {
    icon: ShoppingBag,
    title: 'Order Visibility',
    description: 'Keep addresses, order history, and future checkout activity organized from a single customer account.'
  },
  {
    icon: ShieldCheck,
    title: 'Verified Access',
    description: 'Email verification protects activation before the account is allowed into the secured customer flow.'
  }
];

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleChange = (event) => {
    setFormData((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      const { data } = await axios.post(`${API_BASE_URL}/api/auth/register`, {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        password: formData.password
      });
      if (data?.requiresVerification || !data?.token) {
        navigate('/verify-otp', {
          state: {
            email: data?.email || formData.email,
            message: data?.message || 'Registration successful. Please verify your email.',
            source: 'register',
            otpSent: Boolean(data?.otpSent),
            deliveryMode: data?.deliveryMode || '',
            deliveryErrorCode: data?.deliveryErrorCode || '',
            devOtp: data?.devOtp || '',
            otpPurpose: data?.otpPurpose || 'email_verification'
          }
        });
        return;
      }

      login(data, data.token);
      toast.success('Registration successful');
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      pageTestId="register-page"
      heroLabel="Create Customer Account"
      heroTitle="Register once, shop faster every time"
      heroTitleTestId="register-heading"
      heroDescription="Set up your customer profile for saved addresses, order tracking, wishlist activity, and a more polished checkout journey across the store."
      heroHighlights={memberBenefits}
      heroFooterTags={['Email verification', 'Saved addresses', 'Order history']}
      badgeIcon={UserRound}
      badgeLabel="Customer Registration"
      formTitle="Create account"
      formDescription="Fill in your details to create the profile. After registration, we guide you through email verification before full customer access is activated."
      formNotice="Registration creates the account first and then sends you into email verification, so the customer session starts only after the address is confirmed."
      secondaryActions={[
        {
          to: '/login',
          eyebrow: 'Existing User',
          label: 'Sign In',
          testId: 'login-link'
        },
        {
          to: '/shop',
          eyebrow: 'Browse',
          label: 'Continue Shopping'
        }
      ]}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <AuthField
            id="name"
            name="name"
            label="Full Name"
            icon={UserRound}
            required
            autoComplete="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="John Doe"
            testId="name-input"
          />

          <AuthField
            id="phone"
            name="phone"
            type="tel"
            label="Phone Number"
            icon={Phone}
            required={false}
            autoComplete="tel"
            value={formData.phone}
            onChange={handleChange}
            placeholder="9876543210"
            testId="phone-input"
          />
        </div>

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

        <div className="grid gap-5 sm:grid-cols-2">
          <AuthField
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            label="Password"
            icon={LockKeyhole}
            required
            autoComplete="new-password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Create a secure password"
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

          <AuthField
            id="confirmPassword"
            name="confirmPassword"
            type={showConfirmPassword ? 'text' : 'password'}
            label="Confirm Password"
            icon={LockKeyhole}
            required
            autoComplete="new-password"
            value={formData.confirmPassword}
            onChange={handleChange}
            placeholder="Re-enter your password"
            testId="confirm-password-input"
            rightAdornment={
              <button
                type="button"
                onClick={() => setShowConfirmPassword((current) => !current)}
                className="text-[#7A665B] transition-colors hover:text-[#A0522D]"
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            }
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-[1.25rem] bg-[#A0522D] px-5 py-4 text-sm font-semibold uppercase tracking-[0.28em] text-white shadow-[0_16px_34px_rgba(160,82,45,0.28)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#8C4625] hover:shadow-[0_20px_40px_rgba(160,82,45,0.32)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
          data-testid="register-button"
        >
          <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
          {!loading && <ArrowRight size={16} />}
        </button>
      </form>
    </AuthShell>
  );
};

export default Register;
