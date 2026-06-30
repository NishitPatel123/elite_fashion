const Product = require('../models/Product');
const Review = require('../models/Review');
const MockDB = require('../utils/mockDB');
const { useMockDb } = require('../utils/dbMode');

exports.createProduct = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const product = await MockDB.create('products', req.body);
      return res.status(201).json(product);
    }

    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAllProducts = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 12;
      const skip = (page - 1) * limit;

      const categories = await MockDB.find('categories');
      const categoryMap = new Map(categories.map((cat) => [cat._id, cat]));

      let products = await MockDB.find('products');

      products = products.filter((product) => product.isActive !== false);

      if (req.query.category) {
        products = products.filter((product) => product.category === req.query.category);
      }

      if (req.query.brand) {
        products = products.filter((product) => product.brand === req.query.brand);
      }

      if (req.query.size) {
        products = products.filter((product) => product.sizes.includes(req.query.size));
      }

      if (req.query.color) {
        products = products.filter((product) => product.colors.includes(req.query.color));
      }

      if (req.query.minPrice || req.query.maxPrice) {
        const min = req.query.minPrice ? parseFloat(req.query.minPrice) : null;
        const max = req.query.maxPrice ? parseFloat(req.query.maxPrice) : null;
        products = products.filter((product) => {
          const price = product.discountPrice || product.price;
          if (min !== null && price < min) return false;
          if (max !== null && price > max) return false;
          return true;
        });
      }

      if (req.query.rating) {
        const rating = parseFloat(req.query.rating);
        products = products.filter((product) => (product.rating || 0) >= rating);
      }

      if (req.query.search) {
        const search = req.query.search.toLowerCase();
        products = products.filter((product) =>
          product.name.toLowerCase().includes(search) ||
          product.description.toLowerCase().includes(search) ||
          product.brand.toLowerCase().includes(search)
        );
      }

      const sort = req.query.sort || 'newest';
      products.sort((a, b) => {
        switch (sort) {
          case 'price_asc':
            return (a.discountPrice || a.price) - (b.discountPrice || b.price);
          case 'price_desc':
            return (b.discountPrice || b.price) - (a.discountPrice || a.price);
          case 'rating':
            return (b.rating || 0) - (a.rating || 0);
          case 'newest':
          default:
            return new Date(b.createdAt) - new Date(a.createdAt);
        }
      });

      const total = products.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const paged = products.slice(skip, skip + limit).map((product) => ({
        ...product,
        category: categoryMap.get(product.category) || product.category
      }));

      return res.json({
        products: paged,
        currentPage: page,
        totalPages,
        totalProducts: total
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;

    let query = { isActive: true };

    if (req.query.category) {
      query.category = req.query.category;
    }

    if (req.query.brand) {
      query.brand = req.query.brand;
    }

    if (req.query.size) {
      query.sizes = req.query.size;
    }

    if (req.query.color) {
      query.colors = req.query.color;
    }

    if (req.query.minPrice || req.query.maxPrice) {
      query.price = {};
      if (req.query.minPrice) query.price.$gte = parseFloat(req.query.minPrice);
      if (req.query.maxPrice) query.price.$lte = parseFloat(req.query.maxPrice);
    }

    if (req.query.rating) {
      query.rating = { $gte: parseFloat(req.query.rating) };
    }

    if (req.query.search) {
      query.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } },
        { brand: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    let sort = {};
    if (req.query.sort) {
      switch (req.query.sort) {
        case 'price_asc':
          sort.price = 1;
          break;
        case 'price_desc':
          sort.price = -1;
          break;
        case 'rating':
          sort.rating = -1;
          break;
        case 'newest':
          sort.createdAt = -1;
          break;
        default:
          sort.createdAt = -1;
      }
    } else {
      sort.createdAt = -1;
    }

    const products = await Product.find(query)
      .populate('category')
      .sort(sort)
      .limit(limit)
      .skip(skip);

    const total = await Product.countDocuments(query);

    res.json({
      products,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalProducts: total
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getProductById = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const product = await MockDB.findById('products', req.params.id);
      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }
      const category = await MockDB.findById('categories', product.category);
      return res.json({
        ...product,
        category: category || { _id: product.category, name: 'Unknown' }
      });
    }

    const product = await Product.findById(req.params.id).populate('category');
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateProduct = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const product = await MockDB.findByIdAndUpdate('products', req.params.id, req.body);
      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }
      return res.json(product);
    }

    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const product = await MockDB.deleteById('products', req.params.id);
      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }
      return res.json({ message: 'Product deleted successfully' });
    }

    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getFeaturedProducts = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const categories = await MockDB.find('categories');
      const categoryMap = new Map(categories.map((cat) => [cat._id, cat]));
      const products = await MockDB.find('products');
      const featured = products
        .filter((product) => product.isFeatured && product.isActive !== false)
        .slice(0, 8)
        .map((product) => ({
          ...product,
          category: categoryMap.get(product.category) || product.category
        }));
      return res.json(featured);
    }

    const products = await Product.find({ isFeatured: true, isActive: true })
      .populate('category')
      .limit(8);
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
