const mongoose = require('mongoose');
const { loadEnv } = require('./config/env');
const User = require('./models/User');
const Category = require('./models/Category');
const Product = require('./models/Product');
const Coupon = require('./models/Coupon');

loadEnv();

const connectDB = async () => {
  try {
    const mongoURL = process.env.MONGO_CLUSTER_URL;
    const dbName = process.env.DB_NAME || 'elite_fashion';
    
    await mongoose.connect(`${mongoURL}${dbName}`);
    
    console.log('✓ MongoDB Connected');
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

const seedData = async () => {
  try {
    await connectDB();

    await User.deleteMany({});
    await Category.deleteMany({});
    await Product.deleteMany({});
    await Coupon.deleteMany({});

    console.log('Deleted existing data');

    const admin = await User.create({
      name: 'Admin',
      email: 'admin@elitefashion.com',
      password: 'Admin@123',
      role: 'admin',
      phone: '9876543210',
      isActive: true,
      isVerified: true
    });

    console.log('✓ Admin user created');

    const menCategory = await Category.create({ name: 'Men', description: 'Men\'s Fashion Collection', isActive: true });
    const womenCategory = await Category.create({ name: 'Women', description: 'Women\'s Fashion Collection', isActive: true });
    const kidsCategory = await Category.create({ name: 'Kids', description: 'Kids Fashion Collection', isActive: true });
    const accessoriesCategory = await Category.create({ name: 'Accessories', description: 'Fashion Accessories', isActive: true });
    const shoesCategory = await Category.create({ name: 'Shoes', description: 'Premium Footwear', isActive: true });

    const categories = [menCategory, womenCategory, kidsCategory, accessoriesCategory, shoesCategory];

    console.log('✓ Categories created');

    const product1 = await Product.create({
      name: 'Premium Cotton T-Shirt',
      description: 'Comfortable premium cotton t-shirt with modern fit',
      price: 1299,
      discountPrice: 999,
      category: categories[0]._id,
      brand: 'Elite Fashion',
      images: ['https://images.pexels.com/photos/1232594/pexels-photo-1232594.jpeg'],
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Black', 'White', 'Navy'],
      stock: 100,
      rating: 4.5,
      numReviews: 15,
      isFeatured: true,
      isActive: true
    });

    const product2 = await Product.create({
      name: 'Slim Fit Denim Jeans',
      description: 'Classic slim fit denim jeans with stretch comfort',
      price: 2499,
      discountPrice: 1999,
      category: categories[0]._id,
      brand: 'Elite Denim',
      images: ['https://images.pexels.com/photos/1598507/pexels-photo-1598507.jpeg'],
      sizes: ['28', '30', '32', '34', '36'],
      colors: ['Blue', 'Black', 'Grey'],
      stock: 80,
      rating: 4.3,
      numReviews: 25,
      isFeatured: true,
      isActive: true
    });

    const product3 = await Product.create({
      name: 'Elegant Summer Dress',
      description: 'Beautiful floral summer dress perfect for any occasion',
      price: 3999,
      discountPrice: 2999,
      category: categories[1]._id,
      brand: 'Elite Women',
      images: ['https://images.pexels.com/photos/1055691/pexels-photo-1055691.jpeg'],
      sizes: ['XS', 'S', 'M', 'L'],
      colors: ['Floral', 'Blue', 'Pink'],
      stock: 50,
      rating: 4.8,
      numReviews: 42,
      isFeatured: true,
      isActive: true
    });

    const product4 = await Product.create({
      name: 'Classic Leather Wallet',
      description: 'Genuine leather wallet with multiple card slots',
      price: 1499,
      discountPrice: 999,
      category: categories[3]._id,
      brand: 'Elite Accessories',
      images: ['https://images.pexels.com/photos/1068523/pexels-photo-1068523.jpeg'],
      sizes: ['One Size'],
      colors: ['Brown', 'Black'],
      stock: 150,
      rating: 4.6,
      numReviews: 88,
      isFeatured: false,
      isActive: true
    });

    const product5 = await Product.create({
      name: 'Premium Sneakers',
      description: 'Comfortable premium sneakers for everyday wear',
      price: 3999,
      discountPrice: 2999,
      category: categories[4]._id,
      brand: 'Elite Footwear',
      images: ['https://images.pexels.com/photos/2529148/pexels-photo-2529148.jpeg'],
      sizes: ['7', '8', '9', '10', '11'],
      colors: ['White', 'Black', 'Grey'],
      stock: 60,
      rating: 4.7,
      numReviews: 34,
      isFeatured: true,
      isActive: true
    });

    const product6 = await Product.create({
      name: 'Casual Button Down Shirt',
      description: 'Stylish casual shirt perfect for modern men',
      price: 1799,
      discountPrice: 1299,
      category: categories[0]._id,
      brand: 'Elite Fashion',
      images: ['https://images.pexels.com/photos/2897530/pexels-photo-2897530.jpeg'],
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Blue', 'White', 'Pink'],
      stock: 90,
      rating: 4.4,
      numReviews: 20,
      isFeatured: false,
      isActive: true
    });

    await Product.create({
      name: 'Formal Blazer',
      description: 'Premium formal blazer for professional look',
      price: 5999,
      discountPrice: 4499,
      category: categories[0]._id,
      brand: 'Elite Formal',
      images: ['https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=400'],
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      colors: ['Black', 'Navy', 'Grey'],
      stock: 40,
      rating: 4.8,
      numReviews: 65,
      isFeatured: true,
      isActive: true
    });

    await Product.create({
      name: 'Polo T-Shirt',
      description: 'Classic polo t-shirt with collar',
      price: 1499,
      discountPrice: 1099,
      category: categories[0]._id,
      brand: 'Elite Fashion',
      images: ['https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=400'],
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Red', 'Blue', 'Green', 'White'],
      stock: 120,
      rating: 4.2,
      numReviews: 32,
      isFeatured: false,
      isActive: true
    });

    await Product.create({
      name: 'Designer Saree',
      description: 'Elegant designer saree with embroidery',
      price: 8999,
      discountPrice: 6999,
      category: categories[1]._id,
      brand: 'Elite Traditional',
      images: ['https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=400'],
      sizes: ['One Size'],
      colors: ['Red', 'Blue', 'Green', 'Purple'],
      stock: 25,
      rating: 4.9,
      numReviews: 78,
      isFeatured: true,
      isActive: true
    });

    await Product.create({
      name: 'Kurti Set',
      description: 'Comfortable kurti with palazzo pants',
      price: 2499,
      discountPrice: 1899,
      category: categories[1]._id,
      brand: 'Elite Women',
      images: ['https://images.unsplash.com/photo-1583391733981-4b7d4e5f8f7d?w=400'],
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Yellow', 'Pink', 'Blue'],
      stock: 60,
      rating: 4.5,
      numReviews: 45,
      isFeatured: false,
      isActive: true
    });

    await Product.create({
      name: 'Western Top',
      description: 'Trendy western top for casual wear',
      price: 1799,
      discountPrice: 1299,
      category: categories[1]._id,
      brand: 'Elite Women',
      images: ['https://images.unsplash.com/photo-1564859228273-274232fdb516?w=400'],
      sizes: ['XS', 'S', 'M', 'L'],
      colors: ['Black', 'White', 'Maroon'],
      stock: 75,
      rating: 4.3,
      numReviews: 28,
      isFeatured: false,
      isActive: true
    });

    await Product.create({
      name: 'Kids Cartoon T-Shirt',
      description: 'Cute cartoon printed t-shirt for kids',
      price: 699,
      discountPrice: 499,
      category: categories[2]._id,
      brand: 'Elite Kids',
      images: ['https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=400'],
      sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y'],
      colors: ['Red', 'Blue', 'Yellow'],
      stock: 100,
      rating: 4.6,
      numReviews: 52,
      isFeatured: true,
      isActive: true
    });

    await Product.create({
      name: 'Kids Denim Jeans',
      description: 'Comfortable denim jeans for active kids',
      price: 1299,
      discountPrice: 899,
      category: categories[2]._id,
      brand: 'Elite Kids',
      images: ['https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?w=400'],
      sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-11Y'],
      colors: ['Blue', 'Black'],
      stock: 80,
      rating: 4.4,
      numReviews: 38,
      isFeatured: false,
      isActive: true
    });

    await Product.create({
      name: 'Kids Party Dress',
      description: 'Beautiful party dress for special occasions',
      price: 1999,
      discountPrice: 1499,
      category: categories[2]._id,
      brand: 'Elite Kids',
      images: ['https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?w=400'],
      sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y'],
      colors: ['Pink', 'Purple', 'White'],
      stock: 45,
      rating: 4.7,
      numReviews: 41,
      isFeatured: true,
      isActive: true
    });

    await Product.create({
      name: 'Leather Handbag',
      description: 'Premium leather handbag for women',
      price: 3999,
      discountPrice: 2999,
      category: categories[3]._id,
      brand: 'Elite Accessories',
      images: ['https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400'],
      sizes: ['One Size'],
      colors: ['Black', 'Brown', 'Tan'],
      stock: 35,
      rating: 4.6,
      numReviews: 67,
      isFeatured: false,
      isActive: true
    });

    await Product.create({
      name: 'Designer Watch',
      description: 'Elegant designer watch for men',
      price: 5999,
      discountPrice: 4499,
      category: categories[3]._id,
      brand: 'Elite Accessories',
      images: ['https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=400'],
      sizes: ['One Size'],
      colors: ['Silver', 'Gold', 'Black'],
      stock: 50,
      rating: 4.8,
      numReviews: 94,
      isFeatured: true,
      isActive: true
    });

    await Product.create({
      name: 'Sunglasses',
      description: 'Stylish sunglasses with UV protection',
      price: 1999,
      discountPrice: 1499,
      category: categories[3]._id,
      brand: 'Elite Accessories',
      images: ['https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400'],
      sizes: ['One Size'],
      colors: ['Black', 'Brown', 'Blue'],
      stock: 90,
      rating: 4.3,
      numReviews: 56,
      isFeatured: false,
      isActive: true
    });

    await Product.create({
      name: 'Running Shoes',
      description: 'Lightweight running shoes for sports',
      price: 3499,
      discountPrice: 2699,
      category: categories[4]._id,
      brand: 'Elite Sports',
      images: ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400'],
      sizes: ['7', '8', '9', '10', '11'],
      colors: ['Red', 'Blue', 'Black'],
      stock: 70,
      rating: 4.7,
      numReviews: 82,
      isFeatured: true,
      isActive: true
    });

    await Product.create({
      name: 'Formal Shoes',
      description: 'Classic formal shoes for office wear',
      price: 4999,
      discountPrice: 3999,
      category: categories[4]._id,
      brand: 'Elite Formal',
      images: ['https://images.unsplash.com/photo-1614252369475-531eba835eb1?w=400'],
      sizes: ['7', '8', '9', '10', '11', '12'],
      colors: ['Black', 'Brown'],
      stock: 55,
      rating: 4.5,
      numReviews: 71,
      isFeatured: false,
      isActive: true
    });

    await Product.create({
      name: 'Casual Loafers',
      description: 'Comfortable loafers for everyday wear',
      price: 2999,
      discountPrice: 2299,
      category: categories[4]._id,
      brand: 'Elite Footwear',
      images: ['https://images.unsplash.com/photo-1533867617858-e7b97e060509?w=400'],
      sizes: ['7', '8', '9', '10', '11'],
      colors: ['Brown', 'Tan', 'Black'],
      stock: 65,
      rating: 4.4,
      numReviews: 48,
      isFeatured: false,
      isActive: true
    });

    console.log('✓ Products created');

    const coupons = await Coupon.insertMany([
      {
        code: 'WELCOME20',
        description: '20% off on your first order',
        discountType: 'percentage',
        discountValue: 20,
        minPurchase: 1000,
        maxDiscount: 500,
        usageLimit: 100,
        validFrom: new Date(),
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        isActive: true
      },
      {
        code: 'FLAT500',
        description: 'Flat ₹500 off on orders above ₹3000',
        discountType: 'fixed',
        discountValue: 500,
        minPurchase: 3000,
        validFrom: new Date(),
        validUntil: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        isActive: true
      }
    ]);

    console.log('✓ Coupons created');
    console.log('\n✓ Database seeded successfully!');
    console.log('\nAdmin Credentials:');
    console.log('Email: admin@elitefashion.com');
    console.log('Password: Admin@123');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
};

seedData();
