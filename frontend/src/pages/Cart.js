import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { toast } from 'sonner';

const Cart = () => {
  const { cart, loading, updateCartItem, removeFromCart } = useCart();
  const navigate = useNavigate();

  const handleUpdateQuantity = async (itemId, currentQty, change) => {
    const newQty = currentQty + change;
    if (newQty < 1) return;
    try {
      await updateCartItem(itemId, newQty);
    } catch (error) {
      toast.error('Failed to update quantity');
    }
  };

  const handleRemove = async (itemId) => {
    try {
      await removeFromCart(itemId);
      toast.success('Item removed from cart');
    } catch (error) {
      toast.error('Failed to remove item');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center" data-testid="empty-cart-message">
        <div className="text-center">
          <h2 className="text-3xl mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
            Your Cart is Empty
          </h2>
          <p className="text-gray-600 mb-6">Start shopping to add items to your cart</p>
          <Link to="/shop">
            <button className="btn-primary">Continue Shopping</button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9F5F1]" data-testid="cart-page">
      <div className="luxury-container py-12">
        <h1 className="text-4xl md:text-5xl mb-8" style={{ fontFamily: "'Playfair Display', serif" }} data-testid="cart-heading">
          Shopping Cart
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {cart.items.map((item) => (
              <div key={item._id} className="bg-white p-6 flex gap-6" data-testid="cart-item">
                <img
                  src={item.product.images[0]}
                  alt={item.product.name}
                  className="w-24 h-32 object-cover"
                  data-testid="cart-item-image"
                />
                <div className="flex-1">
                  <h3 className="text-lg font-medium mb-2" data-testid="cart-item-name">{item.product.name}</h3>
                  <p className="text-sm text-gray-600 mb-2">
                    Size: {item.size}
                  </p>
                  <p className="text-lg font-bold text-[#6366F1]" data-testid="cart-item-price">₹{item.price}</p>
                </div>
                <div className="flex flex-col items-end justify-between">
                  <button
                    onClick={() => handleRemove(item._id)}
                    className="text-gray-400 hover:text-red-500 transition-colors"
                    data-testid="remove-item-button"
                  >
                    <Trash2 size={20} />
                  </button>
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={() => handleUpdateQuantity(item._id, item.quantity, -1)}
                      className="w-8 h-8 border border-gray-300 hover:border-[#6366F1] transition-colors flex items-center justify-center"
                      data-testid="decrease-quantity-button"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="font-medium" data-testid="cart-item-quantity">{item.quantity}</span>
                    <button
                      onClick={() => handleUpdateQuantity(item._id, item.quantity, 1)}
                      className="w-8 h-8 border border-gray-300 hover:border-[#6366F1] transition-colors flex items-center justify-center"
                      data-testid="increase-quantity-button"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white p-6 sticky top-24">
              <h3 className="text-xl font-bold mb-6 uppercase tracking-wider">Order Summary</h3>
              <div className="space-y-4 mb-6">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-medium" data-testid="cart-subtotal">₹{cart.totalAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className="font-medium" data-testid="cart-shipping">{cart.totalAmount > 1000 ? 'FREE' : '₹50'}</span>
                </div>
                <div className="border-t border-gray-200 pt-4 flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span className="text-[#6366F1]" data-testid="cart-total">
                    ₹{(cart.totalAmount + (cart.totalAmount > 1000 ? 0 : 50)).toFixed(2)}
                  </span>
                </div>
              </div>
              <button
                onClick={() => navigate('/checkout')}
                className="w-full btn-primary"
                data-testid="proceed-to-checkout-button"
              >
                Proceed to Checkout
              </button>
              <Link to="/shop" className="block text-center mt-4 text-sm text-[#6366F1] hover:underline">
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;
