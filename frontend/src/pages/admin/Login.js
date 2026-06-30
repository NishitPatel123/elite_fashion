import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../../config';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';

const AdminLogin = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login, isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [isAuthenticated, isAdmin, navigate]);

  const handleChange = (event) => {
    setFormData({ ...formData, [event.target.name]: event.target.value });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      const { data } = await axios.post(`${API_BASE_URL}/api/auth/login`, formData);
      const authenticatedUser = data?.user || data;

      if (!data?.token) {
        toast.error(data?.message || 'Admin login failed');
        return;
      }

      if (authenticatedUser?.role !== 'admin') {
        toast.error('Admin access only. Please use an admin account.');
        return;
      }
      login(authenticatedUser, data.token);
      toast.success('Welcome to the admin studio');
      const destination = location.state?.from?.pathname || '/admin';
      navigate(destination, { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const showAdminOnlyNotice = location.state?.reason === 'admin-only';

  return (
    <div
      className="min-h-screen bg-[#F9F5F1] flex items-center justify-center px-6 py-12"
      style={{ fontFamily: "'Mulish', sans-serif" }}
      data-testid="admin-login-page"
    >
      <div className="w-full max-w-4xl bg-white border border-black/5 rounded-sm shadow-[0_18px_60px_rgb(0,0,0,0.08)] grid md:grid-cols-2">
        <div className="p-10 md:p-12 border-b md:border-b-0 md:border-r border-black/5 bg-[#F9F5F1]/70">
          <p className="text-xs uppercase tracking-[0.35em] text-[#A0522D]">Elite Fashion</p>
          <h1 className="text-3xl md:text-4xl mt-4" style={{ fontFamily: "'Playfair Display', serif" }}>
            Admin Studio
          </h1>
          <p className="text-sm text-[#1A1A1A]/60 mt-4">
            A private workspace to curate collections, orchestrate fulfillment, and monitor the brand narrative.
          </p>
          <div className="mt-8 space-y-3 text-xs uppercase tracking-[0.25em] text-[#1A1A1A]/50">
            <p>Secure Access</p>
            <p>Curated Controls</p>
            <p>Brand Stewardship</p>
          </div>
        </div>
        <div className="p-10 md:p-12">
          <div className="mb-8">
            <p className="text-xs uppercase tracking-[0.35em] text-[#A0522D]">Admin Login</p>
            <h2 className="text-3xl mt-3" style={{ fontFamily: "'Playfair Display', serif" }}>
              Sign In
            </h2>
            {showAdminOnlyNotice && (
              <p className="text-sm text-[#7A2E1F] mt-3">
                This area is restricted to administrators. Please sign in with an admin account.
              </p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-[0.3em] mb-2">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="admin@elitefashion.com"
                className="w-full px-0 py-3 border-b border-black/20 focus:border-[#A0522D] transition-colors bg-transparent text-sm"
                data-testid="admin-email-input"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-[0.3em] mb-2">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
                className="w-full px-0 py-3 border-b border-black/20 focus:border-[#A0522D] transition-colors bg-transparent text-sm"
                data-testid="admin-password-input"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#A0522D] text-white px-6 py-3 text-xs uppercase tracking-[0.35em] rounded-sm transition-all duration-300 hover:bg-[#7A3E22] disabled:opacity-50"
              data-testid="admin-login-button"
            >
              {loading ? 'Authenticating...' : 'Enter Admin Studio'}
            </button>
          </form>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 text-xs uppercase tracking-[0.25em] text-[#1A1A1A]/60">
            <Link to="/admin/forgot-password" className="hover:text-[#A0522D] transition-colors">
              Forgot Password
            </Link>
            <Link to="/login" className="hover:text-[#A0522D] transition-colors">
              Customer Login
            </Link>
            <Link to="/" className="hover:text-[#A0522D] transition-colors">
              Back to Store
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
