import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import {
  BadgeCheck,
  ChevronRight,
  Clock3,
  Copy,
  CreditCard,
  Landmark,
  MoreHorizontal,
  QrCode,
  ShieldCheck,
  Smartphone,
  UserRound,
  WalletCards,
  X
} from 'lucide-react';
import { API_BASE_URL, UPI_ID, UPI_NAME } from '../config';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const formatCurrency = (value) =>
  `Rs. ${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

const getEmailNotificationMessage = (emailNotification) => {
  if (!emailNotification) {
    return 'Payment is confirmed.';
  }

  if (emailNotification.status === 'sent') {
    return `We emailed the invoice to ${emailNotification.recipient}.`;
  }

  if (emailNotification.status === 'failed') {
    return emailNotification.recipient
      ? `Payment is confirmed, but invoice email to ${emailNotification.recipient} failed.`
      : 'Payment is confirmed, but invoice email failed.';
  }

  return 'Payment is confirmed, but no recipient email address was available for invoice delivery.';
};

const paymentMethodLabel = (method) => {
  if (method === 'razorpay_checkout') return 'Razorpay Checkout';
  if (method === 'razorpay_qr') return 'Razorpay UPI QR';
  if (method === 'upi_manual') return 'UPI Transfer';
  if (method === 'cod') return 'Cash on Delivery';
  return method || 'Online Payment';
};

const CHECKOUT_OPTIONS = [
  { id: 'recommended', label: 'Recommended', description: 'Sandbox UPI and cards', icon: Smartphone },
  { id: 'upi', label: 'UPI', description: 'success@razorpay', icon: QrCode },
  { id: 'cards', label: 'Cards', description: 'Mock OTP flow', icon: CreditCard },
  { id: 'netbanking', label: 'Netbanking', description: 'Mock bank page', icon: Landmark },
  { id: 'wallet', label: 'Wallet', description: 'Mock wallet page', icon: WalletCards }
];

const MANUAL_UPI_OPTIONS = [
  { id: 'recommended', label: 'Recommended', description: 'Pay and confirm', icon: QrCode },
  { id: 'upi_id', label: 'UPI ID', description: 'Copy payment address', icon: Smartphone },
  { id: 'confirm', label: 'Confirmation', description: 'Submit the UTR', icon: BadgeCheck }
];

const CHECKOUT_BADGES = {
  upi: [
    { label: 'G', className: 'bg-orange-100 text-orange-600' },
    { label: 'P', className: 'bg-blue-100 text-blue-600' },
    { label: 'P', className: 'bg-black text-white' },
    { label: 'Ph', className: 'bg-violet-100 text-violet-600' },
    { label: 'Pay', className: 'bg-slate-700 text-amber-200' }
  ],
  cards: [
    { label: 'V', className: 'bg-blue-100 text-blue-600' },
    { label: 'MC', className: 'bg-orange-100 text-orange-600' },
    { label: 'AE', className: 'bg-emerald-100 text-emerald-600' },
    { label: 'RU', className: 'bg-sky-100 text-sky-600' }
  ],
  netbanking: [
    { label: 'S', className: 'bg-blue-100 text-blue-600' },
    { label: 'H', className: 'bg-rose-100 text-rose-600' },
    { label: 'IC', className: 'bg-orange-100 text-orange-600' },
    { label: 'AX', className: 'bg-slate-100 text-slate-600' }
  ],
  wallet: [
    { label: 'M', className: 'bg-blue-100 text-blue-600' },
    { label: 'A', className: 'bg-emerald-100 text-emerald-600' }
  ]
};

const buildPseudoQrCells = (seed) => {
  const safeSeed = String(seed || 'elite-fashion');
  const size = 21;

  const isFinderCell = (row, col, top, left) => {
    const within = row >= top && row < top + 7 && col >= left && col < left + 7;
    if (!within) return null;

    const localRow = row - top;
    const localCol = col - left;
    const outer = localRow === 0 || localRow === 6 || localCol === 0 || localCol === 6;
    const inner = localRow >= 2 && localRow <= 4 && localCol >= 2 && localCol <= 4;
    return outer || inner;
  };

  return Array.from({ length: size * size }, (_, index) => {
    const row = Math.floor(index / size);
    const col = index % size;
    const finder =
      isFinderCell(row, col, 0, 0) ??
      isFinderCell(row, col, 0, size - 7) ??
      isFinderCell(row, col, size - 7, 0);

    if (finder !== null) {
      return finder;
    }

    const code = safeSeed.charCodeAt((row * 11 + col * 7) % safeSeed.length);
    return (code + row * 3 + col * 5 + index) % 3 === 0;
  });
};

const Payment = () => {
  const { orderId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { clearCart } = useCart();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);
  const [processing, setProcessing] = useState(false);
  const [qrData, setQrData] = useState(null);
  const [qrError, setQrError] = useState('');
  const [upiReference, setUpiReference] = useState('');
  const [screenshot, setScreenshot] = useState(null);
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [activeOption, setActiveOption] = useState('recommended');
  const [demoCheckoutOpen, setDemoCheckoutOpen] = useState(false);
  const [demoUpiValue, setDemoUpiValue] = useState('success@razorpay');
  const [demoCardNumber, setDemoCardNumber] = useState('5105105105105100');
  const [demoOtp, setDemoOtp] = useState('1234');
  const [paymentConfig, setPaymentConfig] = useState({
    loading: true,
    razorpayEnabled: false,
    razorpayDemoMode: false,
    razorpayKeyId: '',
    upiId: '',
    upiName: '',
    razorpayMode: 'disabled',
    razorpayTestMode: false,
    hasPlaceholderRazorpayCredentials: false
  });
  const razorpayScriptLoaded = typeof window !== 'undefined' && !!window.Razorpay;
  const razorpayAvailable =
    paymentConfig.razorpayDemoMode || (razorpayScriptLoaded && paymentConfig.razorpayEnabled);

  const razorpayKeyId =
    location.state?.razorpayKeyId ||
    paymentConfig.razorpayKeyId ||
    localStorage.getItem('razorpay_key_id') ||
    '';
  const razorpayOrderId = useMemo(() => {
    return (
      location.state?.razorpayOrderId ||
      order?.paymentResult?.razorpay_order_id ||
      ''
    );
  }, [location.state, order]);
  const resolvedUpiId = paymentConfig.upiId || UPI_ID;
  const resolvedUpiName = paymentConfig.upiName || UPI_NAME;
  const razorpayDemoMode = paymentConfig.razorpayDemoMode;
  const razorpayMode = paymentConfig.razorpayMode || (
    razorpayKeyId.startsWith('rzp_test_')
      ? 'test'
      : razorpayKeyId.startsWith('rzp_live_')
        ? 'live'
        : 'disabled'
  );
  const isTestMode = paymentConfig.razorpayTestMode || razorpayMode === 'test' || razorpayDemoMode;
  const isCheckoutPayment = order?.paymentMethod === 'razorpay_checkout';
  const paymentOptions = isCheckoutPayment ? CHECKOUT_OPTIONS : MANUAL_UPI_OPTIONS;
  const paymentUserLabel =
    order?.shippingAddress?.phone || user?.phone || user?.email || 'Elite Fashion customer';
  const currentPaymentMethod = order?.paymentMethod || '';
  const demoCheckoutMethod =
    activeOption === 'cards'
      ? 'card'
      : activeOption === 'netbanking'
        ? 'netbanking'
        : activeOption === 'wallet'
          ? 'wallet'
          : 'upi';
  const qrCells = useMemo(
    () => buildPseudoQrCells(`${order?._id || 'elite'}-${demoCheckoutMethod}-${demoUpiValue}`),
    [order?._id, demoCheckoutMethod, demoUpiValue]
  );

  const openRazorpayCheckout = ({ orderData, orderKeyId, orderGatewayId }) => {
    let paymentHandled = false;

    const options = {
      key: orderKeyId,
      amount: Number(orderData.totalPrice || 0) * 100,
      currency: 'INR',
      name: 'Elite Fashion',
      description: `Order #${orderData.orderNumber}`,
      order_id: orderGatewayId,
      handler: async function (response) {
        try {
          const { data } = await axios.post(`${API_BASE_URL}/api/orders/verify-payment`, {
            orderId: orderData._id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature
          });
          paymentHandled = true;
          setOrder(data.order);
          await clearCart();
          toast.success('Payment verified successfully');
        } catch (error) {
          paymentHandled = true;
          toast.error('Payment verification failed');
        } finally {
          setProcessing(false);
        }
      },
      modal: {
        ondismiss: () => {
          if (paymentHandled) return;
          setProcessing(false);
          toast.info('Payment window closed. You can retry anytime from this page.');
        }
      },
      prefill: {
        name: user?.name || '',
        email: user?.email || '',
        contact: orderData?.shippingAddress?.phone || ''
      },
      theme: {
        color: '#6366F1'
      }
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', () => {
      paymentHandled = true;
      setProcessing(false);
      toast.error('Payment failed. Please try again.');
    });
    rzp.open();
  };

  useEffect(() => {
    const fetchOrder = async () => {
      if (order) return;
      try {
        setLoading(true);
        const { data } = await axios.get(`${API_BASE_URL}/api/orders/${orderId}`);
        setOrder(data);
      } catch (error) {
        toast.error('Unable to load payment details');
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [order, orderId]);

  useEffect(() => {
    const fetchPaymentConfig = async () => {
      try {
        const { data } = await axios.get(`${API_BASE_URL}/api/orders/payment-config`);
        setPaymentConfig({
          loading: false,
          razorpayEnabled: Boolean(data.razorpayEnabled),
          razorpayDemoMode: Boolean(data.razorpayDemoMode),
          razorpayKeyId: data.razorpayKeyId || '',
          upiId: data.upiId || '',
          upiName: data.upiName || '',
          razorpayMode: data.razorpayMode || 'disabled',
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
          razorpayDemoMode: false,
          razorpayKeyId: '',
          upiId: '',
          upiName: '',
          razorpayMode: 'disabled',
          razorpayTestMode: false,
          hasPlaceholderRazorpayCredentials: false
        });
      }
    };

    fetchPaymentConfig();
  }, []);

  useEffect(() => {
    if (!currentPaymentMethod) return;
    setActiveOption('recommended');
  }, [currentPaymentMethod]);

  useEffect(() => {
    const fetchQr = async () => {
      if (!order || order.paymentMethod !== 'razorpay_qr') return;
      const storedImageUrl =
        order.paymentResult?.razorpay_qr_image_url || order.paymentResult?.upi_qr_image_url;
      if (storedImageUrl) {
        setQrError('');
        setQrData({
          imageUrl: storedImageUrl,
          paymentUrl: order.paymentResult?.upi_payment_url || '',
          source: order.paymentResult?.qr_source || 'stored'
        });
        return;
      }

      try {
        setQrError('');
        const { data } = await axios.post(`${API_BASE_URL}/api/orders/${order._id}/qr`);
        setQrData(data);
      } catch (error) {
        const message = error.response?.data?.message || 'Failed to generate QR code';
        setQrError(message);
        toast.error(message);
      }
    };

    fetchQr();
  }, [order]);

  const handleRazorpayCheckout = async () => {
    if (razorpayDemoMode) {
      setDemoCheckoutOpen(true);
      return;
    }

    if (!razorpayAvailable) {
      toast.error('Razorpay is not available right now. Please try again or choose UPI transfer.');
      return;
    }

    if (!razorpayKeyId || !razorpayOrderId) {
      toast.error('Missing Razorpay configuration. Please retry from checkout.');
      return;
    }

    setProcessing(true);
    openRazorpayCheckout({
      orderData: order,
      orderKeyId: razorpayKeyId,
      orderGatewayId: razorpayOrderId
    });
  };

  const handleDemoCheckoutPayment = async () => {
    if (!order?._id) return;

    if (demoCheckoutMethod === 'upi') {
      const normalized = demoUpiValue.trim().toLowerCase();

      if (normalized === 'failure@razorpay') {
        toast.error('Payment failed. Use success@razorpay to test a successful flow.');
        return;
      }

      if (normalized !== 'success@razorpay') {
        toast.error('Use success@razorpay for a successful Razorpay test payment.');
        return;
      }
    }

    if (demoCheckoutMethod === 'card') {
      const digits = demoCardNumber.replace(/\D/g, '');
      if (!['5105105105105100', '4111111111111111'].includes(digits)) {
        toast.error('Use a supported test card number for the checkout.');
        return;
      }

      if (String(demoOtp || '').trim().length < 4) {
        toast.error('Card payment failed. Use an OTP with at least 4 digits for success.');
        return;
      }
    }

    setProcessing(true);
    try {
      const { data } = await axios.post(`${API_BASE_URL}/api/orders/verify-payment`, {
        orderId: order._id,
        razorpay_order_id: razorpayOrderId || `demo_order_${order._id}`,
        razorpay_payment_id: `demo_pay_${demoCheckoutMethod}_${Date.now()}`,
        razorpay_signature: `demo_signature_${Date.now()}`,
        demo: true
      });

      setOrder(data.order);
      setDemoCheckoutOpen(false);
      await clearCart();
      toast.success('Payment completed successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Payment verification failed');
    } finally {
      setProcessing(false);
    }
  };

  const handleSubmitUpi = async () => {
    if (!order?._id) return;
    const normalizedReference = upiReference.trim();

    if (!normalizedReference) {
      toast.error('Enter the UTR or transaction number after payment');
      return;
    }

    setProcessing(true);
    try {
      const formData = new FormData();
      formData.append('upiReference', normalizedReference);
      if (screenshot) formData.append('screenshot', screenshot);

      const { data } = await axios.post(`${API_BASE_URL}/api/orders/${order._id}/upi`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setOrder(data.order);
      await clearCart();
      toast.success('Payment confirmed successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit UPI payment');
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadInvoice = async () => {
    if (!order?._id) return;
    setInvoiceLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/api/orders/${order._id}/invoice`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `invoice-${order.orderNumber || order._id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      toast.error('Failed to download invoice');
    } finally {
      setInvoiceLoading(false);
    }
  };

  const handleCopyValue = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch (error) {
      toast.error(`Unable to copy ${label.toLowerCase()}`);
    }
  };

  const handleOpenPaymentUrl = () => {
    const paymentUrl = qrData?.paymentUrl;
    if (!paymentUrl) {
      toast.info('Pay using the QR code or copy the UPI ID shown on this page.');
      return;
    }

    window.location.href = paymentUrl;
  };

  const renderCheckoutPanel = () => {
    if (activeOption === 'cards') {
      return (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
                Example Test Card
              </p>
              <p className="mt-3 text-2xl font-semibold tracking-[0.18em] text-slate-900">
                5105 1051 0510 5100
              </p>
              <p className="mt-3 text-sm text-slate-600">
                Razorpay documents this Mastercard as a test card for sandbox payments.
              </p>
              <button
                onClick={() => handleCopyValue('5105105105105100', 'Test card number')}
                className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
              >
                <Copy size={16} />
                Copy card number
              </button>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-[#F8FAFC] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
                Test Rules
              </p>
              <ul className="mt-3 space-y-3 text-sm leading-6 text-slate-600">
                <li>Use any future expiry date.</li>
                <li>Use any random CVV.</li>
                <li>Use a random OTP with 4 to 10 digits for success.</li>
                <li>Use an OTP below 4 digits to simulate failure.</li>
              </ul>
            </div>
          </div>
          <button
            onClick={handleRazorpayCheckout}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#09090F] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#18181f] disabled:cursor-not-allowed disabled:opacity-60"
            disabled={processing || !razorpayAvailable}
          >
            {processing ? 'Opening checkout...' : 'Open Razorpay Checkout'}
            <ChevronRight size={18} />
          </button>
        </div>
      );
    }

    if (activeOption === 'netbanking' || activeOption === 'wallet') {
      const methodLabel = activeOption === 'netbanking' ? 'Netbanking' : 'Wallet';
      return (
        <div className="space-y-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
              {methodLabel}
            </p>
            <h3 className="mt-2 text-2xl font-semibold text-slate-900">
              Mock success and failure screens are built into Razorpay test mode
            </h3>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              In sandbox mode, Razorpay does not redirect to real bank or wallet login portals. It opens a mock success or failure page so you can verify your integration safely.
            </p>
          </div>
          <button
            onClick={handleRazorpayCheckout}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#09090F] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#18181f] disabled:cursor-not-allowed disabled:opacity-60"
            disabled={processing || !razorpayAvailable}
          >
            {processing ? 'Opening checkout...' : `Open ${methodLabel} in Razorpay`}
            <ChevronRight size={18} />
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {!isTestMode && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-2xl font-semibold text-slate-900">Hosted UPI, cards, and more</h3>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Razorpay will show the payment methods available for your account directly in the popup. Customers can choose the method they prefer there.
            </p>
          </div>
        )}
        <button
          onClick={handleRazorpayCheckout}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#09090F] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#18181f] disabled:cursor-not-allowed disabled:opacity-60"
          disabled={processing || !razorpayAvailable}
        >
          {processing ? 'Opening checkout...' : isTestMode ? 'Open Razorpay Test Checkout' : 'Open Razorpay Checkout'}
          <ChevronRight size={18} />
        </button>
      </div>
    );
  };

  const renderUpiHeader = (title, description) => (
    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-indigo-600">
            UPI Payment
          </p>
          <h3 className="mt-2 text-2xl font-semibold text-slate-900">{title}</h3>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 shadow-sm">
          <Clock3 size={14} />
          Manual confirmation
        </div>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
    </div>
  );

  const renderUpiConfirmationForm = () => (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
        Confirm Payment
      </p>
      <h3 className="mt-2 text-2xl font-semibold text-slate-900">
        Enter the UTR or transaction number
      </h3>
      <p className="mt-3 text-sm leading-6 text-slate-600">
        Once you submit the payment reference, the order is marked paid and the invoice email flow runs automatically.
      </p>

      <div className="mt-6 rounded-[28px] border border-slate-200 bg-[#F8FAFC] p-5">
        <label className="block text-sm font-medium text-slate-700">
          UTR / Transaction Number
        </label>
        <input
          type="text"
          value={upiReference}
          onChange={(event) => setUpiReference(event.target.value)}
          className="mt-3 w-full rounded-2xl border border-slate-300 bg-white px-4 py-4 text-base text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
          placeholder="Enter the reference number after payment"
        />
        <div className="mt-5">
          <label className="block text-sm font-medium text-slate-700">
            Screenshot (Optional)
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={(event) => setScreenshot(event.target.files?.[0] || null)}
            className="mt-3 w-full text-sm text-slate-600"
          />
        </div>
        <button
          onClick={handleSubmitUpi}
          className="mt-6 inline-flex w-full items-center justify-center rounded-2xl bg-[#09090F] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#18181f] disabled:cursor-not-allowed disabled:opacity-60"
          disabled={processing}
        >
          {processing ? 'Confirming...' : 'Verify and Pay'}
        </button>
      </div>
    </div>
  );

  const renderUpiPanel = () => {
    if (activeOption === 'upi_id') {
      return (
        <div className="space-y-6">
          {renderUpiHeader(
            'Pay using the UPI ID or app link',
            'Copy the UPI ID below or open the link in a supported app, then submit the UTR here to finish the order.'
          )}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
                  UPI ID
                </p>
                <p className="mt-3 text-2xl font-semibold text-slate-900">{resolvedUpiId}</p>
                <p className="mt-2 text-sm text-slate-600">Payee: {resolvedUpiName}</p>
                <p className="mt-2 text-sm text-slate-600">Amount: {formatCurrency(order.totalPrice)}</p>
              </div>
              <button
                onClick={() => handleCopyValue(resolvedUpiId, 'UPI ID')}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
              >
                <Copy size={16} />
                Copy UPI ID
              </button>
            </div>
          </div>
          {renderUpiConfirmationForm()}
        </div>
      );
    }

    if (activeOption === 'confirm') {
      return (
        <div className="space-y-6">
          {renderUpiHeader(
            'Finish the order after you pay',
            'Use this form after paying through the QR code or UPI app. The reference number is what the backend uses to confirm the payment.'
          )}
          {renderUpiConfirmationForm()}
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {renderUpiHeader(
          order.paymentMethod === 'razorpay_qr'
            ? 'Scan the QR code or pay with UPI ID'
            : 'Pay with the UPI details below',
          'This flow stays inside Elite Fashion. After paying, submit the UTR so your order can be confirmed and invoiced.'
        )}
        <div className="grid gap-4 md:grid-cols-[minmax(220px,280px),1fr]">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
              UPI QR
            </p>
            <div className="mt-4 flex min-h-[240px] items-center justify-center rounded-[28px] bg-[#F8FAFC] p-4">
              {order.paymentMethod === 'razorpay_qr' && qrData?.imageUrl ? (
                <img
                  src={qrData.imageUrl}
                  alt="UPI QR"
                  className="h-56 w-56 object-contain"
                />
              ) : order.paymentMethod === 'razorpay_qr' && qrError ? (
                <p className="text-center text-sm leading-6 text-red-600">{qrError}</p>
              ) : order.paymentMethod === 'razorpay_qr' ? (
                <p className="text-center text-sm text-slate-500">Generating QR code...</p>
              ) : (
                <div className="text-center text-slate-400">
                  <QrCode className="mx-auto h-12 w-12" />
                  <p className="mt-3 text-sm">Use the UPI ID on the right for manual transfer.</p>
                </div>
              )}
            </div>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
              Payment Details
            </p>
            <h3 className="mt-2 text-2xl font-semibold text-slate-900">
              {resolvedUpiId}
            </h3>
            <p className="mt-2 text-sm text-slate-600">Payee: {resolvedUpiName}</p>
            <p className="mt-2 text-sm text-slate-600">Amount: {formatCurrency(order.totalPrice)}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => handleCopyValue(resolvedUpiId, 'UPI ID')}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
              >
                <Copy size={16} />
                Copy UPI ID
              </button>
              <button
                onClick={handleOpenPaymentUrl}
                className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
              >
                <Smartphone size={16} />
                Open payment app
              </button>
            </div>
            {isTestMode && (
              <div className="mt-6 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
                Razorpay sandbox test IDs like <span className="font-semibold">success@razorpay</span> work in Razorpay Checkout mode. This QR/manual flow is confirmed directly in Elite Fashion after you submit the UTR.
              </div>
            )}
          </div>
        </div>
        {renderUpiConfirmationForm()}
      </div>
    );
  };

  const renderDemoCheckoutModal = () => {
    if (!demoCheckoutOpen) return null;

    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 px-4 py-6">
        <div className="relative w-full max-w-5xl overflow-hidden rounded-[32px] border border-indigo-200 bg-white shadow-[0_36px_120px_rgba(15,23,42,0.45)]">
          <div className="pointer-events-none absolute right-[-76px] top-[20px] rotate-45 bg-rose-500 px-24 py-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-white">
            Test Mode
          </div>
          <div className="grid md:grid-cols-[280px,1fr]">
            <div className="bg-[linear-gradient(180deg,_#4F46E5_0%,_#4338CA_60%,_#312E81_100%)] p-6 text-white">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-3xl border border-white/15 bg-white/10 text-2xl font-semibold">
                  E
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-indigo-100">Elite Fashion</p>
                  <h3 className="mt-2 text-2xl font-semibold">Razorpay Checkout</h3>
                </div>
              </div>

              <div className="mt-8 rounded-[24px] border border-white/15 bg-white/10 p-4">
                <p className="text-sm text-indigo-100">Price Summary</p>
                <p className="mt-4 text-4xl font-semibold">{formatCurrency(order.totalPrice)}</p>
              </div>

              <div className="mt-4 rounded-[24px] border border-white/15 bg-white/10 p-4">
                <p className="text-xs uppercase tracking-[0.26em] text-indigo-100">Order</p>
                <p className="mt-3 text-lg font-medium">{order.orderNumber}</p>
                <p className="mt-2 text-sm text-indigo-100">{paymentUserLabel}</p>
              </div>

              <p className="mt-8 text-sm leading-6 text-indigo-100">
                Use this checkout to test the payment flow safely. No real transaction is sent to Razorpay here.
              </p>
            </div>

            <div className="p-6 md:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
                    Payment Options
                  </p>
                  <h3 className="mt-2 text-2xl font-semibold text-slate-900">
                    {demoCheckoutMethod === 'card'
                      ? 'Card Checkout'
                      : demoCheckoutMethod === 'netbanking'
                        ? 'Netbanking Checkout'
                        : demoCheckoutMethod === 'wallet'
                          ? 'Wallet Checkout'
                          : 'UPI Checkout'}
                  </h3>
                </div>
                <button
                  onClick={() => setDemoCheckoutOpen(false)}
                  className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                >
                  Close
                </button>
              </div>

              {demoCheckoutMethod === 'upi' && (
                <div className="mt-6 space-y-5">
                  <div className="rounded-[24px] border border-slate-200 bg-[#F8FAFC] p-5">
                    <p className="text-sm text-slate-600">Pay with UPI ID / Number</p>
                    <input
                      type="text"
                      value={demoUpiValue}
                      onChange={(event) => setDemoUpiValue(event.target.value)}
                      className="mt-4 w-full rounded-2xl border border-slate-300 bg-white px-4 py-4 text-base text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                    />
                  </div>
                  <p className="text-sm text-slate-600">
                    Use <span className="font-semibold">success@razorpay</span> to simulate a successful payment.
                  </p>
                </div>
              )}

              {demoCheckoutMethod === 'card' && (
                <div className="mt-6 space-y-5">
                  <div className="rounded-[24px] border border-slate-200 bg-[#F8FAFC] p-5">
                    <label className="block text-sm font-medium text-slate-700">Card Number</label>
                    <input
                      type="text"
                      value={demoCardNumber}
                      onChange={(event) => setDemoCardNumber(event.target.value)}
                      className="mt-3 w-full rounded-2xl border border-slate-300 bg-white px-4 py-4 text-base text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                    />
                    <label className="mt-5 block text-sm font-medium text-slate-700">OTP</label>
                    <input
                      type="text"
                      value={demoOtp}
                      onChange={(event) => setDemoOtp(event.target.value)}
                      className="mt-3 w-full rounded-2xl border border-slate-300 bg-white px-4 py-4 text-base text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                    />
                  </div>
                  <p className="text-sm text-slate-600">
                    Use <span className="font-semibold">5105105105105100</span> or <span className="font-semibold">4111111111111111</span>. Any OTP with 4 or more digits succeeds.
                  </p>
                </div>
              )}

              {(demoCheckoutMethod === 'netbanking' || demoCheckoutMethod === 'wallet') && (
                <div className="mt-6 rounded-[24px] border border-slate-200 bg-[#F8FAFC] p-5">
                  <p className="text-sm leading-6 text-slate-600">
                    This test flow skips the real external bank or wallet screens and lets you complete the order locally.
                  </p>
                </div>
              )}

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <button
                  onClick={() => setDemoCheckoutOpen(false)}
                  className="inline-flex items-center justify-center rounded-2xl border border-slate-200 px-6 py-4 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDemoCheckoutPayment}
                  className="inline-flex flex-1 items-center justify-center rounded-2xl bg-[#09090F] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#18181f] disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={processing}
                >
                  {processing ? 'Verifying...' : 'Verify and Pay'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderStyledDemoCheckoutModal = () => {
    if (!demoCheckoutOpen) return null;

    const methodTitle =
      demoCheckoutMethod === 'card'
        ? 'Cards'
        : demoCheckoutMethod === 'netbanking'
          ? 'Netbanking'
          : demoCheckoutMethod === 'wallet'
            ? 'Wallet'
            : 'UPI QR';

    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/65 px-4 py-6 backdrop-blur-[1px]">
        <div className="relative w-full max-w-[980px] overflow-hidden rounded-[24px] border border-[#2F6BFF] bg-white shadow-[0_36px_120px_rgba(15,23,42,0.45)]">
          <div className="pointer-events-none absolute right-[-84px] top-[26px] rotate-45 bg-rose-500 px-24 py-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-white">
            Test Mode
          </div>

          <div className="grid min-h-[486px] md:grid-cols-[252px,1fr]">
            <div className="relative overflow-hidden bg-[linear-gradient(180deg,_#2F6BFF_0%,_#2460E8_54%,_#1C57D6_100%)] p-4 text-white">
              <div className="absolute inset-x-0 bottom-0 h-56 bg-[linear-gradient(155deg,_transparent_18%,_rgba(14,31,98,0.2)_18%,_rgba(14,31,98,0.2)_42%,_transparent_42%)]" />
              <div className="relative">
                <div className="flex items-center gap-3 px-2 py-2">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF4C7] text-sm font-bold text-slate-900">
                    E
                  </div>
                  <p className="text-[1.6rem] font-semibold tracking-tight text-white">Elite Fashion</p>
                </div>

                <div className="mt-4 rounded-[14px] bg-[#E9F0FF] p-5 text-slate-900">
                  <p className="text-sm font-medium">Price Summary</p>
                  <p className="mt-3 text-[2rem] font-semibold leading-none">
                    {formatCurrency(order.totalPrice).replace('.00', '')}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between rounded-[14px] bg-white px-4 py-3 text-slate-700 shadow-sm">
                  <div className="flex items-center gap-3">
                    <UserRound size={16} className="text-[#2F6BFF]" />
                    <span className="text-sm">Using as {paymentUserLabel}</span>
                  </div>
                  <ChevronRight size={16} className="text-[#2F6BFF]" />
                </div>

                <div className="mt-12 flex h-[185px] items-end justify-end">
                  <div className="relative h-36 w-32">
                    <div className="absolute bottom-0 right-0 h-28 w-20 rounded-tl-[18px] rounded-tr-[18px] bg-white/90" />
                    <div className="absolute bottom-0 right-16 h-20 w-16 rounded-tl-[16px] rounded-tr-[16px] bg-white/75" />
                    <div className="absolute bottom-10 right-10 h-14 w-14 rounded-full border-4 border-white/80" />
                  </div>
                </div>

                <p className="mt-2 text-sm text-white/90">Secured by Razorpay</p>
              </div>
            </div>

            <div className="flex flex-col bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 text-slate-600">
                <div className="w-16" />
                <p className="text-sm font-semibold">Payment Options</p>
                <div className="flex items-center gap-3">
                  <button className="text-slate-500 hover:text-slate-800">
                    <MoreHorizontal size={18} />
                  </button>
                  <button
                    onClick={() => setDemoCheckoutOpen(false)}
                    className="text-slate-500 transition hover:text-slate-800"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              <div className="grid flex-1 md:grid-cols-[230px,1fr]">
                <div className="border-r border-slate-100 bg-[#EEF4FF]">
                  {paymentOptions.map((option) => {
                    const badges =
                      option.id === 'recommended' || option.id === 'upi'
                        ? CHECKOUT_BADGES.upi
                        : option.id === 'cards'
                          ? CHECKOUT_BADGES.cards
                          : option.id === 'netbanking'
                            ? CHECKOUT_BADGES.netbanking
                            : CHECKOUT_BADGES.wallet;
                    const isActive = activeOption === option.id;

                    return (
                      <button
                        key={option.id}
                        onClick={() => setActiveOption(option.id)}
                        className={`flex w-full items-center justify-between px-4 py-5 text-left transition ${
                          isActive ? 'bg-white text-slate-900' : 'text-slate-700 hover:bg-white/70'
                        }`}
                      >
                        <span className="text-[1.05rem] font-medium">{option.label}</span>
                        <div className="flex items-center gap-1">
                          {badges.slice(0, 4).map((badge) => (
                            <span
                              key={`${option.id}-${badge.label}`}
                              className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[9px] font-semibold ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col px-6 py-5">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-[1.05rem] font-semibold text-slate-700">{methodTitle}</h3>
                    <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
                      <Clock3 size={12} />
                      11:51
                    </div>
                  </div>

                  {(demoCheckoutMethod === 'upi' || activeOption === 'recommended') && (
                    <>
                      <div className="rounded-[16px] bg-[#F5F8FF] p-4">
                        <div className="grid gap-4 md:grid-cols-[145px,1fr]">
                          <div className="rounded-[12px] bg-white p-3 shadow-sm">
                            <div
                              className="grid aspect-square gap-[2px] rounded-[10px] bg-white"
                              style={{ gridTemplateColumns: 'repeat(21, minmax(0, 1fr))' }}
                            >
                              {qrCells.map((filled, index) => (
                                <div
                                  key={`qr-${index}`}
                                  className={filled ? 'bg-black' : 'bg-white'}
                                />
                              ))}
                            </div>
                          </div>
                          <div className="flex flex-col justify-center">
                            <p className="text-sm text-slate-500">Scan the QR using any UPI App</p>
                            <div className="mt-4 flex flex-wrap gap-2">
                              {CHECKOUT_BADGES.upi.map((badge) => (
                                <span
                                  key={`upi-badge-${badge.label}`}
                                  className={`flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-xs font-semibold ${badge.className}`}
                                >
                                  {badge.label}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-8">
                        <p className="mb-3 text-sm font-medium text-slate-600">Pay with UPI ID / Number</p>
                        <div className="rounded-[18px] border border-slate-200 p-4">
                          <input
                            type="text"
                            value={demoUpiValue}
                            onChange={(event) => setDemoUpiValue(event.target.value)}
                            className="w-full rounded-[14px] border border-slate-300 bg-[#EAF1FF] px-4 py-4 text-lg text-slate-900 outline-none transition focus:border-[#2F6BFF]"
                            placeholder="success@razorpay"
                          />
                          <button
                            onClick={handleDemoCheckoutPayment}
                            className="mt-4 inline-flex w-full items-center justify-center rounded-[14px] bg-[#060816] px-6 py-4 text-base font-semibold text-white transition hover:bg-[#11152a] disabled:cursor-not-allowed disabled:opacity-60"
                            disabled={processing}
                          >
                            {processing ? 'Processing...' : 'Verify and Pay'}
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  {demoCheckoutMethod === 'card' && (
                    <div className="rounded-[16px] bg-[#F5F8FF] p-5">
                      <div className="grid gap-4">
                        <div>
                          <label className="block text-sm font-medium text-slate-600">Card Number</label>
                          <input
                            type="text"
                            value={demoCardNumber}
                            onChange={(event) => setDemoCardNumber(event.target.value)}
                            className="mt-2 w-full rounded-[14px] border border-slate-300 bg-white px-4 py-4 text-lg text-slate-900 outline-none transition focus:border-[#2F6BFF]"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-slate-600">OTP</label>
                          <input
                            type="text"
                            value={demoOtp}
                            onChange={(event) => setDemoOtp(event.target.value)}
                            className="mt-2 w-full rounded-[14px] border border-slate-300 bg-white px-4 py-4 text-lg text-slate-900 outline-none transition focus:border-[#2F6BFF]"
                          />
                        </div>
                        <button
                          onClick={handleDemoCheckoutPayment}
                          className="inline-flex w-full items-center justify-center rounded-[14px] bg-[#060816] px-6 py-4 text-base font-semibold text-white transition hover:bg-[#11152a] disabled:cursor-not-allowed disabled:opacity-60"
                          disabled={processing}
                        >
                          {processing ? 'Processing...' : 'Verify and Pay'}
                        </button>
                      </div>
                    </div>
                  )}

                  {(demoCheckoutMethod === 'netbanking' || demoCheckoutMethod === 'wallet') && (
                    <div className="rounded-[16px] bg-[#F5F8FF] p-5">
                      <div className="rounded-[14px] bg-white p-5 shadow-sm">
                        <div className="flex flex-wrap gap-2">
                          {methodBadges.map((badge) => (
                            <span
                              key={`method-badge-${badge.label}`}
                              className={`flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-xs font-semibold ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          ))}
                        </div>
                        <p className="mt-4 text-sm leading-6 text-slate-600">
                          Continue with this test flow to simulate a successful Razorpay {methodTitle.toLowerCase()} payment for the order.
                        </p>
                        <button
                          onClick={handleDemoCheckoutPayment}
                          className="mt-5 inline-flex w-full items-center justify-center rounded-[14px] bg-[#060816] px-6 py-4 text-base font-semibold text-white transition hover:bg-[#11152a] disabled:cursor-not-allowed disabled:opacity-60"
                          disabled={processing}
                        >
                          {processing ? 'Processing...' : 'Verify and Pay'}
                        </button>
                      </div>
                    </div>
                  )}

                  <p className="mt-auto pt-4 text-center text-xs text-slate-400">
                    By proceeding, I agree to Razorpay&apos;s Privacy Notice
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#EEF2FF] flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-[#EEF2FF] flex items-center justify-center">
        <p className="text-gray-600">Unable to load order details.</p>
      </div>
    );
  }

  if (order.isPaid) {
    return (
      <div className="min-h-screen bg-[#F9F5F1]" data-testid="payment-success-page">
        <div className="luxury-container py-16">
          <div className="max-w-3xl bg-white p-8 md:p-12 shadow-sm border border-gray-100">
            <p className="text-xs uppercase tracking-[0.3em] text-gray-500 mb-3">Payment Confirmed</p>
            <h1 className="text-4xl md:text-5xl mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
              Your payment is successful
            </h1>
            <p className="text-gray-600 mb-6">
              {getEmailNotificationMessage(order.emailNotification)}
            </p>

            {order.emailNotification?.status === 'failed' && order.emailNotification?.errorMessage && (
              <div className="mb-6 border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                {order.emailNotification.errorMessage}
              </div>
            )}

            <div className="bg-[#F9F5F1] p-6 mb-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <p className="text-sm text-gray-600">Order Number</p>
                  <p className="text-lg font-semibold">{order.orderNumber}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Paid</p>
                  <p className="text-lg font-semibold text-[#6366F1]">{formatCurrency(order.totalPrice)}</p>
                </div>
              </div>
              {order.emailNotification?.recipient && (
                <div className="mt-4 border-t border-gray-200 pt-4">
                  <p className="text-sm text-gray-600">Invoice Email</p>
                  <p className="text-sm font-medium">{order.emailNotification.recipient}</p>
                </div>
              )}
            </div>

            <div className="flex flex-col md:flex-row gap-4">
              <button
                onClick={handleDownloadInvoice}
                className="btn-primary w-full md:w-auto"
                disabled={invoiceLoading}
              >
                {invoiceLoading ? 'Downloading...' : 'Download Invoice'}
              </button>
              <button onClick={() => navigate('/orders')} className="btn-secondary w-full md:w-auto">
                View Orders
              </button>
              <button onClick={() => navigate('/shop')} className="btn-secondary w-full md:w-auto">
                Continue Shopping
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(129,140,248,0.24),_transparent_38%),linear-gradient(180deg,_#EEF2FF_0%,_#F8FAFC_54%,_#EEF2FF_100%)]" data-testid="payment-page">
      <div className="luxury-container py-10 md:py-14">
        <div className="mb-8 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.34em] text-indigo-600">
            Payment Center
          </p>
          <h1 className="mt-3 text-4xl md:text-5xl text-slate-900" style={{ fontFamily: "'Playfair Display', serif" }}>
            Complete your order payment
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            This screen now keeps the order summary, Razorpay test credentials, QR options, and payment confirmation flow in one place.
          </p>
        </div>

        <div className="relative overflow-hidden rounded-[34px] border border-indigo-200 bg-white shadow-[0_32px_90px_rgba(79,70,229,0.20)]">
          {isCheckoutPayment && isTestMode && (
            <div className="pointer-events-none absolute right-[-78px] top-[24px] z-10 rotate-45 bg-rose-500 px-24 py-3 text-xs font-semibold uppercase tracking-[0.32em] text-white shadow-lg">
              Test Mode
            </div>
          )}

          <div className="grid lg:grid-cols-[320px,1fr]">
            <aside className="relative overflow-hidden bg-[linear-gradient(180deg,_#4F46E5_0%,_#4338CA_58%,_#312E81_100%)] p-8 text-white">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,_rgba(255,255,255,0.18),_transparent_30%)]" />
              <div className="relative">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-3xl border border-white/15 bg-white/10 text-3xl font-semibold">
                    E
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-indigo-100">Elite Fashion</p>
                    <h2 className="mt-2 text-3xl font-semibold">
                      {isCheckoutPayment ? 'Razorpay Checkout' : 'UPI Payment'}
                    </h2>
                  </div>
                </div>

                <div className="mt-8 rounded-[28px] border border-white/15 bg-white/10 p-5 backdrop-blur">
                  <p className="text-sm text-indigo-100">Price Summary</p>
                  <p className="mt-4 text-4xl font-semibold">{formatCurrency(order.totalPrice)}</p>
                  <p className="mt-3 text-sm text-indigo-100">Order #{order.orderNumber}</p>
                </div>

                <div className="mt-4 rounded-[24px] border border-white/15 bg-white/10 p-4 backdrop-blur">
                  <p className="text-xs uppercase tracking-[0.28em] text-indigo-100">Using As</p>
                  <p className="mt-3 text-lg font-medium">{paymentUserLabel}</p>
                </div>

                <div className="mt-10 rounded-[28px] border border-white/15 bg-white/10 p-5 backdrop-blur">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="mt-1 h-5 w-5 text-indigo-100" />
                    <div>
                      <p className="text-sm font-semibold text-white">Payment Flow</p>
                      <p className="mt-2 text-sm leading-6 text-indigo-100">
                        {isCheckoutPayment
                          ? isTestMode
                            ? 'Hosted Razorpay sandbox with UPI, card, wallet, and mock success or failure screens.'
                            : 'Hosted Razorpay checkout secured by your configured gateway keys.'
                          : 'Manual UPI confirmation flow with QR support and invoice delivery after payment confirmation.'}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="mt-12 text-sm text-indigo-100">
                  {isCheckoutPayment ? 'Secured by Razorpay' : 'Secured by Elite Fashion'}
                </p>
              </div>
            </aside>

            <section className="bg-white">
              <div className="flex flex-col gap-4 border-b border-slate-100 px-6 py-5 md:flex-row md:items-center md:justify-between md:px-8">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
                    Payment Options
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold text-slate-900">
                    {paymentMethodLabel(order.paymentMethod)}
                  </h2>
                </div>
                <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-slate-600">
                  <Clock3 size={14} />
                  {isCheckoutPayment
                    ? isTestMode
                      ? 'Sandbox ready'
                      : 'Hosted flow'
                    : 'Awaiting confirmation'}
                </div>
              </div>

              <div className="grid lg:grid-cols-[280px,1fr]">
                <div className="border-b border-slate-100 bg-[#F8FAFF] p-5 lg:border-b-0 lg:border-r lg:border-slate-100">
                  <div className="space-y-3">
                    {paymentOptions.map((option) => {
                      const Icon = option.icon;
                      const isActive = activeOption === option.id;

                      return (
                        <button
                          key={option.id}
                          onClick={() => setActiveOption(option.id)}
                          className={`flex w-full items-center justify-between rounded-[24px] border px-4 py-4 text-left transition ${
                            isActive
                              ? 'border-indigo-200 bg-white shadow-sm'
                              : 'border-transparent bg-transparent hover:border-slate-200 hover:bg-white'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div className={`mt-1 flex h-11 w-11 items-center justify-center rounded-2xl ${
                              isActive ? 'bg-indigo-100 text-indigo-700' : 'bg-white text-slate-500'
                            }`}>
                              <Icon size={18} />
                            </div>
                            <div>
                              <p className="text-lg font-medium text-slate-900">{option.label}</p>
                              <p className="mt-1 text-sm text-slate-500">{option.description}</p>
                            </div>
                          </div>
                          <ChevronRight className={`h-5 w-5 ${isActive ? 'text-indigo-600' : 'text-slate-300'}`} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-6 md:p-8">
                  {isCheckoutPayment ? renderCheckoutPanel() : renderUpiPanel()}
                </div>
              </div>
            </section>
          </div>
        </div>
        {renderStyledDemoCheckoutModal()}
      </div>
    </div>
  );
};

export default Payment;
