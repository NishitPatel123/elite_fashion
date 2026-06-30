import React from 'react';

const Faq = () => {
  return (
    <div className="min-h-screen bg-[#F9F5F1]" data-testid="faq-page">
      <div className="luxury-container py-16">
        <h1 className="text-4xl md:text-5xl mb-6" style={{ fontFamily: "'Playfair Display', serif" }}>
          FAQ
        </h1>
        <div className="bg-white p-6 md:p-10 space-y-6 text-gray-700">
          <div>
            <h3 className="font-semibold mb-2">How do I track my order?</h3>
            <p>Go to Order History in your account to see the latest status.</p>
          </div>
          <div>
            <h3 className="font-semibold mb-2">Can I cancel an order?</h3>
            <p>You can cancel within 2 hours of placing the order from your account.</p>
          </div>
          <div>
            <h3 className="font-semibold mb-2">What payment methods are supported?</h3>
            <p>We support UPI, cards, net banking, and cash on delivery.</p>
          </div>
          <div>
            <h3 className="font-semibold mb-2">Can I return or exchange a product?</h3>
            <p>
              Yes. Eligible items can be returned or exchanged within 7 days of delivery. Visit the
              Returns & Exchanges page from the footer or from your order history.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Faq;
