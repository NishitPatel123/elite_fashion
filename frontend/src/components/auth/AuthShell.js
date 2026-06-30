import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const AuthShell = ({
  pageTestId,
  badgeIcon: BadgeIcon,
  badgeLabel,
  formTitle,
  formDescription,
  formNotice,
  children,
  secondaryActions
}) => {
  return (
    <div className="min-h-screen bg-[#F6EFE8] relative overflow-hidden" data-testid={pageTestId}>
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-28 left-[8%] h-72 w-72 rounded-full bg-[#E8D7C9]/75 blur-3xl" />
        <div className="absolute top-[18%] right-[-6rem] h-96 w-96 rounded-full bg-[#DDD4CF]/60 blur-3xl" />
        <div className="absolute bottom-[-7rem] left-1/3 h-80 w-80 rounded-full bg-[#D8E2E8]/55 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.7),_transparent_44%)]" />
      </div>

      <div className="luxury-container relative z-10 min-h-screen flex items-center justify-center py-10 md:py-14">
        <section className="w-full max-w-[820px] rounded-[2.35rem] border border-black/5 bg-[rgba(255,250,246,0.92)] px-7 py-8 md:px-10 md:py-10 lg:px-12 lg:py-12 shadow-[0_22px_70px_rgba(107,77,52,0.10)] backdrop-blur-sm">
          <div className="mx-auto max-w-[620px]">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#EADACE] bg-white/70 px-4 py-2 text-[11px] uppercase tracking-[0.32em] text-[#A0522D]">
              <BadgeIcon size={14} />
              <span>{badgeLabel}</span>
            </div>

            <div className="mt-6">
              <h2
                className="text-[2.2rem] md:text-[2.6rem] text-[#171311] leading-none"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                {formTitle}
              </h2>
              <p className="mt-4 text-sm md:text-base leading-7 text-[#1A1A1A]/62">
                {formDescription}
              </p>
            </div>

            <div className="mt-7 rounded-[1.55rem] border border-[#E9DBD0] bg-[#FFFDFB] px-5 py-4 text-sm leading-6 text-[#6E5748] shadow-[0_10px_25px_rgba(0,0,0,0.03)]">
              {formNotice}
            </div>

            <div className="mt-8">{children}</div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {secondaryActions.map((action) => (
                <Link
                  key={action.to}
                  to={action.to}
                  className="group rounded-[1.35rem] border border-[#E8D9CC] bg-white/85 px-5 py-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#A0522D]/45 hover:shadow-[0_12px_30px_rgba(160,82,45,0.08)]"
                  data-testid={action.testId}
                >
                  <span className="block text-[11px] uppercase tracking-[0.32em] text-[#9A745D]">
                    {action.eyebrow}
                  </span>
                  <span className="mt-2 flex items-center justify-between gap-3 text-sm font-medium text-[#171311]">
                    {action.label}
                    <ArrowRight size={15} className="text-[#A0522D] transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default AuthShell;
