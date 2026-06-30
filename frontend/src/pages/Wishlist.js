import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { toast } from 'sonner';
import ProductCard from '../components/ProductCard';
import { useCart } from '../context/CartContext';
import { Link } from 'react-router-dom';

const Wishlist = () => {
  const [wishlist, setWishlist] = useState(null);
  const [loading, setLoading] = useState(true);
  const { addToCart } = useCart();

  useEffect(() => {
    fetchWishlist();
  }, []);

  const fetchWishlist = async () => {
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/wishlist`);
      setWishlist(data);
    } catch (error) {
      toast.error('Failed to load wishlist');
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (productId) => {
    try {
      await axios.delete(`${API_BASE_URL}/api/wishlist/${productId}`);
      toast.success('Removed from wishlist');
      fetchWishlist();
    } catch (error) {
      toast.error('Failed to remove from wishlist');
    }
  };

  const handleAddToCart = async (product) => {
    try {
      await addToCart(product._id, 1, product.sizes[0], product.colors[0]);
      toast.success('Added to cart');
    } catch (error) {
      toast.error('Failed to add to cart');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white" data-testid="wishlist-page">
      <div className="luxury-container py-12">
        <h1 className="text-4xl md:text-5xl mb-8" style={{ fontFamily: "'Playfair Display', serif" }} data-testid="wishlist-heading">
          My Wishlist
        </h1>

        {!wishlist || wishlist.products.length === 0 ? (
          <div className="text-center py-20" data-testid="empty-wishlist-message">
            <p className="text-xl text-gray-600 mb-6">Your wishlist is empty</p>
            <Link to="/shop">
              <button className="btn-primary">Start Shopping</button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-12">
            {wishlist.products.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                onAddToWishlist={() => handleRemove(product._id)}
                onAddToCart={handleAddToCart}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Wishlist;
