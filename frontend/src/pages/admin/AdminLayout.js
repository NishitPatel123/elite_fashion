import React from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  Tag,
  Layers,
  FileText,
  Activity
} from 'lucide-react';

const navItems = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/users', label: 'Customers', icon: Users },
  { to: '/admin/coupons', label: 'Coupons', icon: Tag },
  { to: '/admin/categories', label: 'Categories', icon: Layers },
  { to: '/admin/reports', label: 'Reports', icon: FileText },
  { to: '/admin/activity', label: 'Activity Log', icon: Activity }
];

const AdminLayout = () => {
  const location = useLocation();
  const currentItem =
    navItems.find((item) => item.to !== '/admin' && location.pathname.startsWith(item.to)) ||
    navItems.find((item) => item.to === '/admin');
  const pageTitle = currentItem?.label || 'Admin';

  const linkBase =
    'flex items-center gap-3 px-4 py-3 text-xs uppercase tracking-[0.25em] transition-all duration-300 rounded-sm';
  const linkActive = 'bg-[#A0522D] text-white shadow-[0_8px_30px_rgb(0,0,0,0.12)]';
  const linkIdle = 'text-[#1A1A1A]/70 hover:text-[#1A1A1A] hover:bg-[#F4EDE6]';

  return (
    <div
      className="min-h-screen bg-[#F9F5F1] text-[#1A1A1A]"
      style={{ fontFamily: "'Mulish', sans-serif" }}
      data-testid="admin-layout"
    >
      <div className="lg:flex">
        <aside className="hidden lg:flex w-72 flex-col border-r border-black/5 bg-white/80 backdrop-blur-md">
          <div className="p-8">
            <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Elite Fashion</p>
            <h2 className="mt-3 text-2xl" style={{ fontFamily: "'Playfair Display', serif" }}>
              Admin Studio
            </h2>
            <p className="mt-4 text-sm text-[#1A1A1A]/60">
              Curate products, track orders, and shape the brand experience.
            </p>
          </div>
          <nav className="px-6 pb-8 space-y-2" aria-label="Admin Navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `${linkBase} ${isActive ? linkActive : linkIdle}`
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
          <div className="mt-auto px-6 pb-8">
            <div className="border-t border-black/5 pt-6">
              <p className="text-xs uppercase tracking-[0.3em] text-[#1A1A1A]/50">Status</p>
              <p className="mt-2 text-sm text-[#1A1A1A]/70">All systems operational</p>
            </div>
          </div>
        </aside>

        <div className="flex-1 min-w-0">
          <header className="sticky top-0 z-40 border-b border-black/5 bg-[#F9F5F1]/95 backdrop-blur-md">
            <div className="px-6 md:px-12 lg:px-24 py-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Admin</p>
                <h1 className="text-2xl md:text-3xl" style={{ fontFamily: "'Playfair Display', serif" }}>
                  {pageTitle}
                </h1>
              </div>
              <div className="flex items-center gap-4 text-xs uppercase tracking-[0.3em] text-[#1A1A1A]/60">
                <span>Secure Workspace</span>
                <span className="h-2 w-2 bg-[#A0522D] rounded-sm" />
              </div>
            </div>
            <nav className="lg:hidden px-6 md:px-12 pb-4 overflow-x-auto" aria-label="Admin Navigation Mobile">
              <div className="flex gap-3">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        `${linkBase} whitespace-nowrap ${isActive ? linkActive : linkIdle}`
                      }
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </nav>
          </header>

          <main className="px-6 md:px-12 lg:px-24 py-10">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};

export default AdminLayout;
