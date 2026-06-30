import React, { useState } from 'react';
import { Mail, MessageSquareText, Send, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

const SUPPORT_EMAIL = 'elitefashom29@gmail.cpm';

const initialFormState = {
  firstName: '',
  lastName: '',
  phone: '',
  email: '',
  message: ''
};

const Contact = () => {
  const [formData, setFormData] = useState(initialFormState);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (field) => (event) => {
    setFormData((current) => ({
      ...current,
      [field]: event.target.value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!formData.firstName.trim() || !formData.email.trim() || !formData.message.trim()) {
      toast.error('Add your first name, email address, and message before submitting.');
      return;
    }

    const draft = [
      'Hello Elite Fashion Team,',
      '',
      `First Name: ${formData.firstName.trim()}`,
      `Last Name: ${formData.lastName.trim() || 'Not provided'}`,
      `Phone Number: ${formData.phone.trim() || 'Not provided'}`,
      `Email Address: ${formData.email.trim()}`,
      '',
      'Message:',
      formData.message.trim()
    ].join('\n');

    setIsSubmitting(true);

    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(draft);
        toast.success(`Your message details were copied. Send them to ${SUPPORT_EMAIL}.`);
      } else {
        toast.success(`Your message is ready. Send it to ${SUPPORT_EMAIL}.`);
      }

      setFormData(initialFormState);
    } catch (error) {
      toast.success(`Your message is ready. Send it to ${SUPPORT_EMAIL}.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F5F1]" data-testid="contact-page">
      <div className="luxury-container py-16 md:py-20 space-y-10">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 text-[#8E4B2B] border border-[#E7DDD2] mb-5">
            <Sparkles size={16} />
            <span className="text-xs uppercase tracking-[0.32em]">Contact Support</span>
          </div>
          <h1 className="text-4xl md:text-6xl text-[#0E1A34] mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
            Reach Us Anytime
          </h1>
          <p className="text-lg text-gray-600 leading-relaxed">
            Ask about your order, login help, sizing guidance, or product details. This page now keeps
            support simple with one email contact and a cleaner enquiry form.
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[0.9fr_1.1fr] gap-8 items-start">
          <div className="space-y-6">
            <div className="bg-[#0E1A34] text-white p-6 md:p-8 rounded-[2rem] shadow-xl">
              <p className="text-xs uppercase tracking-[0.35em] text-white/60 mb-3">Contact Details</p>
              <h2 className="text-3xl mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
                One place for every customer question
              </h2>
              <p className="text-white/75 leading-relaxed mb-6">
                We removed the call number and office time block here, so the page stays focused on the
                email address and enquiry form you asked for.
              </p>

              <div className="rounded-[1.5rem] bg-white/10 border border-white/10 p-5">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-[#F6D97A]">
                    <Mail size={20} />
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-white/60 mb-1">Support Email</p>
                    <p className="text-lg md:text-xl break-all">{SUPPORT_EMAIL}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
                <div className="rounded-[1.5rem] bg-white/10 border border-white/10 p-5">
                  <MessageSquareText size={18} className="text-[#F6D97A] mb-3" />
                  <p className="text-sm uppercase tracking-[0.22em] text-white/60 mb-2">What To Share</p>
                  <p className="text-white/80 text-sm">
                    Add your order number, issue, and any product details so support can help faster.
                  </p>
                </div>
                <div className="rounded-[1.5rem] bg-white/10 border border-white/10 p-5">
                  <Send size={18} className="text-[#F6D97A] mb-3" />
                  <p className="text-sm uppercase tracking-[0.22em] text-white/60 mb-2">After Submit</p>
                  <p className="text-white/80 text-sm">
                    We copy your message details so you can send them from your email account.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 md:p-10 rounded-[2rem] border border-black/5 shadow-sm">
            <h2 className="text-3xl text-[#0E1A34] mb-8" style={{ fontFamily: "'Playfair Display', serif" }}>
              Contact Form
            </h2>

            <form className="space-y-6" onSubmit={handleSubmit} data-testid="contact-form">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="firstName" className="block text-sm font-medium text-[#0E1A34] mb-2">
                    First Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="firstName"
                    type="text"
                    value={formData.firstName}
                    onChange={handleChange('firstName')}
                    placeholder="Mr. Daniel"
                    className="w-full rounded-none border border-[#EFEAE4] bg-[#F7F5F2] px-4 py-4 text-sm text-gray-700"
                  />
                </div>

                <div>
                  <label htmlFor="lastName" className="block text-sm font-medium text-[#0E1A34] mb-2">
                    Last Name
                  </label>
                  <input
                    id="lastName"
                    type="text"
                    value={formData.lastName}
                    onChange={handleChange('lastName')}
                    placeholder="Scott"
                    className="w-full rounded-none border border-[#EFEAE4] bg-[#F7F5F2] px-4 py-4 text-sm text-gray-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-[#0E1A34] mb-2">
                    Phone Number
                  </label>
                  <input
                    id="phone"
                    type="text"
                    value={formData.phone}
                    onChange={handleChange('phone')}
                    placeholder="+91 (0) *** ** ***"
                    className="w-full rounded-none border border-[#EFEAE4] bg-[#F7F5F2] px-4 py-4 text-sm text-gray-700"
                  />
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-[#0E1A34] mb-2">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange('email')}
                    placeholder="info@example.com"
                    className="w-full rounded-none border border-[#EFEAE4] bg-[#F7F5F2] px-4 py-4 text-sm text-gray-700"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="message" className="block text-sm font-medium text-[#0E1A34] mb-2">
                  Message <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="message"
                  rows="7"
                  value={formData.message}
                  onChange={handleChange('message')}
                  placeholder="Write your enquiry..."
                  className="w-full resize-none rounded-none border border-[#EFEAE4] bg-[#F7F5F2] px-4 py-4 text-sm text-gray-700"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center px-8 py-4 bg-[#EDF230] text-[#0E1A34] font-semibold uppercase tracking-[0.08em] hover:bg-[#e2e61f] transition-colors disabled:opacity-60"
                >
                  {isSubmitting ? 'Preparing...' : 'Submit Here'}
                </button>
                <p className="text-sm text-gray-500">
                  Required fields prepare and copy your message for {SUPPORT_EMAIL}.
                </p>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;
