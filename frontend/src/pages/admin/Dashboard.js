import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../../config';
import { Users, Package, ShoppingBag, Tag, BarChart3, FileText, Activity } from 'lucide-react';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/dashboard`);
      setStats(data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (value) => Number(value || 0).toLocaleString('en-IN');
  const formatCurrency = (value) =>
    `Rs. ${Number(value || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;

  const statCards = [
    { key: 'users', label: 'Total Users', value: formatNumber(stats?.totalUsers), icon: Users },
    { key: 'products', label: 'Total Products', value: formatNumber(stats?.totalProducts), icon: Package },
    { key: 'orders', label: 'Total Orders', value: formatNumber(stats?.totalOrders), icon: ShoppingBag },
    { key: 'revenue', label: 'Total Revenue', value: formatCurrency(stats?.totalRevenue), icon: BarChart3 }
  ];

  const quickLinks = [
    {
      to: '/admin/products',
      label: 'Manage Products',
      description: 'Add, edit, or remove products from the catalog',
      icon: Package,
      testId: 'admin-nav-products'
    },
    {
      to: '/admin/orders',
      label: 'Manage Orders',
      description: 'Review orders and update fulfillment stages',
      icon: ShoppingBag,
      testId: 'admin-nav-orders'
    },
    {
      to: '/admin/users',
      label: 'Manage Customers',
      description: 'View and manage customer profiles and tiers',
      icon: Users,
      testId: 'admin-nav-users'
    },
    {
      to: '/admin/coupons',
      label: 'Manage Coupons',
      description: 'Create limited editions and curated offers',
      icon: Tag,
      testId: 'admin-nav-coupons'
    },
    {
      to: '/admin/categories',
      label: 'Manage Categories',
      description: 'Refine category groupings and editorial filters',
      icon: Package,
      testId: 'admin-nav-categories'
    },
    {
      to: '/admin/reports',
      label: 'Sales Reports',
      description: 'Review revenue trends and campaign impact',
      icon: FileText,
      testId: 'admin-nav-reports'
    },
    {
      to: '/admin/activity',
      label: 'Activity Log',
      description: 'Track administrative actions and approvals',
      icon: Activity,
      testId: 'admin-nav-activity'
    }
  ];

  const recentOrders = Array.isArray(stats?.recentOrders) ? stats.recentOrders.slice(0, 5) : [];
  const topProducts = Array.isArray(stats?.topProducts) ? stats.topProducts.slice(0, 5) : [];

  const statusStyles = (status) => {
    const normalized = (status || '').toLowerCase();
    if (normalized.includes('pending')) {
      return 'bg-[#F4EDE6] text-[#A0522D]';
    }
    if (normalized.includes('cancel')) {
      return 'bg-[#F4E4E1] text-[#7A2E1F]';
    }
    if (normalized.includes('ship') || normalized.includes('deliver')) {
      return 'bg-[#E7F1EA] text-[#2F5C46]';
    }
    return 'bg-[#EFEFEF] text-[#1A1A1A]';
  };

  const formatStatusLabel = (status) =>
    (status || 'pending')
      .split(' ')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="space-y-10" data-testid="admin-dashboard">
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.key}
              className="bg-white border border-black/5 rounded-sm p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]"
              data-testid={`stat-card-${card.key}`}
            >
              <div className="flex items-center justify-between mb-4">
                <Icon size={28} className="text-[#A0522D]" />
                <span className="text-xs uppercase tracking-[0.3em] text-[#1A1A1A]/40">Insight</span>
              </div>
              <h3 className="text-2xl md:text-3xl font-semibold mb-2">{card.value}</h3>
              <p className="text-[#1A1A1A]/60 text-xs uppercase tracking-[0.3em]">{card.label}</p>
            </div>
          );
        })}
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {quickLinks.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="bg-white border border-black/5 rounded-sm p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-300 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)]"
              data-testid={item.testId}
            >
              <Icon size={36} className="text-[#A0522D] mb-4" />
              <h3 className="text-xl font-semibold mb-2" style={{ fontFamily: "'Playfair Display', serif" }}>
                {item.label}
              </h3>
              <p className="text-sm text-[#1A1A1A]/60">{item.description}</p>
            </Link>
          );
        })}
      </section>

      <section className="bg-white border border-black/5 rounded-sm p-6 md:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Latest Activity</p>
            <h2 className="text-2xl font-semibold mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
              Recent Orders
            </h2>
          </div>
          <Link
            to="/admin/orders"
            className="text-xs uppercase tracking-[0.3em] text-[#A0522D] hover:text-[#7A3E22] transition-colors"
          >
            View all orders
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm" data-testid="recent-orders-table">
            <thead>
              <tr className="border-b border-black/5 text-left text-xs uppercase tracking-[0.2em] text-[#1A1A1A]/60">
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.length > 0 ? (
                recentOrders.map((order) => (
                  <tr key={order._id} className="border-b border-black/5" data-testid="recent-order-row">
                    <td className="py-3 px-4">{order.orderNumber}</td>
                    <td className="py-3 px-4">{order.user?.name || 'Guest'}</td>
                    <td className="py-3 px-4 font-medium text-[#A0522D]">
                      {formatCurrency(order.totalPrice)}
                    </td>
                    <td className="py-3 px-4">
                      {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-3 py-1 text-xs uppercase tracking-[0.2em] rounded-sm ${statusStyles(
                          order.orderStatus
                        )}`}
                      >
                        {formatStatusLabel(order.orderStatus)}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="py-8 px-4 text-center text-[#1A1A1A]/60" colSpan="5">
                    No orders recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-white border border-black/5 rounded-sm p-6 md:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Merchandising</p>
            <h2 className="text-2xl font-semibold mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
              Top Products
            </h2>
          </div>
          <Link
            to="/admin/products"
            className="text-xs uppercase tracking-[0.3em] text-[#A0522D] hover:text-[#7A3E22] transition-colors"
          >
            View catalog
          </Link>
        </div>
        {topProducts.length > 0 ? (
          <div className="space-y-4">
            {topProducts.map((product) => (
              <div key={product._id} className="flex items-center justify-between border-b border-black/5 pb-3">
                <div>
                  <p className="font-medium">{product.name}</p>
                  <p className="text-xs uppercase tracking-[0.2em] text-[#1A1A1A]/50 mt-1">
                    Rating {Number(product.rating || 0).toFixed(1)} • {product.numReviews || 0} reviews
                  </p>
                </div>
                <span className="text-xs uppercase tracking-[0.2em] text-[#A0522D]">
                  {product.isFeatured ? 'Featured' : 'Top rated'}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[#1A1A1A]/60">Top-performing products will appear here.</p>
        )}
      </section>
    </div>
  );
};

export default Dashboard;
