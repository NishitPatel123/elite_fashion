import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { Heart, ShoppingCart, Star } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();

  useEffect(() => {
    const loadProduct = async () => {
      try {
        const { data } = await axios.get(`${API_BASE_URL}/api/products/${id}`);
        setProduct(data);
        setSelectedSize(data.sizes?.[0] || '');
      } catch (error) {
        toast.error('Product not found');
        navigate('/shop');
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [id, navigate]);

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      toast.error('Please login to add to cart');
      navigate('/login');
      return;
    }
    try {
      await addToCart(product._id, quantity, selectedSize, product.colors?.[0] || '');
      toast.success('Added to cart');
    } catch (error) {
      toast.error('Failed to add to cart');
    }
  };

  const handleAddToWishlist = async () => {
    if (!isAuthenticated) {
      toast.error('Please login to add to wishlist');
      return;
    }
    try {
      await axios.post(`${API_BASE_URL}/api/wishlist`, { productId: product._id });
      toast.success('Added to wishlist');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add to wishlist');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (!product) return null;

  return (
    <div className="min-h-screen bg-white" data-testid="product-detail-page">
      <div className="luxury-container py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <img
              src={product.images[0]}
              alt={product.name}
              className="w-full aspect-[3/4] object-cover"
              data-testid="product-detail-image"
            />
          </div>

          <div className="space-y-6">
            <div>
              <p className="text-xs uppercase tracking-widest text-gray-500 mb-2" data-testid="product-detail-brand">{product.brand}</p>
              <h1 className="text-4xl mb-4" style={{ fontFamily: "'Playfair Display', serif" }} data-testid="product-detail-name">
                {product.name}
              </h1>
              <div className="flex items-center space-x-4">
                {product.discountPrice ? (
                  <>
                    <span className="text-3xl font-bold text-[#6366F1]" data-testid="product-detail-discount-price">
                      ₹{product.discountPrice}
                    </span>
                    <span className="text-xl text-gray-400 line-through" data-testid="product-detail-original-price">
                      ₹{product.price}
                    </span>
                  </>
                ) : (
                  <span className="text-3xl font-bold" data-testid="product-detail-price">₹{product.price}</span>
                )}
              </div>
            </div>

            {product.rating > 0 && (
              <div className="flex items-center space-x-2" data-testid="product-detail-rating">
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      size={18}
                      fill={i < Math.round(product.rating) ? '#6366F1' : 'none'}
                      stroke={i < Math.round(product.rating) ? '#6366F1' : '#D1D5DB'}
                    />
                  ))}
                </div>
                <span className="text-sm text-gray-600">({product.numReviews} reviews)</span>
              </div>
            )}

            <p className="text-gray-700 leading-relaxed" data-testid="product-detail-description">{product.description}</p>

            <div className="bg-[#F9F5F1] border border-[#A0522D]/10 p-4">
              <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D] mb-2">Easy Returns</p>
              <p className="text-sm text-gray-700">
                Eligible products come with 7-day return and exchange support for size-related issues.
                <Link to="/returns" className="ml-1 text-[#6366F1] hover:underline">
                  View full policy
                </Link>
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium uppercase tracking-wider mb-3">Select Size</label>
              <div className="flex flex-wrap gap-3">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`px-6 py-3 border transition-all ${
                      selectedSize === size
                        ? 'border-[#6366F1] bg-[#6366F1] text-white'
                        : 'border-gray-300 hover:border-[#6366F1]'
                    }`}
                    data-testid={`size-button-${size}`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium uppercase tracking-wider mb-3">Quantity</label>
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-10 h-10 border border-gray-300 hover:border-[#6366F1] transition-colors"
                  data-testid="quantity-decrease-button"
                >
                  -
                </button>
                <span className="text-lg font-medium" data-testid="quantity-display">{quantity}</span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="w-10 h-10 border border-gray-300 hover:border-[#6366F1] transition-colors"
                  data-testid="quantity-increase-button"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex space-x-4">
              <button
                onClick={handleAddToCart}
                className="flex-1 btn-primary flex items-center justify-center space-x-2"
                data-testid="add-to-cart-detail-button"
              >
                <ShoppingCart size={20} />
                <span>Add to Cart</span>
              </button>
              <button
                onClick={handleAddToWishlist}
                className="btn-secondary flex items-center justify-center px-6"
                data-testid="add-to-wishlist-detail-button"
              >
                <Heart size={20} />
              </button>
            </div>

            <div className="border-t border-gray-200 pt-6 space-y-2 text-sm text-gray-600">
              <p><strong>Stock:</strong> {product.stock > 0 ? `${product.stock} items available` : 'Out of stock'}</p>
              <p><strong>Category:</strong> {product.category.name}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
