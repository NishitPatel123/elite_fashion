import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { Download, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

const formatCurrency = (value) =>
  `Rs. ${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrders();
  }, []);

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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9F5F1]" data-testid="orders-page">
      <div className="luxury-container py-12">
        <h1 className="text-4xl md:text-5xl mb-8" style={{ fontFamily: "'Playfair Display', serif" }} data-testid="orders-heading">
          My Orders
        </h1>

        {orders.length === 0 ? (
          <div className="text-center py-20 bg-white" data-testid="no-orders-message">
            <p className="text-xl text-gray-600 mb-6">You haven't placed any orders yet</p>
            <Link to="/shop">
              <button className="btn-primary">Start Shopping</button>
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => (
              <div key={order._id} className="bg-white p-6" data-testid="order-card">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
                  <div>
                    <p className="text-sm text-gray-600">Order #{order.orderNumber}</p>
                    <p className="text-sm text-gray-600">
                      {new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric'
                      })}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 mt-4 md:mt-0">
                    <span className={`px-3 py-1 text-xs font-medium uppercase rounded ${getStatusColor(order.orderStatus)}`} data-testid="order-status">
                      {order.orderStatus}
                    </span>
                    <span className="px-3 py-1 text-xs font-medium uppercase rounded bg-[#F9F5F1] text-[#A0522D]">
                      {order.isPaid ? 'Paid' : 'Payment Pending'}
                    </span>
                    {order.orderStatus !== 'cancelled' && (
                      <Link
                        to={`/returns?order=${encodeURIComponent(order.orderNumber || order._id)}`}
                        className="text-[#A0522D] hover:underline text-sm flex items-center space-x-1"
                        data-testid="return-exchange-link"
                      >
                        <RefreshCw size={16} />
                        <span>Return / Exchange</span>
                      </Link>
                    )}
                    <button
                      onClick={() => handleDownloadInvoice(order._id, order.orderNumber)}
                      className="text-[#6366F1] hover:underline text-sm flex items-center space-x-1"
                      data-testid="download-invoice-button"
                    >
                      <Download size={16} />
                      <span>Invoice</span>
                    </button>
                  </div>
                </div>

                <div className="border-t border-gray-200 pt-4 space-y-3">
                  {order.items.map((item, index) => (
                    <div key={index} className="flex gap-4" data-testid="order-item">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-16 h-20 object-cover"
                      />
                      <div className="flex-1">
                        <p className="font-medium">{item.name}</p>
                        <p className="text-sm text-gray-600">
                          Qty: {item.quantity} | Size: {item.size}
                        </p>
                        <p className="text-[#6366F1] font-bold">{formatCurrency(item.price)}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-gray-200 mt-4 pt-4 flex justify-between items-center">
                  <span className="font-medium">Total Amount</span>
                  <span className="text-xl font-bold text-[#6366F1]" data-testid="order-total">
                    {formatCurrency(order.totalPrice)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Orders;
