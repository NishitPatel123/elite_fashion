import React from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Gem, HeartHandshake, Shirt } from 'lucide-react';

const brandPillars = [
  {
    title: 'Curated Style',
    description: 'Collections are chosen to balance everyday ease with polished, premium presentation.',
    icon: Shirt
  },
  {
    title: 'Reliable Service',
    description: 'We focus on simple ordering, smooth support, and clear post-purchase communication.',
    icon: HeartHandshake
  },
  {
    title: 'Quality First',
    description: 'From fabric feel to finishing details, we aim for pieces that look refined and last longer.',
    icon: Gem
  }
];

const promises = [
  'Fresh styles for men, women, and kids in one place.',
  'Cleaner shopping flows with order tracking, returns, and email updates.',
  'Support that stays accessible through dedicated email contact.'
];

const About = () => {
  return (
    <div className="min-h-screen bg-[#F9F5F1]" data-testid="about-page">
      <div className="luxury-container py-16 md:py-20 space-y-10">
        <div className="grid grid-cols-1 xl:grid-cols-[1.05fr_0.95fr] gap-8 items-start">
          <div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 text-[#8E4B2B] border border-[#E7DDD2] mb-5">
              <BadgeCheck size={16} />
              <span className="text-xs uppercase tracking-[0.32em]">About Us</span>
            </div>
            <h1 className="text-4xl md:text-6xl text-[#0E1A34] mb-5" style={{ fontFamily: "'Playfair Display', serif" }}>
              Style that feels premium, shopping that feels easy
            </h1>
            <p className="text-lg text-gray-600 leading-relaxed max-w-3xl">
              Elite Fashion brings together modern wardrobe staples, occasion-ready looks, and a smoother
              online shopping experience. We want customers to find pieces they feel confident wearing,
              then back that experience with dependable delivery, order support, and returns help.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 mt-8">
              <Link to="/shop" className="btn-primary text-center">
                Shop Collection
              </Link>
              <Link to="/contact" className="btn-secondary text-center">
                Contact Us
              </Link>
            </div>
          </div>

          <div className="bg-[#0E1A34] text-white p-6 md:p-8 rounded-[2rem] shadow-xl">
            <p className="text-xs uppercase tracking-[0.35em] text-white/60 mb-3">Our Focus</p>
            <h2 className="text-3xl mb-5" style={{ fontFamily: "'Playfair Display', serif" }}>
              Built around presentation, trust, and convenience
            </h2>
            <div className="space-y-4 text-white/80 leading-relaxed">
              {promises.map((promise) => (
                <div key={promise} className="flex items-start gap-3">
                  <div className="mt-1 w-2.5 h-2.5 rounded-full bg-[#F6D97A] shrink-0" />
                  <p>{promise}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {brandPillars.map((pillar) => {
            const Icon = pillar.icon;

            return (
              <div
                key={pillar.title}
                className="bg-white p-6 rounded-[2rem] border border-black/5 shadow-sm"
              >
                <div className="w-12 h-12 rounded-2xl bg-[#F6ECE5] text-[#A0522D] flex items-center justify-center mb-4">
                  <Icon size={22} />
                </div>
                <h3 className="text-2xl text-[#0E1A34] mb-3" style={{ fontFamily: "'Playfair Display', serif" }}>
                  {pillar.title}
                </h3>
                <p className="text-gray-600 leading-relaxed">{pillar.description}</p>
              </div>
            );
          })}
        </div>

        <div className="bg-white p-6 md:p-10 rounded-[2rem] border border-black/5 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-8 items-start">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-[#8E4B2B] mb-3">Why We Exist</p>
              <h2 className="text-3xl text-[#0E1A34] mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
                A fashion store shaped for real customer journeys
              </h2>
              <p className="text-gray-600 leading-relaxed">
                The goal is simple: keep the store polished on the front end and dependable behind the
                scenes. From browsing and checkout to login codes, invoices, tracking, and return
                requests, every touchpoint should feel more organized and reassuring.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-[1.5rem] bg-[#F9F5F1] p-5">
                <p className="text-xs uppercase tracking-[0.28em] text-[#8E4B2B] mb-2">Selection</p>
                <p className="text-gray-700">Trend-aware clothing with a premium visual finish.</p>
              </div>
              <div className="rounded-[1.5rem] bg-[#F9F5F1] p-5">
                <p className="text-xs uppercase tracking-[0.28em] text-[#8E4B2B] mb-2">Support</p>
                <p className="text-gray-700">Helpful contact, order updates, and clear return guidance.</p>
              </div>
              <div className="rounded-[1.5rem] bg-[#F9F5F1] p-5">
                <p className="text-xs uppercase tracking-[0.28em] text-[#8E4B2B] mb-2">Experience</p>
                <p className="text-gray-700">An easier path from discovering a piece to receiving it well.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default About;
