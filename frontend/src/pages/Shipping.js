import React from 'react';

const Shipping = () => {
  return (
    <div className="min-h-screen bg-[#F9F5F1]" data-testid="shipping-page">
      <div className="luxury-container py-16">
        <h1 className="text-4xl md:text-5xl mb-6" style={{ fontFamily: "'Playfair Display', serif" }}>
          Shipping Information
        </h1>
        <div className="bg-white p-6 md:p-10 space-y-4 text-gray-700">
          <p>We offer fast, reliable shipping across India.</p>
          <p>Standard delivery: 3-5 business days.</p>
          <p>Orders above Rs 1000 qualify for free shipping.</p>
        </div>
      </div>
    </div>
  );
};

export default Shipping;
