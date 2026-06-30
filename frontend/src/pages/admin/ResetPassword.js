import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../../config';
import { toast } from 'sonner';

const AdminResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!password || !confirmPassword) {
      toast.error('Please enter and confirm your new password.');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API_BASE_URL}/api/admin/auth/reset-password/${token}`, { password });
      toast.success('Password reset successful. Please sign in.');
      navigate('/admin/login', { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-[#F9F5F1] flex items-center justify-center px-6 py-12"
      style={{ fontFamily: "'Mulish', sans-serif" }}
      data-testid="admin-reset-password-page"
    >
      <div className="w-full max-w-3xl bg-white border border-black/5 rounded-sm shadow-[0_18px_60px_rgb(0,0,0,0.08)] p-10 md:p-12">
        <p className="text-xs uppercase tracking-[0.35em] text-[#A0522D]">Admin Recovery</p>
        <h1 className="text-3xl md:text-4xl mt-4" style={{ fontFamily: "'Playfair Display', serif" }}>
          Set New Password
        </h1>
        <p className="text-sm text-[#1A1A1A]/60 mt-4">
          Choose a secure password to restore access to the admin studio.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div>
            <label className="block text-xs uppercase tracking-[0.3em] mb-2">New Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full border-b border-black/20 bg-transparent py-3 focus:border-[#A0522D] transition-colors"
              data-testid="admin-reset-password"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-[0.3em] mb-2">Confirm Password</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="w-full border-b border-black/20 bg-transparent py-3 focus:border-[#A0522D] transition-colors"
              data-testid="admin-reset-confirm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#A0522D] text-white px-6 py-3 text-xs uppercase tracking-[0.35em] rounded-sm transition-all duration-300 hover:bg-[#7A3E22] disabled:opacity-50"
            data-testid="admin-reset-submit"
          >
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>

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

export default AdminResetPassword;
