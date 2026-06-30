import React, { useEffect, useMemo, useState } from 'react';
import { Filter, Truck, Search } from 'lucide-react';
import axios from 'axios';
import { API_BASE_URL } from '../../config';
import { toast } from 'sonner';

const statusOptions = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/orders`);
      setOrders(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (orderId, nextStatus) => {
    try {
      const { data } = await axios.put(`${API_BASE_URL}/api/admin/orders/${orderId}/status`, {
        orderStatus: nextStatus
      });
      setOrders((prev) => prev.map((order) => (order._id === orderId ? { ...order, ...data } : order)));
      toast.success('Order status updated');
    } catch (error) {
      console.error('Error updating order status:', error);
      toast.error(error.response?.data?.message || 'Failed to update status');
    }
  };

  const filteredOrders = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return orders;
    return orders.filter((order) => {
      const id = (order.orderNumber || order._id || '').toLowerCase();
      const customer =
        order.user?.name?.toLowerCase() ||
        order.user?.email?.toLowerCase() ||
        order.shippingAddress?.fullName?.toLowerCase() ||
        '';
      return id.includes(term) || customer.includes(term);
    });
  }, [orders, searchTerm]);

  const openOrders = orders.filter((order) =>
    ['pending', 'confirmed', 'processing'].includes(order.orderStatus)
  ).length;
  const readyToShip = orders.filter((order) => ['processing', 'confirmed'].includes(order.orderStatus)).length;
  const completed = orders.filter((order) => order.orderStatus === 'delivered').length;

  const formatCurrency = (value) =>
    `Rs. ${Number(value || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;

  const statusStyles = (status) => {
    const normalized = (status || '').toLowerCase();
    if (normalized.includes('pending')) return 'bg-[#F4EDE6] text-[#A0522D]';
    if (normalized.includes('cancel')) return 'bg-[#F4E4E1] text-[#7A2E1F]';
    if (normalized.includes('ship') || normalized.includes('deliver')) return 'bg-[#E7F1EA] text-[#2F5C46]';
    return 'bg-[#EFEFEF] text-[#1A1A1A]';
  };

  const formatStatusLabel = (status) =>
    (status || 'pending')
      .split(' ')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');

  return (
    <div className="space-y-8" data-testid="admin-orders">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Fulfillment</p>
          <h1 className="text-3xl md:text-4xl mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
            Orders
          </h1>
          <p className="text-sm text-[#1A1A1A]/60 mt-2">
            Track fulfillment status, shipping cadence, and customer communication.
          </p>
        </div>
        <button
          type="button"
          className="flex items-center gap-2 bg-[#A0522D] text-white px-4 py-2 text-xs uppercase tracking-[0.3em] rounded-sm transition-all duration-300 hover:bg-[#7A3E22]"
        >
          <Truck className="h-4 w-4" />
          Create Shipment
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: 'Open Orders', value: openOrders.toLocaleString('en-IN'), detail: 'Need confirmation' },
          { label: 'Ready to Ship', value: readyToShip.toLocaleString('en-IN'), detail: 'Packed and labeled' },
          { label: 'Completed', value: completed.toLocaleString('en-IN'), detail: 'Delivered this cycle' }
        ].map((item) => (
          <div
            key={item.label}
            className="bg-white border border-black/5 rounded-sm p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]"
          >
            <p className="text-xs uppercase tracking-[0.3em] text-[#1A1A1A]/50">{item.label}</p>
            <p className="text-3xl font-semibold mt-4">{item.value}</p>
            <p className="text-sm text-[#1A1A1A]/60 mt-2">{item.detail}</p>
          </div>
        ))}
      </div>

      <section className="bg-white border border-black/5 rounded-sm p-6 md:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Order Queue</p>
            <h2 className="text-2xl font-semibold mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
              Recent Orders
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 border-b border-black/10 py-2">
              <Search className="h-4 w-4 text-[#1A1A1A]/50" />
              <input
                type="search"
                placeholder="Search orders"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="bg-transparent text-sm uppercase tracking-[0.2em] placeholder:text-[#1A1A1A]/40 focus:outline-none"
              />
            </div>
            <button
              type="button"
              className="flex items-center gap-2 border border-black/10 px-4 py-2 text-xs uppercase tracking-[0.3em] rounded-sm transition-all duration-300 hover:border-[#A0522D] hover:text-[#A0522D]"
            >
              <Filter className="h-4 w-4" />
              Filters
            </button>
          </div>
        </div>
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="loading-spinner"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-black/5 text-left text-xs uppercase tracking-[0.2em] text-[#1A1A1A]/60">
                  <th className="py-3 px-4">Order</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4">Placed</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => {
                  const orderId = order.orderNumber || order._id;
                  const customer =
                    order.user?.name ||
                    order.user?.email ||
                    order.shippingAddress?.fullName ||
                    'Guest';
                  return (
                    <tr key={order._id} className="border-b border-black/5">
                      <td className="py-3 px-4">
                        <p className="font-medium">{orderId}</p>
                        <p className="text-xs uppercase tracking-[0.2em] text-[#1A1A1A]/50 mt-1">
                          {order.paymentMethod || 'Online Payment'}
                        </p>
                      </td>
                      <td className="py-3 px-4">{customer}</td>
                      <td className="py-3 px-4 text-[#A0522D] font-medium">
                        {formatCurrency(order.totalPrice)}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-3 py-1 text-xs uppercase tracking-[0.2em] rounded-sm ${
                          order.isPaid ? 'bg-[#E7F1EA] text-[#2F5C46]' : 'bg-[#F4EDE6] text-[#A0522D]'
                        }`}>
                          {order.isPaid ? 'Paid' : 'Pending'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-2">
                          <span
                            className={`px-3 py-1 text-xs uppercase tracking-[0.2em] rounded-sm ${statusStyles(
                              order.orderStatus
                            )}`}
                          >
                            {formatStatusLabel(order.orderStatus)}
                          </span>
                          <select
                            value={order.orderStatus || 'pending'}
                            onChange={(event) => handleStatusChange(order._id, event.target.value)}
                            className="bg-transparent border border-black/10 text-xs uppercase tracking-[0.2em] px-2 py-2 rounded-sm"
                          >
                            {statusOptions.map((status) => (
                              <option key={status} value={status}>
                                {formatStatusLabel(status)}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!loading && filteredOrders.length === 0 && (
                  <tr>
                    <td className="py-8 px-4 text-center text-[#1A1A1A]/60" colSpan="6">
                      No orders yet. New orders will appear here.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default Orders;
