import React from 'react';
import { Link } from 'react-router-dom';

const AdminNotFound = () => {
  return (
    <div className="bg-white border border-black/5 rounded-sm p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)]" data-testid="admin-not-found">
      <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Admin</p>
      <h1 className="text-3xl mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
        Page not found
      </h1>
      <p className="text-sm text-[#1A1A1A]/60 mt-3">
        The admin page you are looking for does not exist. Return to the dashboard to continue.
      </p>
      <Link
        to="/admin"
        className="inline-flex mt-6 text-xs uppercase tracking-[0.3em] text-[#A0522D] hover:text-[#7A3E22] transition-colors"
      >
        Back to overview
      </Link>
    </div>
  );
};

export default AdminNotFound;
