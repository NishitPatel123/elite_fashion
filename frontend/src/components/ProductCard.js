import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, ShoppingCart } from 'lucide-react';

const ProductCard = ({ product, onAddToWishlist, onAddToCart }) => {
  const discountPercentage = product.discountPrice
    ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
    : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="product-card group"
      data-testid="product-card"
    >
      <div className="relative overflow-hidden">
        <Link to={`/product/${product._id}`}>
          <img
            src={product.images[0]}
            alt={product.name}
            className="product-image"
            data-testid="product-image"
          />
        </Link>
        
        {discountPercentage > 0 && (
          <div className="absolute top-4 left-4 bg-[#6366F1] text-white px-3 py-1 text-xs font-bold uppercase tracking-wider" data-testid="discount-badge">
            {discountPercentage}% OFF
          </div>
        )}

        <div className="absolute top-4 right-4 flex flex-col space-y-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          {onAddToWishlist && (
            <button
              onClick={(e) => {
                e.preventDefault();
                onAddToWishlist(product._id);
              }}
              className="bg-white p-2 hover:bg-[#6366F1] hover:text-white transition-all duration-300 shadow-lg"
              data-testid="wishlist-button"
            >
              <Heart size={18} />
            </button>
          )}
          {onAddToCart && (
            <button
              onClick={(e) => {
                e.preventDefault();
                onAddToCart(product);
              }}
              className="bg-white p-2 hover:bg-[#6366F1] hover:text-white transition-all duration-300 shadow-lg"
              data-testid="add-to-cart-button"
            >
              <ShoppingCart size={18} />
            </button>
          )}
        </div>
      </div>

      <div className="mt-6 space-y-2">
        <p className="text-xs uppercase tracking-widest text-gray-500" data-testid="product-brand">{product.brand}</p>
        <Link to={`/product/${product._id}`}>
          <h3 className="text-base font-medium hover:text-[#6366F1] transition-colors" data-testid="product-name">
            {product.name}
          </h3>
        </Link>
        
        <div className="flex items-center space-x-2">
          {product.discountPrice ? (
            <>
              <span className="text-lg font-bold text-[#6366F1]" data-testid="product-discount-price">₹{product.discountPrice}</span>
              <span className="text-sm text-gray-400 line-through" data-testid="product-original-price">₹{product.price}</span>
            </>
          ) : (
            <span className="text-lg font-bold" data-testid="product-price">₹{product.price}</span>
          )}
        </div>

        {product.rating > 0 && (
          <div className="flex items-center space-x-1" data-testid="product-rating">
            <span className="text-[#6366F1]">{'★'.repeat(Math.round(product.rating))}</span>
            <span className="text-gray-300">{'★'.repeat(5 - Math.round(product.rating))}</span>
            <span className="text-xs text-gray-500 ml-2">({product.numReviews})</span>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default ProductCard;