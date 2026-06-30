import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { toast } from 'sonner';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const paymentMethodLabel = (method) => {
  if (method === 'razorpay_checkout') return 'Razorpay Checkout';
  if (method === 'razorpay_qr') return 'Razorpay UPI QR';
  if (method === 'upi_manual') return 'UPI Transfer';
  if (method === 'cod') return 'Cash on Delivery';
  return method || 'Payment';
};

const getRazorpayModeLabel = (paymentConfig) => {
  if (paymentConfig.razorpayDemoMode) return 'Test Mode';
  if (paymentConfig.razorpayTestMode) return 'Test Mode';
  if (paymentConfig.razorpayMode === 'live') return 'Live Mode';
  return 'Online Payments';
};

const formatCurrency = (value) =>
  `Rs. ${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

const getEmailNotificationMessage = (emailNotification) => {
  if (!emailNotification) {
    return 'We received your order.';
  }

  if (emailNotification.status === 'sent') {
    return `Invoice sent to ${emailNotification.recipient}.`;
  }

  if (emailNotification.status === 'failed') {
    return emailNotification.recipient
      ? `Order is confirmed, but invoice email to ${emailNotification.recipient} failed.`
      : 'Order is confirmed, but invoice email failed.';
  }

  return 'Order is confirmed, but no recipient email address was available for invoice delivery.';
};

const Checkout = () => {
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);
  const [orderCompleted, setOrderCompleted] = useState(false);
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [paymentConfig, setPaymentConfig] = useState({
    loading: true,
    razorpayEnabled: false,
    razorpayKeyId: '',
    upiId: '',
    upiName: '',
    razorpayMode: 'disabled',
    razorpayDemoMode: false,
    razorpayTestMode: false,
    hasPlaceholderRazorpayCredentials: false
  });
  const { cart, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const razorpayScriptLoaded = typeof window !== 'undefined' && !!window.Razorpay;
  const razorpayAvailable =
    paymentConfig.razorpayDemoMode || (razorpayScriptLoaded && paymentConfig.razorpayEnabled);
  const qrPaymentAvailable = Boolean(paymentConfig.upiId || razorpayAvailable);

  const navigateToPaymentPage = (order, extras = {}) => {
    navigate(`/payment/${order._id}`, {
      state: {
        order,
        paymentMethod: order.paymentMethod,
        razorpayKeyId: extras.razorpayKeyId || '',
        razorpayOrderId:
          extras.razorpayOrderId || order.paymentResult?.razorpay_order_id || ''
      }
    });
  };

  useEffect(() => {
    fetchAddresses();
    fetchPaymentConfig();
  }, []);

  const fetchAddresses = async () => {
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/users/addresses`);
      setAddresses(data);
      const defaultAddr = data.find((addr) => addr.isDefault);
      if (defaultAddr) {
        setSelectedAddress(defaultAddr);
      } else if (data.length > 0) {
        setSelectedAddress(data[0]);
      }
    } catch (error) {
      console.error('Error fetching addresses:', error);
    }
  };

  const fetchPaymentConfig = async () => {
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/orders/payment-config`);
      setPaymentConfig({
        loading: false,
        razorpayEnabled: Boolean(data.razorpayEnabled),
        razorpayKeyId: data.razorpayKeyId || '',
        upiId: data.upiId || '',
        upiName: data.upiName || '',
        razorpayMode: data.razorpayMode || 'disabled',
        razorpayDemoMode: Boolean(data.razorpayDemoMode),
        razorpayTestMode: Boolean(data.razorpayTestMode),
        hasPlaceholderRazorpayCredentials: Boolean(data.hasPlaceholderRazorpayCredentials)
      });

      if (data.razorpayKeyId) {
        localStorage.setItem('razorpay_key_id', data.razorpayKeyId);
      }
    } catch (error) {
      console.error('Error fetching payment config:', error);
      setPaymentConfig({
        loading: false,
        razorpayEnabled: false,
        razorpayKeyId: '',
        upiId: '',
        upiName: '',
        razorpayMode: 'disabled',
        razorpayDemoMode: false,
        razorpayTestMode: false,
        hasPlaceholderRazorpayCredentials: false
      });
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddress) {
      toast.error('Please select a delivery address');
      return;
    }

    if (paymentMethod === 'razorpay_checkout' && !razorpayAvailable) {
      toast.error('Razorpay is not available right now. Please choose UPI transfer or Cash on Delivery.');
      return;
    }

    if (paymentMethod === 'razorpay_qr' && !qrPaymentAvailable) {
      toast.error('QR payment is not available right now. Please choose UPI transfer or Cash on Delivery.');
      return;
    }

    setLoading(true);
    try {
      const orderData = {
        items: cart.items.map((item) => ({
          product: item.product._id,
          quantity: item.quantity,
          size: item.size,
          color: item.color
        })),
        shippingAddress: selectedAddress,
        paymentMethod
      };

      const { data } = await axios.post(`${API_BASE_URL}/api/orders`, orderData);

      setOrderPlaced(true);
      setActiveOrder(data.order);

      const resolvedMethod = data.order?.paymentMethod || paymentMethod;
      if (resolvedMethod !== paymentMethod) {
        toast.info(`Payment method switched to ${paymentMethodLabel(resolvedMethod)}`);
      }

      const razorpayKeyId =
        data.razorpayKeyId ||
        paymentConfig.razorpayKeyId ||
        localStorage.getItem('razorpay_key_id') ||
        '';

      if (razorpayKeyId) {
        localStorage.setItem('razorpay_key_id', razorpayKeyId);
      }

      if (resolvedMethod === 'razorpay_checkout') {
        if (paymentConfig.razorpayDemoMode || data.razorpayDemoMode) {
          toast.info('Razorpay checkout is ready. Complete the payment on the payment page.');
          navigateToPaymentPage(data.order, {
            razorpayKeyId: razorpayKeyId || 'rzp_test_demo',
            razorpayOrderId: data.razorpayOrderId
          });
          return;
        }

        if (!razorpayAvailable || !data.razorpayOrderId || !razorpayKeyId) {
          toast.error('Razorpay is not configured. Please retry or choose another method.');
          navigateToPaymentPage(data.order, {
            razorpayKeyId,
            razorpayOrderId: data.razorpayOrderId
          });
          return;
        }

        let paymentFlowHandled = false;
        const redirectToPaymentPage = (message) => {
          if (paymentFlowHandled) return;
          paymentFlowHandled = true;
          if (message) {
            toast[message.type](message.text);
          }
          navigateToPaymentPage(data.order, {
            razorpayKeyId,
            razorpayOrderId: data.razorpayOrderId
          });
        };

        const options = {
          key: razorpayKeyId,
          amount: data.order.totalPrice * 100,
          currency: 'INR',
          name: 'Elite Fashion',
          description: `Order #${data.order.orderNumber}`,
          order_id: data.razorpayOrderId,
          handler: async function (response) {
            try {
              const { data: verification } = await axios.post(
                `${API_BASE_URL}/api/orders/verify-payment`,
                {
                  orderId: data.order._id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature
                }
              );
              paymentFlowHandled = true;
              setActiveOrder(verification.order);
              toast.success('Order placed successfully!');
              await clearCart();
              setOrderCompleted(true);
            } catch (error) {
              redirectToPaymentPage({
                type: 'error',
                text: 'Payment verification failed'
              });
            }
          },
          modal: {
            ondismiss: () => {
              redirectToPaymentPage({
                type: 'info',
                text: 'You can finish the payment from the payment page.'
              });
            }
          },
          prefill: {
            name: user.name,
            email: user.email,
            contact: selectedAddress.phone
          },
          theme: {
            color: '#6366F1'
          }
        };

        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', () => {
          redirectToPaymentPage({
            type: 'error',
            text: 'Payment failed. You can retry on the payment page.'
          });
        });
        rzp.open();
      } else if (resolvedMethod === 'razorpay_qr' || resolvedMethod === 'upi_manual') {
        navigateToPaymentPage(data.order, {
          razorpayKeyId,
          razorpayOrderId: data.razorpayOrderId
        });
      } else {
        toast.success('Order placed successfully!');
        await clearCart();
        setOrderCompleted(true);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create order');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadInvoice = async () => {
    if (!activeOrder?._id) return;
    setInvoiceLoading(true);
    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/orders/${activeOrder._id}/invoice`,
        { responseType: 'blob' }
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `invoice-${activeOrder.orderNumber || activeOrder._id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      toast.error('Failed to download invoice');
    } finally {
      setInvoiceLoading(false);
    }
  };

  if ((!cart || cart.items.length === 0) && !orderPlaced) {
    navigate('/cart');
    return null;
  }

  if (orderCompleted && activeOrder) {
    return (
      <div className="min-h-screen bg-[#F9F5F1]" data-testid="order-confirmation-page">
        <div className="luxury-container py-16">
          <div className="max-w-3xl bg-white p-8 md:p-12 shadow-sm border border-gray-100">
            <p className="text-xs uppercase tracking-[0.3em] text-gray-500 mb-3">
              Order Confirmed
            </p>
            <h1
              className="text-4xl md:text-5xl mb-4"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              Thank you for your purchase
            </h1>
            <p className="text-gray-600 mb-6">
              {getEmailNotificationMessage(activeOrder.emailNotification)}
            </p>

            {activeOrder.emailNotification?.status === 'failed' && activeOrder.emailNotification?.errorMessage && (
              <div className="mb-6 border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                {activeOrder.emailNotification.errorMessage}
              </div>
            )}

            <div className="bg-[#F9F5F1] p-6 mb-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <p className="text-sm text-gray-600">Order Number</p>
                  <p className="text-lg font-semibold">{activeOrder.orderNumber}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Paid</p>
                  <p className="text-lg font-semibold text-[#6366F1]">
                    {formatCurrency(activeOrder.totalPrice)}
                  </p>
                </div>
              </div>
              {activeOrder.emailNotification?.recipient && (
                <div className="mt-4 border-t border-gray-200 pt-4">
                  <p className="text-sm text-gray-600">Invoice Email</p>
                  <p className="text-sm font-medium">{activeOrder.emailNotification.recipient}</p>
                </div>
              )}
            </div>

            <div className="flex flex-col md:flex-row gap-4">
              <button
                onClick={handleDownloadInvoice}
                className="btn-primary w-full md:w-auto"
                disabled={invoiceLoading}
                data-testid="download-invoice-button"
              >
                {invoiceLoading ? 'Downloading...' : 'Download Invoice'}
              </button>
              <button
                onClick={() => navigate('/orders')}
                className="btn-secondary w-full md:w-auto"
              >
                View Orders
              </button>
              <button
                onClick={() => navigate('/shop')}
                className="btn-secondary w-full md:w-auto"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9F5F1]" data-testid="checkout-page">
      <div className="luxury-container py-12">
        <h1
          className="text-4xl md:text-5xl mb-8"
          style={{ fontFamily: "'Playfair Display', serif" }}
          data-testid="checkout-heading"
        >
          Checkout
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-6">
              <h3 className="text-xl font-bold mb-4 uppercase tracking-wider">Delivery Address</h3>
              {addresses.length === 0 ? (
                <p className="text-gray-600">No saved addresses. Please add an address in your profile.</p>
              ) : (
                <div className="space-y-3">
                  {addresses.map((addr) => (
                    <div
                      key={addr._id}
                      onClick={() => setSelectedAddress(addr)}
                      className={`p-4 border cursor-pointer transition-all ${
                        selectedAddress?._id === addr._id
                          ? 'border-[#6366F1] bg-[#F9F5F1]'
                          : 'border-gray-300 hover:border-[#6366F1]'
                      }`}
                      data-testid="address-option"
                    >
                      <p className="font-medium">{addr.fullName}</p>
                      <p className="text-sm text-gray-600">{addr.phone}</p>
                      <p className="text-sm text-gray-600">
                        {addr.addressLine1}, {addr.addressLine2 && `${addr.addressLine2}, `}
                        {addr.city}, {addr.state} - {addr.pincode}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white p-6">
              <h3 className="text-xl font-bold mb-4 uppercase tracking-wider">Payment Method</h3>
              <div className="space-y-3 text-sm text-gray-700">
                <label className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                  />
                  <span>Cash on Delivery</span>
                </label>
                <label className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="razorpay_checkout"
                    checked={paymentMethod === 'razorpay_checkout'}
                    onChange={() => setPaymentMethod('razorpay_checkout')}
                    disabled={!razorpayAvailable}
                  />
                  <span>
                    Razorpay Checkout (UPI, Card, Netbanking)
                    <span className="ml-2 rounded-full bg-gray-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-500">
                      {getRazorpayModeLabel(paymentConfig)}
                    </span>
                  </span>
                </label>
                <label className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="razorpay_qr"
                    checked={paymentMethod === 'razorpay_qr'}
                    onChange={() => setPaymentMethod('razorpay_qr')}
                    disabled={!qrPaymentAvailable}
                  />
                  <span>UPI QR Code</span>
                </label>
                <label className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="upi_manual"
                    checked={paymentMethod === 'upi_manual'}
                    onChange={() => setPaymentMethod('upi_manual')}
                  />
                  <span>UPI Transfer (Manual)</span>
                </label>
                {paymentConfig.loading && (
                  <p className="text-xs text-gray-500">
                    Checking online payment availability...
                  </p>
                )}
                {!paymentConfig.loading && !razorpayAvailable && (
                  <p className="text-xs text-red-500">
                    {paymentConfig.hasPlaceholderRazorpayCredentials
                      ? 'Razorpay checkout is disabled because the API keys in backend/.env are placeholders.'
                      : 'Razorpay checkout is not configured. You can still use UPI QR, UPI transfer, or Cash on Delivery.'}
                  </p>
                )}
              </div>
            </div>

            <div className="bg-white p-6">
              <h3 className="text-xl font-bold mb-4 uppercase tracking-wider">Order Items</h3>
              <div className="space-y-4">
                {cart.items.map((item) => (
                  <div key={item._id} className="flex gap-4" data-testid="checkout-item">
                    <img
                      src={item.product.images[0]}
                      alt={item.product.name}
                      className="w-20 h-24 object-cover"
                    />
                    <div className="flex-1">
                      <h4 className="font-medium">{item.product.name}</h4>
                      <p className="text-sm text-gray-600">
                        Size: {item.size} | Qty: {item.quantity}
                      </p>
                      <p className="text-[#6366F1] font-bold">
                        {formatCurrency(item.price * item.quantity)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white p-6 sticky top-24">
              <h3 className="text-xl font-bold mb-6 uppercase tracking-wider">Order Summary</h3>
              <div className="space-y-4 mb-6">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-medium">{formatCurrency(cart.totalAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className="font-medium">
                    {cart.totalAmount > 1000 ? 'FREE' : formatCurrency(50)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Tax (18%)</span>
                  <span className="font-medium">{formatCurrency(cart.totalAmount * 0.18)}</span>
                </div>
                <div className="border-t border-gray-200 pt-4 flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span className="text-[#6366F1]" data-testid="checkout-total">
                    {formatCurrency(
                      cart.totalAmount + (cart.totalAmount > 1000 ? 0 : 50) + cart.totalAmount * 0.18
                    )}
                  </span>
                </div>
              </div>
              <button
                onClick={handlePlaceOrder}
                disabled={loading || !selectedAddress}
                className="w-full btn-primary disabled:opacity-50"
                data-testid="place-order-button"
              >
                {loading
                  ? 'Processing...'
                  : paymentMethod === 'razorpay_checkout'
                    ? 'Pay Now'
                    : paymentMethod === 'razorpay_qr' || paymentMethod === 'upi_manual'
                      ? 'Continue to Payment'
                      : 'Place Order'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
