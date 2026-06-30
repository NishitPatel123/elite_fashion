const Wishlist = require('../models/Wishlist');
const MockDB = require('../utils/mockDB');
const { useMockDb } = require('../utils/dbMode');

const attachWishlistProducts = async (wishlist) => {
  const products = await MockDB.find('products');
  const productMap = new Map(products.map((product) => [product._id, product]));

  return {
    ...wishlist,
    products: (wishlist.products || []).map((productId) => productMap.get(productId) || productId)
  };
};

exports.getWishlist = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      let wishlist = await MockDB.findOne('wishlists', { user: req.user._id });
      if (!wishlist) {
        wishlist = await MockDB.create('wishlists', { user: req.user._id, products: [] });
      }
      const populated = await attachWishlistProducts(wishlist);
      return res.json(populated);
    }

    let wishlist = await Wishlist.findOne({ user: req.user._id }).populate('products');
    
    if (!wishlist) {
      wishlist = await Wishlist.create({ user: req.user._id, products: [] });
    }
    
    res.json(wishlist);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.addToWishlist = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const { productId } = req.body;
      let wishlist = await MockDB.findOne('wishlists', { user: req.user._id });

      if (!wishlist) {
        wishlist = await MockDB.create('wishlists', { user: req.user._id, products: [productId] });
      } else if (!wishlist.products.includes(productId)) {
        const products = [...wishlist.products, productId];
        wishlist = await MockDB.findByIdAndUpdate('wishlists', wishlist._id, { products });
      }

      const populated = await attachWishlistProducts(wishlist);
      return res.json(populated);
    }

    const { productId } = req.body;

    let wishlist = await Wishlist.findOne({ user: req.user._id });
    
    if (!wishlist) {
      wishlist = await Wishlist.create({ user: req.user._id, products: [productId] });
    } else if (!wishlist.products.includes(productId)) {
      wishlist.products.push(productId);
      await wishlist.save();
    }

    wishlist = await Wishlist.findById(wishlist._id).populate('products');
    res.json(wishlist);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.removeFromWishlist = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const wishlist = await MockDB.findOne('wishlists', { user: req.user._id });

      if (!wishlist) {
        return res.status(404).json({ message: 'Wishlist not found' });
      }

      const products = (wishlist.products || []).filter((id) => id !== req.params.productId);
      const updated = await MockDB.findByIdAndUpdate('wishlists', wishlist._id, { products });
      const populated = await attachWishlistProducts(updated);
      return res.json(populated);
    }

    const wishlist = await Wishlist.findOne({ user: req.user._id });

    if (!wishlist) {
      return res.status(404).json({ message: 'Wishlist not found' });
    }

    wishlist.products = wishlist.products.filter(id => id.toString() !== req.params.productId);
    await wishlist.save();

    const updatedWishlist = await Wishlist.findById(wishlist._id).populate('products');
    res.json(updatedWishlist);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
