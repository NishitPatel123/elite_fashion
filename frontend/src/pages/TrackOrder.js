import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Download, Search } from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL } from '../config';
import { useAuth } from '../context/AuthContext';

const normalizeQuery = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

const TrackOrder = () => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [guestOrder, setGuestOrder] = useState(null);
  const [guestLoading, setGuestLoading] = useState(false);
  const [guestError, setGuestError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (isAuthenticated) {
      setGuestOrder(null);
      setGuestError('');
      setGuestLoading(false);
      setLoading(true);
      fetchOrders();
    } else {
      setOrders([]);
      setLoading(false);
    }
  }, [authLoading, isAuthenticated]);

  const fetchOrders = async () => {
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/orders`);
      setOrders(data);
    } catch (error) {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      toast.error('Please enter an order number');
      return;
    }

    if (!isAuthenticated) {
      const trimmedEmail = contactEmail.trim();
      const trimmedPhone = contactPhone.trim();

      if (!trimmedEmail && !trimmedPhone) {
        toast.error('Please enter your email or phone number');
        return;
      }

      setSubmittedQuery(trimmedQuery);
      trackGuestOrder(trimmedQuery, trimmedEmail, trimmedPhone);
      return;
    }

    setSubmittedQuery(trimmedQuery);
  };

  const trackGuestOrder = async (orderNumber, email, phone) => {
    setGuestLoading(true);
    setGuestError('');
    setGuestOrder(null);

    try {
      const { data } = await axios.post(`${API_BASE_URL}/api/orders/track`, {
        orderNumber,
        email: email || undefined,
        phone: phone || undefined
      });
      setGuestOrder(data.order);
    } catch (error) {
      setGuestError(
        error.response?.data?.message || 'We could not find that order. Please check your details.'
      );
    } finally {
      setGuestLoading(false);
    }
  };

  const handleDownloadInvoice = async (orderId, orderNumber) => {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/orders/${orderId}/invoice`,
        { responseType: 'blob' }
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `invoice-${orderNumber || orderId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      toast.error('Failed to download invoice');
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-blue-100 text-blue-800',
      processing: 'bg-purple-100 text-purple-800',
      shipped: 'bg-indigo-100 text-indigo-800',
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const generateTrackingTimeline = (order) => {
    const orderDate = new Date(order.createdAt);
    const timeline = [
      {
        status: 'Order Placed',
        date: orderDate,
        completed: true
      }
    ];

    if (order.orderStatus === 'confirmed' || order.paidAt) {
      timeline.push({
        status: 'Confirmed',
        date: new Date(order.paidAt || orderDate.getTime() + 6 * 60 * 60 * 1000),
        completed: true
      });
    }

    if (order.orderStatus === 'processing' || ['shipped', 'delivered'].includes(order.orderStatus)) {
      timeline.push({
        status: 'Packed',
        date: new Date(orderDate.getTime() + 1 * 24 * 60 * 60 * 1000),
        completed: true
      });
    }

    if (order.orderStatus === 'shipped' || order.orderStatus === 'delivered') {
      timeline.push({
        status: 'Shipped',
        date: new Date(orderDate.getTime() + 2 * 24 * 60 * 60 * 1000),
        completed: true
      });
    }

    if (order.orderStatus === 'delivered') {
      timeline.push({
        status: 'Out for Delivery',
        date: new Date(orderDate.getTime() + 6 * 24 * 60 * 60 * 1000),
        completed: true
      });
      timeline.push({
        status: 'Delivered',
        date: new Date(orderDate.getTime() + 7 * 24 * 60 * 60 * 1000),
        completed: true
      });
    } else if (order.orderStatus !== 'cancelled') {
      // Add future estimated dates
      const lastDate = timeline[timeline.length - 1].date;
      if (!timeline.find(t => t.status === 'Shipped')) {
        timeline.push({
          status: 'Shipped',
          date: new Date(lastDate.getTime() + 1 * 24 * 60 * 60 * 1000),
          completed: false
        });
      }
      if (!timeline.find(t => t.status === 'Out for Delivery')) {
        timeline.push({
          status: 'Out for Delivery',
          date: new Date(lastDate.getTime() + 5 * 24 * 60 * 60 * 1000),
          completed: false
        });
      }
      if (!timeline.find(t => t.status === 'Delivered')) {
        timeline.push({
          status: 'Delivered',
          date: new Date(lastDate.getTime() + 7 * 24 * 60 * 60 * 1000),
          completed: false
        });
      }
    }

    return timeline;
  };

  const formatDateTime = (date) => {
    return {
      date: date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' }),
      time: date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
    };
  };

  const OrderTrackingCard = ({ order }) => {
    const timeline = generateTrackingTimeline(order);
    const trackingNumber = order.orderNumber?.replace('EF-', 'TR') || 'TR' + Math.random().toString(36).substr(2, 9).toUpperCase();
    const etaDate = timeline.find(t => t.status === 'Delivered')?.date || new Date(order.createdAt.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    return (
      <div className="bg-white p-6 md:p-8 border border-gray-100 shadow-sm">
        {/* Order Header Info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 pb-6 border-b border-gray-200">
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Order ID</p>
            <p className="font-semibold text-lg">{order.orderNumber}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Tracking</p>
            <p className="font-semibold text-lg">{trackingNumber}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Customer</p>
            <p className="font-semibold text-lg">{order.shippingAddress?.fullName || 'Guest'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 pb-6 border-b border-gray-200">
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Status</p>
            <span className={`inline-block px-3 py-1 text-sm font-medium uppercase rounded ${getStatusColor(order.orderStatus)}`}>
              {order.orderStatus}
            </span>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Payment Status</p>
            <p className={`font-semibold text-lg ${order.isPaid ? 'text-green-600' : 'text-amber-600'}`}>
              {order.isPaid ? 'Paid' : 'Pending'}
            </p>
            <p className="text-xs text-gray-500 mt-1">{'\u20b9'}{Number(order.totalPrice || 0).toFixed(2)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Payment Method</p>
            <p className="font-semibold text-sm">
              {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 
               order.paymentMethod === 'razorpay_checkout' ? 'Razorpay (Online)' :
               order.paymentMethod === 'razorpay_qr' ? 'Razorpay (UPI QR)' :
                order.paymentMethod === 'upi_manual' ? 'UPI Transfer' :
               order.paymentMethod || 'Not Specified'}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">ETA</p>
            <p className="font-semibold text-lg">{etaDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })}</p>
          </div>
        </div>

        {/* Timeline */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold mb-4">Order Timeline</h3>
          <div className="space-y-3">
            {timeline.map((item, index) => {
              const { date, time } = formatDateTime(item.date);
              const isLast = index === timeline.length - 1;
              
              return (
                <div key={index} className="flex items-start space-x-4">
                  <div className="flex flex-col items-center">
                    <div className={`w-4 h-4 rounded-full border-2 ${item.completed ? 'bg-green-500 border-green-500' : 'bg-gray-300 border-gray-300'}`}></div>
                    {!isLast && <div className={`w-0.5 h-16 ${item.completed ? 'bg-green-500' : 'bg-gray-300'}`}></div>}
                  </div>
                  <div className="flex-1 pb-6">
                    <div className="flex items-center justify-between">
                      <p className={`font-medium ${item.completed ? 'text-gray-900' : 'text-gray-500'}`}>
                        {item.status}
                      </p>
                      <div className="text-right">
                        <p className={`text-sm ${item.completed ? 'text-gray-700' : 'text-gray-400'}`}>{date}</p>
                        <p className={`text-xs ${item.completed ? 'text-gray-500' : 'text-gray-400'}`}>{time}</p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Order Items */}
        <div className="mt-8 pt-6 border-t border-gray-200">
          <h3 className="text-lg font-semibold mb-4">Order Items</h3>
          <div className="space-y-3">
            {(Array.isArray(order.items) ? order.items : []).map((item, index) => (
              <div key={index} className="flex gap-4 items-center">
                <img src={item.image} alt={item.name} className="w-16 h-20 object-cover rounded" />
                <div className="flex-1">
                  <p className="font-medium">{item.name}</p>
                  <p className="text-sm text-gray-600">
                    Qty: {item.quantity} | Size: {item.size}
                  </p>
                  <p className="text-[#6366F1] font-bold">₹{item.price}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Download Invoice */}
        <div className="mt-6 pt-6 border-t border-gray-200 flex justify-between items-center">
          <div className="text-sm text-gray-600">
            Need help? <Link to="/contact" className="text-[#6366F1] hover:underline">Contact Support</Link>
          </div>
          <button
            onClick={() => handleDownloadInvoice(order._id, order.orderNumber)}
            className="btn-primary flex items-center space-x-2"
          >
            <Download size={16} />
            <span>Download Invoice</span>
          </button>
        </div>
      </div>
    );
  };

  const normalizedQuery = useMemo(() => normalizeQuery(submittedQuery), [submittedQuery]);
  const matches = useMemo(() => {
    if (!normalizedQuery) return [];
    return orders.filter((order) => {
      const orderNumber = normalizeQuery(order.orderNumber);
      const orderId = normalizeQuery(order._id);
      return orderNumber === normalizedQuery || orderId === normalizedQuery;
    });
  }, [orders, normalizedQuery]);

  if (loading || authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  const showResults = submittedQuery.trim().length > 0;
  const hasOrders = orders.length > 0;
  const guestHasResults = !!guestOrder;
  const guestShowEmpty = showResults && !guestLoading && !guestHasResults && !guestError;

  return (
    <div className="min-h-screen bg-[#F9F5F1]" data-testid="track-order-page">
      <div className="luxury-container py-12">
        <div className="max-w-3xl">
          <h1 className="text-4xl md:text-5xl mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
            Track Order
          </h1>
          <p className="text-gray-600 text-lg">
            Enter your order number to see the latest status and delivery progress.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-8 bg-white p-6 md:p-8 border border-gray-100 shadow-sm"
          data-testid="track-order-form"
        >
          <label className="block text-xs font-semibold uppercase tracking-[0.3em] text-gray-500 mb-3">
            Order Number or ID
          </label>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="e.g. EF-1773381061058"
                className="w-full pl-11 pr-4 py-3 border border-gray-200 focus:border-[#6366F1] outline-none transition-colors"
                data-testid="track-order-input"
              />
            </div>
            <button
              type="submit"
              className="btn-primary"
              data-testid="track-order-submit"
              disabled={guestLoading}
            >
              {guestLoading ? 'Tracking...' : 'Track Order'}
            </button>
          </div>
          {isAuthenticated ? (
            <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-gray-500">
              <span>Use the number from your confirmation email or order history.</span>
              <Link to="/orders" className="text-[#6366F1] hover:underline">
                View order history
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.3em] text-gray-500 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(event) => setContactEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 border border-gray-200 focus:border-[#6366F1] outline-none transition-colors"
                    data-testid="track-order-email"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.3em] text-gray-500 mb-2">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={contactPhone}
                    onChange={(event) => setContactPhone(event.target.value)}
                    placeholder="10-digit phone"
                    className="w-full px-4 py-3 border border-gray-200 focus:border-[#6366F1] outline-none transition-colors"
                    data-testid="track-order-phone"
                  />
                </div>
              </div>
              <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-gray-500">
                <span>Enter the email or phone number used at checkout.</span>
                <Link to="/login" className="text-[#6366F1] hover:underline">
                  Sign in for full order history
                </Link>
              </div>
            </>
          )}
        </form>

        {isAuthenticated ? (
          showResults ? (
          matches.length === 0 ? (
            <div className="mt-10 bg-white p-8 text-center" data-testid="track-order-empty">
              <p className="text-lg text-gray-600 mb-3">
                We couldn&apos;t find an order for &quot;{submittedQuery}&quot;.
              </p>
              <p className="text-sm text-gray-500 mb-6">
                Double-check the number or browse your full order history.
              </p>
              <Link to="/orders" className="btn-primary inline-flex items-center justify-center">
                View Order History
              </Link>
            </div>
          ) : (
            <div className="mt-10 space-y-6" data-testid="track-order-results">
              {matches.map((order) => (
                <OrderTrackingCard key={order._id} order={order} />
              ))}
            </div>
          )
          ) : !hasOrders ? (
          <div className="mt-10 bg-white p-8 text-center" data-testid="track-order-none">
            <p className="text-lg text-gray-600 mb-4">You haven&apos;t placed any orders yet.</p>
            <Link to="/shop" className="btn-primary inline-flex items-center justify-center">
              Start Shopping
            </Link>
          </div>
          ) : (
          <div className="mt-8 text-sm text-gray-600" data-testid="track-order-tip">
            Tip: Enter the order number from your confirmation email to see real-time updates.
          </div>
          )
        ) : (
          <>
            {guestLoading && (
              <div className="mt-10 flex items-center justify-center">
                <div className="loading-spinner"></div>
              </div>
            )}

            {guestError && !guestLoading && (
              <div className="mt-10 bg-white p-8 text-center" data-testid="track-order-error">
                <p className="text-lg text-gray-600 mb-3">{guestError}</p>
                <p className="text-sm text-gray-500 mb-6">
                  Check the order number and contact details, or sign in for order history.
                </p>
                <Link to="/login" className="btn-primary inline-flex items-center justify-center">
                  Sign In
                </Link>
              </div>
            )}

            {guestHasResults && !guestLoading && (
              <div className="mt-10 space-y-6" data-testid="track-order-results">
                {[guestOrder].map((order) => (
                  <OrderTrackingCard key={order.orderNumber || order._id} order={order} />
                ))}
              </div>
            )}

            {guestShowEmpty && (
              <div className="mt-10 bg-white p-8 text-center" data-testid="track-order-empty">
                <p className="text-lg text-gray-600 mb-3">
                  We couldn&apos;t find an order for &quot;{submittedQuery}&quot;.
                </p>
                <p className="text-sm text-gray-500 mb-6">
                  Double-check the number or try signing in for full order history.
                </p>
                <Link to="/login" className="btn-primary inline-flex items-center justify-center">
                  Sign In
                </Link>
              </div>
            )}

            {!showResults && !guestLoading && !guestError && !guestHasResults && (
              <div className="mt-8 text-sm text-gray-600" data-testid="track-order-tip">
                Tip: Keep your order confirmation handy for quick lookup.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default TrackOrder;
