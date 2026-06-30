const Cart = require('../models/Cart');
const Product = require('../models/Product');
const MockDB = require('../utils/mockDB');
const { useMockDb } = require('../utils/dbMode');

const attachCartProducts = async (cart) => {
  const products = await MockDB.find('products');
  const productMap = new Map(products.map((product) => [product._id, product]));

  return {
    ...cart,
    items: (cart.items || []).map((item) => ({
      ...item,
      product: productMap.get(item.product) || item.product
    }))
  };
};

exports.getCart = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      let cart = await MockDB.findOne('carts', { user: req.user._id });
      if (!cart) {
        cart = await MockDB.create('carts', { user: req.user._id, items: [], totalAmount: 0 });
      }
      const populated = await attachCartProducts(cart);
      return res.json(populated);
    }

    let cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    
    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }
    
    res.json(cart);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.addToCart = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const { productId, quantity, size, color } = req.body;

      const product = await MockDB.findById('products', productId);
      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }

      let cart = await MockDB.findOne('carts', { user: req.user._id });
      if (!cart) {
        cart = await MockDB.create('carts', { user: req.user._id, items: [], totalAmount: 0 });
      }

      const items = Array.isArray(cart.items) ? cart.items : [];
      const existingIndex = items.findIndex(
        (item) => item.product === productId && item.size === size && item.color === color
      );

      if (existingIndex > -1) {
        items[existingIndex].quantity += quantity;
      } else {
        items.push({
          _id: Date.now().toString(),
          product: productId,
          quantity,
          size,
          color,
          price: product.discountPrice || product.price
        });
      }

      const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const updated = await MockDB.findByIdAndUpdate('carts', cart._id, { items, totalAmount });
      const populated = await attachCartProducts(updated);
      return res.json(populated);
    }

    const { productId, quantity, size, color } = req.body;

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    
    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    const existingItemIndex = cart.items.findIndex(
      item => item.product.toString() === productId && item.size === size && item.color === color
    );

    if (existingItemIndex > -1) {
      cart.items[existingItemIndex].quantity += quantity;
    } else {
      cart.items.push({
        product: productId,
        quantity,
        size,
        color,
        price: product.discountPrice || product.price
      });
    }

    cart.calculateTotal();
    await cart.save();
    
    cart = await Cart.findById(cart._id).populate('items.product');
    res.json(cart);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateCartItem = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const { quantity } = req.body;
      const cart = await MockDB.findOne('carts', { user: req.user._id });

      if (!cart) {
        return res.status(404).json({ message: 'Cart not found' });
      }

      const items = Array.isArray(cart.items) ? cart.items : [];
      const item = items.find((entry) => entry._id === req.params.itemId);
      if (!item) {
        return res.status(404).json({ message: 'Item not found in cart' });
      }

      item.quantity = quantity;
      const totalAmount = items.reduce((sum, entry) => sum + entry.price * entry.quantity, 0);
      const updated = await MockDB.findByIdAndUpdate('carts', cart._id, { items, totalAmount });
      const populated = await attachCartProducts(updated);
      return res.json(populated);
    }

    const { quantity } = req.body;
    const cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }

    const item = cart.items.id(req.params.itemId);
    if (!item) {
      return res.status(404).json({ message: 'Item not found in cart' });
    }

    item.quantity = quantity;
    cart.calculateTotal();
    await cart.save();

    const updatedCart = await Cart.findById(cart._id).populate('items.product');
    res.json(updatedCart);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.removeFromCart = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const cart = await MockDB.findOne('carts', { user: req.user._id });

      if (!cart) {
        return res.status(404).json({ message: 'Cart not found' });
      }

      const items = (cart.items || []).filter((item) => item._id !== req.params.itemId);
      const totalAmount = items.reduce((sum, entry) => sum + entry.price * entry.quantity, 0);
      const updated = await MockDB.findByIdAndUpdate('carts', cart._id, { items, totalAmount });
      const populated = await attachCartProducts(updated);
      return res.json(populated);
    }

    const cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }

    cart.items = cart.items.filter(item => item._id.toString() !== req.params.itemId);
    cart.calculateTotal();
    await cart.save();

    const updatedCart = await Cart.findById(cart._id).populate('items.product');
    res.json(updatedCart);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.clearCart = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const cart = await MockDB.findOne('carts', { user: req.user._id });

      if (!cart) {
        return res.status(404).json({ message: 'Cart not found' });
      }

      await MockDB.findByIdAndUpdate('carts', cart._id, { items: [], totalAmount: 0 });
      return res.json({ message: 'Cart cleared successfully' });
    }

    const cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }

    cart.items = [];
    cart.totalAmount = 0;
    await cart.save();

    res.json({ message: 'Cart cleared successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
