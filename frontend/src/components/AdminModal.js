import React, { useEffect } from 'react';

const AdminModal = ({ isOpen, title, subtitle, onClose, children }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8">
      <div className="w-full max-w-3xl bg-white border border-black/10 rounded-sm shadow-[0_25px_80px_rgba(0,0,0,0.2)]">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 border-b border-black/5 p-6">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Admin Studio</p>
            <h2 className="text-2xl mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
              {title}
            </h2>
            {subtitle && <p className="text-sm text-[#1A1A1A]/60 mt-2">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs uppercase tracking-[0.3em] text-[#A0522D] hover:text-[#7A3E22] transition-colors"
          >
            Close
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};

export default AdminModal;
