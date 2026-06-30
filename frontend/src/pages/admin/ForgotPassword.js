import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../../config';
import { toast } from 'sonner';

const AdminForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const resetLink =
    resetToken && typeof window !== 'undefined'
      ? `${window.location.origin}/admin/reset-password/${resetToken}`
      : '';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setResetToken('');

    try {
      const { data } = await axios.post(`${API_BASE_URL}/api/admin/auth/forgot-password`, { email });
      toast.success('Password reset instructions sent');
      if (data?.resetToken) {
        setResetToken(data.resetToken);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to request reset');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-[#F9F5F1] flex items-center justify-center px-6 py-12"
      style={{ fontFamily: "'Mulish', sans-serif" }}
      data-testid="admin-forgot-password-page"
    >
      <div className="w-full max-w-3xl bg-white border border-black/5 rounded-sm shadow-[0_18px_60px_rgb(0,0,0,0.08)] p-10 md:p-12">
        <p className="text-xs uppercase tracking-[0.35em] text-[#A0522D]">Admin Recovery</p>
        <h1 className="text-3xl md:text-4xl mt-4" style={{ fontFamily: "'Playfair Display', serif" }}>
          Reset Admin Password
        </h1>
        <p className="text-sm text-[#1A1A1A]/60 mt-4">
          Enter your admin email address to receive a secure reset link.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div>
            <label className="block text-xs uppercase tracking-[0.3em] mb-2">Admin Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@elitefashion.com"
              className="w-full border-b border-black/20 bg-transparent py-3 focus:border-[#A0522D] transition-colors"
              data-testid="admin-forgot-email"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#A0522D] text-white px-6 py-3 text-xs uppercase tracking-[0.35em] rounded-sm transition-all duration-300 hover:bg-[#7A3E22] disabled:opacity-50"
            data-testid="admin-forgot-submit"
          >
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>

        {resetToken && (
          <div className="mt-8 border border-black/10 rounded-sm p-4 bg-[#F9F5F1]">
            <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Development Token</p>
            <p className="text-sm text-[#1A1A1A]/60 mt-2">
              Copy this token into the admin reset screen.
            </p>
            <p className="mt-3 text-sm font-semibold tracking-[0.1em] break-all">{resetToken}</p>
            {resetLink && (
              <p className="mt-4 text-xs uppercase tracking-[0.2em] text-[#1A1A1A]/60 break-all">
                Reset URL: {resetLink}
              </p>
            )}
          </div>
        )}

        <div className="mt-8 flex items-center justify-between text-xs uppercase tracking-[0.25em] text-[#1A1A1A]/60">
          <Link to="/admin/login" className="hover:text-[#A0522D] transition-colors">
            Back to Login
          </Link>
          <Link to="/" className="hover:text-[#A0522D] transition-colors">
            Return to Store
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminForgotPassword;
