import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import axios from 'axios';
import {
  BadgeCheck,
  ClipboardList,
  Mail,
  PackageCheck,
  RefreshCw,
  ShieldCheck,
  Undo2
} from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL } from '../config';

const SUPPORT_EMAIL = 'elitefashom29@gmail.cpm';

const policyCards = [
  {
    title: '7-Day Window',
    description: 'Start your return or exchange within 7 days of delivery for eligible items.',
    icon: Undo2
  },
  {
    title: 'Exchange Support',
    description: 'Size exchanges are available when the same style is still in stock.',
    icon: RefreshCw
  },
  {
    title: 'Refund Timeline',
    description: 'Approved refunds are processed in 3-5 business days after quality check.',
    icon: ShieldCheck
  }
];

const eligibilityRules = [
  'Products must be unused, unwashed, and returned with original tags and packaging.',
  'Exchange or return requests should be raised within 7 days of delivery.',
  'Items damaged after delivery or used by the customer are not eligible.',
  'Innerwear, grooming products, and final-sale items are not returnable for hygiene reasons.'
];

const exchangeNotes = [
  'Size exchange is available for the same product when stock is available.',
  'Our team confirms the replacement size before the exchange is processed.',
  'If the replacement item costs more, the customer pays the difference.',
  'If the replacement item costs less, the balance is refunded to the original payment method.'
];

const returnSteps = [
  'Keep your order number ready and confirm the item is unused with tags attached.',
  'Fill out the request form below or use the selected order shortcut from My Orders.',
  'Choose return or exchange, mention the issue clearly, and add any size preference if needed.',
  'Our support team shares pickup or shipping instructions after reviewing the request.',
  'Once the item passes quality check, we complete the refund or dispatch the replacement.'
];

const checklistItems = [
  'Order number or invoice',
  'Unused item with tags attached',
  'Pickup address and preferred contact details',
  'Photos if the item arrived damaged or incorrect'
];

const initialFormState = {
  orderNumber: '',
  requestType: 'return',
  reason: 'wrong_size',
  replacementPreference: '',
  details: '',
  conditionConfirmed: false
};

const Returns = () => {
  const location = useLocation();
  const selectedOrder = useMemo(() => {
    const params = new URLSearchParams(location.search);
    return params.get('order') || '';
  }, [location.search]);

  const [requestForm, setRequestForm] = useState(() => ({
    ...initialFormState,
    orderNumber: selectedOrder
  }));
  const [sendingRequest, setSendingRequest] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState(null);

  useEffect(() => {
    if (!selectedOrder) {
      return;
    }

    setRequestForm((current) => ({
      ...current,
      orderNumber: selectedOrder
    }));
  }, [selectedOrder]);

  const isExchangeRequest = requestForm.requestType === 'size_exchange';
  const replacementLabel = 'Preferred size';

  const handleChange = (field) => (event) => {
    const value = field === 'conditionConfirmed' ? event.target.checked : event.target.value;

    setRequestForm((current) => ({
      ...current,
      [field]: value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!requestForm.orderNumber.trim()) {
      toast.error('Enter your order number to start a request.');
      return;
    }

    if (!requestForm.details.trim()) {
      toast.error('Add a short note so support can review your request.');
      return;
    }

    if (isExchangeRequest && !requestForm.replacementPreference.trim()) {
      toast.error(`Enter the ${replacementLabel.toLowerCase()} you want for the exchange.`);
      return;
    }

    if (!requestForm.conditionConfirmed) {
      toast.error('Confirm that the item is unused and has the original tags attached.');
      return;
    }

    setSendingRequest(true);
    setSubmittedRequest(null);

    try {
      const { data } = await axios.post(
        `${API_BASE_URL}/api/returns/request`,
        {
          orderNumber: requestForm.orderNumber.trim(),
          requestType: requestForm.requestType,
          reason: requestForm.reason,
          replacementPreference: requestForm.replacementPreference.trim(),
          details: requestForm.details.trim(),
          conditionConfirmed: requestForm.conditionConfirmed
        }
      );

      setSubmittedRequest(data?.request || null);
      toast.success(data?.message || 'Return or exchange request sent successfully.');
      setRequestForm({
        ...initialFormState,
        orderNumber: selectedOrder
      });
    } catch (error) {
      toast.error(
        error.response?.data?.message || 'Failed to send return or exchange request.'
      );
    } finally {
      setSendingRequest(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F5F1]" data-testid="returns-page">
      <div className="luxury-container py-16 space-y-10">
        <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_0.8fr] gap-8 items-start">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 text-[#8E4B2B] border border-[#E7DDD2]">
              <BadgeCheck size={16} />
              <span className="text-xs uppercase tracking-[0.32em]">Returns Support</span>
            </div>

            <div className="max-w-4xl">
              <h1 className="text-4xl md:text-5xl mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
                Return or exchange products with less hassle
              </h1>
              <p className="text-lg text-gray-600 leading-relaxed">
                Customers can review the policy, check eligibility, and send a support request from
                one place. If the fit is not right or the item arrived with an issue, we guide them
                through the next step quickly.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {policyCards.map((card) => {
                const Icon = card.icon;

                return (
                  <div
                    key={card.title}
                    className="bg-white p-5 rounded-2xl border border-black/5 shadow-sm"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-[#F6ECE5] text-[#A0522D] flex items-center justify-center mb-4">
                      <Icon size={20} />
                    </div>
                    <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D] mb-2">{card.title}</p>
                    <p className="text-gray-700 leading-relaxed">{card.description}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-[#1A1A1A] text-white p-6 md:p-8 rounded-[2rem] shadow-xl" data-testid="returns-order-highlight">
            <p className="text-xs uppercase tracking-[0.35em] text-white/60 mb-3">Ready Before You Start</p>
            <h2 className="text-3xl mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
              Keep these details handy
            </h2>
            <div className="space-y-3 text-white/75">
              {checklistItems.map((item) => (
                <div key={item} className="flex items-start gap-3">
                  <PackageCheck size={18} className="mt-1 shrink-0 text-[#D5B7A5]" />
                  <p>{item}</p>
                </div>
              ))}
            </div>

            {selectedOrder ? (
              <div className="mt-6 p-5 rounded-2xl bg-white/10 border border-white/10">
                <p className="text-xs uppercase tracking-[0.35em] text-white/60 mb-2">Selected Order</p>
                <h3 className="text-2xl mb-2" style={{ fontFamily: "'Playfair Display', serif" }}>
                  Order #{selectedOrder}
                </h3>
                <p className="text-white/75">
                  This order number has been added to the request form automatically.
                </p>
              </div>
            ) : (
              <p className="mt-6 text-white/70">
                Use the return link from your order history to auto-fill the order number here.
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <Link to="/orders" className="btn-primary w-full sm:w-auto text-center">
                My Orders
              </Link>
              <Link
                to="/track-order"
                className="w-full sm:w-auto text-center px-6 py-3 rounded-xl border border-white/20 text-white text-sm font-semibold uppercase tracking-[0.08em] hover:bg-white/10 transition-colors"
              >
                Track Order
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[1.1fr_0.9fr] gap-8">
          <div className="bg-white p-6 md:p-8 rounded-[2rem] shadow-sm border border-black/5">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-[#F6ECE5] text-[#A0522D] flex items-center justify-center">
                <ClipboardList size={22} />
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D] mb-1">Start A Request</p>
                <h2 className="text-3xl" style={{ fontFamily: "'Playfair Display', serif" }}>
                  Return or exchange request
                </h2>
              </div>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit} data-testid="returns-request-form">
              <div>
                <label htmlFor="orderNumber" className="block text-sm font-medium text-gray-700 mb-2">
                  Order number
                </label>
                <input
                  id="orderNumber"
                  type="text"
                  value={requestForm.orderNumber}
                  onChange={handleChange('orderNumber')}
                  placeholder="For example: EF-10245"
                  className="w-full rounded-xl border border-[#E7DDD2] bg-[#FCFAF8] px-4 py-3 text-sm text-gray-700"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="requestType" className="block text-sm font-medium text-gray-700 mb-2">
                    Request type
                  </label>
                  <select
                    id="requestType"
                    value={requestForm.requestType}
                    onChange={handleChange('requestType')}
                    className="w-full rounded-xl border border-[#E7DDD2] bg-[#FCFAF8] px-4 py-3 text-sm text-gray-700"
                  >
                    <option value="return">Return for refund</option>
                    <option value="size_exchange">Size exchange</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="reason" className="block text-sm font-medium text-gray-700 mb-2">
                    Reason
                  </label>
                  <select
                    id="reason"
                    value={requestForm.reason}
                    onChange={handleChange('reason')}
                    className="w-full rounded-xl border border-[#E7DDD2] bg-[#FCFAF8] px-4 py-3 text-sm text-gray-700"
                  >
                    <option value="wrong_size">Wrong size</option>
                    <option value="damaged_item">Damaged on arrival</option>
                    <option value="quality_issue">Quality issue</option>
                    <option value="changed_mind">Changed mind</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              {isExchangeRequest && (
                <div>
                  <label htmlFor="replacementPreference" className="block text-sm font-medium text-gray-700 mb-2">
                    {replacementLabel}
                  </label>
                  <input
                    id="replacementPreference"
                    type="text"
                    value={requestForm.replacementPreference}
                    onChange={handleChange('replacementPreference')}
                    placeholder="For example: Size M"
                    className="w-full rounded-xl border border-[#E7DDD2] bg-[#FCFAF8] px-4 py-3 text-sm text-gray-700"
                  />
                </div>
              )}

              <div>
                <label htmlFor="details" className="block text-sm font-medium text-gray-700 mb-2">
                  What happened?
                </label>
                <textarea
                  id="details"
                  rows="5"
                  value={requestForm.details}
                  onChange={handleChange('details')}
                  placeholder="Mention the item, issue, and anything support should know before pickup or exchange."
                  className="w-full rounded-xl border border-[#E7DDD2] bg-[#FCFAF8] px-4 py-3 text-sm text-gray-700 resize-none"
                />
              </div>

              <label className="flex items-start gap-3 rounded-2xl bg-[#F9F5F1] px-4 py-4 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={requestForm.conditionConfirmed}
                  onChange={handleChange('conditionConfirmed')}
                  className="mt-1 h-4 w-4 accent-[#A0522D]"
                />
                <span>
                  I confirm the product is unused, unwashed, and has the original tags and packaging.
                </span>
              </label>

              <div className="flex flex-col sm:flex-row gap-3 items-center">
                <button
                  type="submit"
                  disabled={sendingRequest}
                  className="btn-primary w-full sm:w-auto disabled:opacity-60"
                >
                  {sendingRequest ? 'Sending...' : 'Send Request'}
                </button>
                <p className="text-sm text-gray-500">
                  Submit the request directly from this page and our support team will review it.
                </p>
              </div>

              {submittedRequest?.requestNumber && (
                <div className="rounded-2xl bg-[#F9F5F1] px-4 py-4 text-sm text-gray-700">
                  Request submitted successfully. Request ID: {submittedRequest.requestNumber}
                </div>
              )}
            </form>
          </div>

          <div className="space-y-6">
            <div className="bg-white p-6 md:p-8 rounded-[2rem] shadow-sm border border-black/5">
              <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D] mb-3">Eligibility</p>
              <h2 className="text-3xl mb-5" style={{ fontFamily: "'Playfair Display', serif" }}>
                Return eligibility
              </h2>
              <div className="space-y-3 text-gray-700">
                {eligibilityRules.map((rule) => (
                  <div key={rule} className="flex items-start gap-3">
                    <ShieldCheck size={18} className="mt-1 shrink-0 text-[#A0522D]" />
                    <p>{rule}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-6 md:p-8 rounded-[2rem] shadow-sm border border-black/5">
              <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D] mb-3">Exchanges</p>
              <h2 className="text-3xl mb-5" style={{ fontFamily: "'Playfair Display', serif" }}>
                Exchange policy
              </h2>
              <div className="space-y-3 text-gray-700">
                {exchangeNotes.map((note) => (
                  <div key={note} className="flex items-start gap-3">
                    <RefreshCw size={18} className="mt-1 shrink-0 text-[#A0522D]" />
                    <p>{note}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 md:p-10 rounded-[2rem] shadow-sm border border-black/5">
          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-10">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-[#A0522D] mb-3">How It Works</p>
              <h2 className="text-3xl mb-5" style={{ fontFamily: "'Playfair Display', serif" }}>
                Easy return or exchange steps
              </h2>
              <div className="space-y-4 text-gray-700">
                {returnSteps.map((step, index) => (
                  <div key={step} className="flex gap-4">
                    <div className="w-9 h-9 shrink-0 flex items-center justify-center rounded-2xl bg-[#F9F5F1] text-[#A0522D] font-semibold">
                      {index + 1}
                    </div>
                    <p className="pt-1">{step}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#F9F5F1] p-6 rounded-[2rem] space-y-5">
              <p className="text-xs uppercase tracking-[0.35em] text-gray-500">Need Help?</p>
              <h3 className="text-2xl" style={{ fontFamily: "'Playfair Display', serif" }}>
                Return request help
              </h3>
              <p className="text-gray-700">
                Send all return and exchange requests to {SUPPORT_EMAIL}. Our team can confirm
                eligibility, share pickup instructions, and help with exchange availability or refund
                updates.
              </p>
              <div className="space-y-3 text-sm text-gray-600">
                <div className="flex items-center gap-3">
                  <Mail size={16} className="text-[#A0522D]" />
                  <span>{SUPPORT_EMAIL}</span>
                </div>
              </div>
              <div className="flex flex-col gap-3 pt-2">
                <Link to="/contact" className="btn-primary text-center">
                  Contact Us
                </Link>
                <Link to="/track-order" className="btn-secondary text-center">
                  Track Order
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Returns;
