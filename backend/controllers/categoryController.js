const Category = require('../models/Category');
const MockDB = require('../utils/mockDB');
const { useMockDb } = require('../utils/dbMode');

exports.createCategory = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const category = await MockDB.create('categories', {
        ...req.body,
        slug: req.body?.name ? req.body.name.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '') : undefined
      });
      return res.status(201).json(category);
    }

    const category = await Category.create(req.body);
    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAllCategories = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const categories = await MockDB.find('categories');
      return res.json(categories.filter((category) => category.isActive !== false));
    }

    const categories = await Category.find({ isActive: true }).populate('parentCategory');
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getCategoryById = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const category = await MockDB.findById('categories', req.params.id);
      if (!category) {
        return res.status(404).json({ message: 'Category not found' });
      }
      return res.json(category);
    }

    const category = await Category.findById(req.params.id).populate('parentCategory');
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }
    res.json(category);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateCategory = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const update = {
        ...req.body
      };
      if (req.body?.name) {
        update.slug = req.body.name.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');
      }
      const category = await MockDB.findByIdAndUpdate('categories', req.params.id, update);
      if (!category) {
        return res.status(404).json({ message: 'Category not found' });
      }
      return res.json(category);
    }

    const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }
    res.json(category);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteCategory = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const category = await MockDB.deleteById('categories', req.params.id);
      if (!category) {
        return res.status(404).json({ message: 'Category not found' });
      }
      return res.json({ message: 'Category deleted successfully' });
    }

    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }
    res.json({ message: 'Category deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAllCategoriesAdmin = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const categories = await MockDB.find('categories');
      return res.json(categories);
    }

    const categories = await Category.find({}).populate('parentCategory');
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
