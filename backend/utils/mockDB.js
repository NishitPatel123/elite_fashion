// Mock database for development without MongoDB
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_FILE = path.join(__dirname, '..', 'data', 'mockdb.json');

// Ensure data directory exists
const dataDir = path.dirname(DB_FILE);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize mock database file
if (!fs.existsSync(DB_FILE)) {
  const initialData = {
    users: [],
    products: [],
    categories: [],
    orders: [],
    carts: [],
    returnRequests: [],
    wishlists: [],
    reviews: [],
    coupons: [],
    auditLogs: []
  };
  fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
}

class MockDB {
  static ensureSeedData() {
    const data = this.readData();
    const now = new Date().toISOString();

    if (!Array.isArray(data.users)) data.users = [];
    if (!Array.isArray(data.products)) data.products = [];
    if (!Array.isArray(data.categories)) data.categories = [];
    if (!Array.isArray(data.orders)) data.orders = [];
    if (!Array.isArray(data.carts)) data.carts = [];
    if (!Array.isArray(data.returnRequests)) data.returnRequests = [];
    if (!Array.isArray(data.wishlists)) data.wishlists = [];
    if (!Array.isArray(data.reviews)) data.reviews = [];
    if (!Array.isArray(data.coupons)) data.coupons = [];
    if (!Array.isArray(data.auditLogs)) data.auditLogs = [];

    const hasAdmin = data.users.some((user) => user.email === 'admin@elitefashion.com');
    if (!hasAdmin) {
      const hashedPassword = bcrypt.hashSync('Admin@123', 10);
      data.users.push({
        _id: 'user_admin',
        name: 'Admin',
        email: 'admin@elitefashion.com',
        phone: '9876543210',
        password: hashedPassword,
        role: 'admin',
        isActive: true,
        isVerified: true,
        createdAt: now,
        updatedAt: now
      });
    }

    const categorySeed = [
      { _id: 'cat_men', name: 'Men', description: "Men's Fashion Collection", isActive: true, createdAt: now, updatedAt: now },
      { _id: 'cat_women', name: 'Women', description: "Women's Fashion Collection", isActive: true, createdAt: now, updatedAt: now },
      { _id: 'cat_kids', name: 'Kids', description: "Kids Fashion Collection", isActive: true, createdAt: now, updatedAt: now },
      { _id: 'cat_accessories', name: 'Accessories', description: 'Fashion Accessories', isActive: true, createdAt: now, updatedAt: now },
      { _id: 'cat_shoes', name: 'Shoes', description: 'Premium Footwear', isActive: true, createdAt: now, updatedAt: now }
    ];

    const existingCategoryIds = new Set(data.categories.map((category) => category._id));
    categorySeed.forEach((category) => {
      if (!existingCategoryIds.has(category._id)) {
        data.categories.push(category);
      }
    });

    const productSeed = [
      {
        _id: 'prod_1',
        name: 'Premium Cotton T-Shirt',
        description: 'Comfortable premium cotton t-shirt with modern fit',
        price: 1299,
        discountPrice: 999,
        category: 'cat_men',
        brand: 'Elite Fashion',
        images: ['/images/collections/men/men-1.avif'],
        sizes: ['S', 'M', 'L', 'XL'],
        colors: ['Black', 'White', 'Navy'],
        stock: 100,
        rating: 4.5,
        numReviews: 15,
        isFeatured: true,
        isActive: true,
        createdAt: now,
        updatedAt: now
      },
      {
        _id: 'prod_2',
        name: 'Slim Fit Denim Jeans',
        description: 'Classic slim fit denim jeans with stretch comfort',
        price: 2499,
        discountPrice: 1999,
        category: 'cat_men',
        brand: 'Elite Denim',
        images: ['/images/collections/men/men-2.avif'],
        sizes: ['28', '30', '32', '34', '36'],
        colors: ['Blue', 'Black', 'Grey'],
        stock: 80,
        rating: 4.3,
        numReviews: 25,
        isFeatured: true,
        isActive: true,
        createdAt: now,
        updatedAt: now
      },
      {
        _id: 'prod_3',
        name: 'Elegant Summer Dress',
        description: 'Beautiful floral summer dress perfect for any occasion',
        price: 3999,
        discountPrice: 2999,
        category: 'cat_women',
        brand: 'Elite Women',
        images: ['/images/collections/women/product-01.jpg'],
        sizes: ['XS', 'S', 'M', 'L'],
        colors: ['Floral', 'Blue', 'Pink'],
        stock: 50,
        rating: 4.8,
        numReviews: 42,
        isFeatured: true,
        isActive: true,
        createdAt: now,
        updatedAt: now
      },
      {
        _id: 'prod_4',
        name: 'Classic Leather Wallet',
        description: 'Genuine leather wallet with multiple card slots',
        price: 1499,
        discountPrice: 999,
        category: 'cat_accessories',
        brand: 'Elite Accessories',
        images: ['/images/collections/accessories/1.jpg'],
        sizes: ['One Size'],
        colors: ['Brown', 'Black'],
        stock: 150,
        rating: 4.6,
        numReviews: 88,
        isFeatured: false,
        isActive: true,
        createdAt: now,
        updatedAt: now
      },
      {
        _id: 'prod_5',
        name: 'Premium Sneakers',
        description: 'Comfortable premium sneakers for everyday wear',
        price: 3999,
        discountPrice: 2999,
        category: 'cat_shoes',
        brand: 'Elite Footwear',
        images: ['/images/collections/shoes/1.jpg'],
        sizes: ['7', '8', '9', '10', '11'],
        colors: ['White', 'Black', 'Grey'],
        stock: 60,
        rating: 4.7,
        numReviews: 34,
        isFeatured: true,
        isActive: true,
        createdAt: now,
        updatedAt: now
      },
      {
        _id: 'prod_6',
        name: 'Kids Cartoon T-Shirt',
        description: 'Cute cartoon printed t-shirt for kids',
        price: 699,
        discountPrice: 499,
        category: 'cat_kids',
        brand: 'Elite Kids',
        images: ['/images/collections/kids/1.jpg'],
        sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y'],
        colors: ['Red', 'Blue', 'Yellow'],
        stock: 100,
        rating: 4.6,
        numReviews: 52,
        isFeatured: true,
        isActive: true,
        createdAt: now,
        updatedAt: now
      },
      {
        _id: 'prod_7',
        name: 'Formal Blazer',
        description: 'Premium formal blazer for professional look',
        price: 5999,
        discountPrice: 4499,
        category: 'cat_men',
        brand: 'Elite Formal',
        images: ['/images/collections/men/men-3.avif'],
        sizes: ['S', 'M', 'L', 'XL', 'XXL'],
        colors: ['Black', 'Navy', 'Grey'],
        stock: 40,
        rating: 4.8,
        numReviews: 65,
        isFeatured: true,
        isActive: true,
        createdAt: now,
        updatedAt: now
      },
      {
        _id: 'prod_8',
        name: 'Polo T-Shirt',
        description: 'Classic polo t-shirt with collar',
        price: 1499,
        discountPrice: 1099,
        category: 'cat_men',
        brand: 'Elite Fashion',
        images: ['/images/collections/men/men-4.avif'],
        sizes: ['S', 'M', 'L', 'XL'],
        colors: ['Red', 'Blue', 'Green', 'White'],
        stock: 120,
        rating: 4.2,
        numReviews: 32,
        isFeatured: false,
        isActive: true,
        createdAt: now,
        updatedAt: now
      },
      {
        _id: 'prod_9',
        name: 'Casual Button Down Shirt',
        description: 'Stylish casual shirt perfect for modern men',
        price: 1799,
        discountPrice: 1299,
        category: 'cat_men',
        brand: 'Elite Fashion',
        images: ['/images/collections/men/men-5.avif'],
        sizes: ['S', 'M', 'L', 'XL'],
        colors: ['Blue', 'White', 'Pink'],
        stock: 90,
        rating: 4.4,
        numReviews: 20,
        isFeatured: false,
        isActive: true,
        createdAt: now,
        updatedAt: now
      },
      {
        _id: 'prod_10',
        name: 'Designer Saree',
        description: 'Elegant designer saree with embroidery',
        price: 8999,
        discountPrice: 6999,
        category: 'cat_women',
        brand: 'Elite Traditional',
        images: ['/images/collections/women/product-02.jpg'],
        sizes: ['One Size'],
        colors: ['Red', 'Blue', 'Green', 'Purple'],
        stock: 25,
        rating: 4.9,
        numReviews: 78,
        isFeatured: true,
        isActive: true,
        createdAt: now,
        updatedAt: now
      },
      {
        _id: 'prod_11',
        name: 'Kurti Set',
        description: 'Comfortable kurti with palazzo pants',
        price: 2499,
        discountPrice: 1899,
        category: 'cat_women',
        brand: 'Elite Women',
        images: ['/images/collections/women/product-04.jpg'],
        sizes: ['S', 'M', 'L', 'XL'],
        colors: ['Yellow', 'Pink', 'Blue'],
        stock: 60,
        rating: 4.5,
        numReviews: 45,
        isFeatured: false,
        isActive: true,
        createdAt: now,
        updatedAt: now
      },
      {
        _id: 'prod_12',
        name: 'Western Top',
        description: 'Trendy western top for casual wear',
        price: 1799,
        discountPrice: 1299,
        category: 'cat_women',
        brand: 'Elite Women',
        images: ['/images/collections/women/product-05.jpg'],
        sizes: ['XS', 'S', 'M', 'L'],
        colors: ['Black', 'White', 'Maroon'],
        stock: 75,
        rating: 4.3,
        numReviews: 28,
        isFeatured: false,
        isActive: true,
        createdAt: now,
        updatedAt: now
      },
      {
        _id: 'prod_13',
        name: 'Kids Denim Jeans',
        description: 'Comfortable denim jeans for active kids',
        price: 1299,
        discountPrice: 899,
        category: 'cat_kids',
        brand: 'Elite Kids',
        images: ['/images/collections/kids/2.jpg'],
        sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-11Y'],
        colors: ['Blue', 'Black'],
        stock: 80,
        rating: 4.4,
        numReviews: 38,
        isFeatured: false,
        isActive: true,
        createdAt: now,
        updatedAt: now
      },
      {
        _id: 'prod_14',
        name: 'Kids Party Dress',
        description: 'Beautiful party dress for special occasions',
        price: 1999,
        discountPrice: 1499,
        category: 'cat_kids',
        brand: 'Elite Kids',
        images: ['/images/collections/kids/3.jpg'],
        sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y'],
        colors: ['Pink', 'Purple', 'White'],
        stock: 45,
        rating: 4.7,
        numReviews: 41,
        isFeatured: true,
        isActive: true,
        createdAt: now,
        updatedAt: now
      },
      {
        _id: 'prod_15',
        name: 'Running Shoes',
        description: 'Lightweight running shoes for sports',
        price: 3499,
        discountPrice: 2699,
        category: 'cat_shoes',
        brand: 'Elite Sports',
        images: ['/images/collections/shoes/2.jpg'],
        sizes: ['7', '8', '9', '10', '11'],
        colors: ['Red', 'Blue', 'Black'],
        stock: 70,
        rating: 4.7,
        numReviews: 82,
        isFeatured: true,
        isActive: true,
        createdAt: now,
        updatedAt: now
      },
      {
        _id: 'prod_16',
        name: 'Formal Shoes',
        description: 'Classic formal shoes for office wear',
        price: 4999,
        discountPrice: 3999,
        category: 'cat_shoes',
        brand: 'Elite Formal',
        images: ['/images/collections/shoes/3.jpg'],
        sizes: ['7', '8', '9', '10', '11', '12'],
        colors: ['Black', 'Brown'],
        stock: 55,
        rating: 4.5,
        numReviews: 71,
        isFeatured: false,
        isActive: true,
        createdAt: now,
        updatedAt: now
      },
      {
        _id: 'prod_17',
        name: 'Casual Loafers',
        description: 'Comfortable loafers for everyday wear',
        price: 2999,
        discountPrice: 2299,
        category: 'cat_shoes',
        brand: 'Elite Footwear',
        images: ['/images/collections/shoes/4.jpg'],
        sizes: ['7', '8', '9', '10', '11'],
        colors: ['Brown', 'Tan', 'Black'],
        stock: 65,
        rating: 4.4,
        numReviews: 48,
        isFeatured: false,
        isActive: true,
        createdAt: now,
        updatedAt: now
      }
    ];

    const existingProductIds = new Set(data.products.map((product) => product._id));
    productSeed.forEach((product) => {
      if (!existingProductIds.has(product._id)) {
        data.products.push(product);
      }
    });

    this.writeData(data);
  }

  static readData() {
    try {
      const data = fs.readFileSync(DB_FILE, 'utf8');
      return JSON.parse(data);
  } catch (error) {
    console.error('Error reading mock DB:', error);
    return {
      users: [],
      products: [],
      categories: [],
      orders: [],
      carts: [],
      returnRequests: [],
      auditLogs: []
    };
  }
}

  static writeData(data) {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
      return true;
    } catch (error) {
      console.error('Error writing mock DB:', error);
      return false;
    }
  }

  static async findOne(model, query) {
    const data = this.readData();
    const items = data[model] || [];
    
    if (model === 'users') {
      return items.find(user => 
        (query.email && user.email === query.email) ||
        (query._id && user._id === query._id)
      );
    }
    
    return items.find(item => {
      return Object.keys(query).every(key => item[key] === query[key]);
    });
  }

  static async create(model, data) {
    const dbData = this.readData();
    const items = dbData[model] || [];
    
    const newItem = {
      _id: Date.now().toString(),
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    items.push(newItem);
    dbData[model] = items;
    
    if (this.writeData(dbData)) {
      return newItem;
    }
    throw new Error('Failed to save data');
  }

  static async find(model, query = {}) {
    const data = this.readData();
    const items = data[model] || [];
    
    if (Object.keys(query).length === 0) {
      return items;
    }
    
    return items.filter(item => {
      return Object.keys(query).every(key => item[key] === query[key]);
    });
  }

  static async findById(model, id) {
    const data = this.readData();
    const items = data[model] || [];
    return items.find(item => item._id === id);
  }

  static async findByIdAndUpdate(model, id, updateData) {
    const data = this.readData();
    const items = data[model] || [];
    const index = items.findIndex(item => item._id === id);
    
    if (index !== -1) {
      items[index] = {
        ...items[index],
        ...updateData,
        updatedAt: new Date().toISOString()
      };
      data[model] = items;
      
      if (this.writeData(data)) {
        return items[index];
      }
    }
    return null;
  }

  static async deleteById(model, id) {
    const data = this.readData();
    const items = data[model] || [];
    const index = items.findIndex(item => item._id === id);
    if (index === -1) {
      return null;
    }

    const [deleted] = items.splice(index, 1);
    data[model] = items;

    if (this.writeData(data)) {
      return deleted;
    }

    return null;
  }
}

module.exports = MockDB;
