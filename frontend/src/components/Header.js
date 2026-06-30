import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, User, Search, Menu, X, Heart, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const { isAuthenticated, user, logout, isAdmin } = useAuth();
  const { cartItemsCount } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-white shadow-sm backdrop-blur-xl bg-white/95">
      <div className="luxury-container">
        <div className="flex items-center justify-between py-5">
          <button
            className="lg:hidden text-gray-700"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            data-testid="mobile-menu-toggle"
          >
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>

          <Link to="/" className="text-2xl font-bold gradient-text" style={{ fontFamily: "'Playfair Display', serif" }} data-testid="logo-link">
            ELITE FASHION
          </Link>

          <nav className="hidden lg:flex items-center space-x-10">
            <Link to="/" className="text-sm font-semibold uppercase tracking-wider text-gray-700 hover:text-[#6366F1] transition-colors" data-testid="nav-home">Home</Link>
            <Link to="/shop" className="text-sm font-semibold uppercase tracking-wider text-gray-700 hover:text-[#6366F1] transition-colors" data-testid="nav-shop">Shop</Link>
            <Link to="/shop?category=men" className="text-sm font-semibold uppercase tracking-wider text-gray-700 hover:text-[#6366F1] transition-colors" data-testid="nav-men">Men</Link>
            <Link to="/shop?category=women" className="text-sm font-semibold uppercase tracking-wider text-gray-700 hover:text-[#6366F1] transition-colors" data-testid="nav-women">Women</Link>
            <Link to="/shop?category=kids" className="text-sm font-semibold uppercase tracking-wider text-gray-700 hover:text-[#6366F1] transition-colors" data-testid="nav-kids">Kids</Link>
            <Link to="/about" className="text-sm font-semibold uppercase tracking-wider text-gray-700 hover:text-[#6366F1] transition-colors" data-testid="nav-about">About</Link>
            <Link to="/contact" className="text-sm font-semibold uppercase tracking-wider text-gray-700 hover:text-[#6366F1] transition-colors" data-testid="nav-contact">Contact Us</Link>
            {isAdmin && (
              <Link to="/admin" className="text-sm font-semibold uppercase tracking-wider text-[#6366F1] hover:text-[#4F46E5] transition-colors" data-testid="nav-admin">Admin</Link>
            )}
          </nav>

          <div className="flex items-center space-x-5">
            <Link to="/shop" data-testid="search-icon">
              <Search size={22} className="text-gray-700 hover:text-[#6366F1] transition-colors cursor-pointer" />
            </Link>
            
            {isAuthenticated && (
              <Link to="/wishlist" data-testid="wishlist-icon">
                <Heart size={22} className="text-gray-700 hover:text-[#6366F1] transition-colors cursor-pointer" />
              </Link>
            )}

            <Link to="/cart" className="relative" data-testid="cart-icon">
              <ShoppingCart size={22} className="text-gray-700 hover:text-[#6366F1] transition-colors cursor-pointer" />
              {cartItemsCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-gradient-to-r from-[#6366F1] to-[#EC4899] text-white text-xs w-5 h-5 flex items-center justify-center rounded-full font-bold" data-testid="cart-count">
                  {cartItemsCount}
                </span>
              )}
            </Link>

            <div className="relative">
              {isAuthenticated ? (
                <>
                  <button
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="text-gray-700 hover:text-[#6366F1] transition-colors"
                    data-testid="user-menu-button"
                  >
                    <User size={22} />
                  </button>
                  {showUserMenu && (
                    <div className="absolute right-0 mt-3 w-56 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden" data-testid="user-dropdown">
                      <div className="p-4 bg-gradient-to-r from-[#6366F1] to-[#764ba2]">
                        <p className="font-semibold text-sm text-white">{user?.name}</p>
                        <p className="text-xs text-white/80">{user?.email}</p>
                      </div>
                      <Link
                        to="/profile"
                        className="block px-4 py-3 text-sm text-gray-700 hover:bg-purple-50 transition-colors"
                        onClick={() => setShowUserMenu(false)}
                        data-testid="profile-link"
                      >
                        My Profile
                      </Link>
                      <Link
                        to="/orders"
                        className="block px-4 py-3 text-sm text-gray-700 hover:bg-purple-50 transition-colors"
                        onClick={() => setShowUserMenu(false)}
                        data-testid="orders-link"
                      >
                        My Orders
                      </Link>
                      <Link
                        to="/returns"
                        className="block px-4 py-3 text-sm text-gray-700 hover:bg-purple-50 transition-colors"
                        onClick={() => setShowUserMenu(false)}
                        data-testid="returns-link"
                      >
                        Returns & Exchanges
                      </Link>
                      <button
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors flex items-center space-x-2"
                        data-testid="logout-button"
                      >
                        <LogOut size={16} />
                        <span>Logout</span>
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <Link to="/login" data-testid="login-link">
                  <User size={22} className="text-gray-700 hover:text-[#6366F1] transition-colors cursor-pointer" />
                </Link>
              )}
            </div>
          </div>
        </div>

        {isMenuOpen && (
          <nav className="lg:hidden pb-6 space-y-4 border-t border-gray-100 pt-4" data-testid="mobile-menu">
            <Link to="/" className="block text-sm font-semibold uppercase tracking-wider text-gray-700 hover:text-[#6366F1] transition-colors">Home</Link>
            <Link to="/shop" className="block text-sm font-semibold uppercase tracking-wider text-gray-700 hover:text-[#6366F1] transition-colors">Shop</Link>
            <Link to="/shop?category=men" className="block text-sm font-semibold uppercase tracking-wider text-gray-700 hover:text-[#6366F1] transition-colors">Men</Link>
            <Link to="/shop?category=women" className="block text-sm font-semibold uppercase tracking-wider text-gray-700 hover:text-[#6366F1] transition-colors">Women</Link>
            <Link to="/shop?category=kids" className="block text-sm font-semibold uppercase tracking-wider text-gray-700 hover:text-[#6366F1] transition-colors">Kids</Link>
            <Link to="/about" className="block text-sm font-semibold uppercase tracking-wider text-gray-700 hover:text-[#6366F1] transition-colors">About</Link>
            <Link to="/contact" className="block text-sm font-semibold uppercase tracking-wider text-gray-700 hover:text-[#6366F1] transition-colors">Contact Us</Link>
            {isAdmin && (
              <Link to="/admin" className="block text-sm font-semibold uppercase tracking-wider text-[#6366F1] hover:text-[#4F46E5] transition-colors">Admin</Link>
            )}
          </nav>
        )}
      </div>
    </header>
  );
};

export default Header;
