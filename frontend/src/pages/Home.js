import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import ProductCard from '../components/ProductCard';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const CATEGORY_CARDS = [
  { name: 'Men', link: '/shop?category=men', image: '/images/collections/men/men-1.avif' },
  { name: 'Women', link: '/shop?category=women', image: '/images/collections/women/product-01.jpg' },
  { name: 'Kids', link: '/shop?category=kids', image: '/images/collections/kids/kids-1.jpg' },
  { name: 'Accessories', link: '/shop?category=accessories', image: '/images/collections/accessories/1.jpg' },
  { name: 'Shoes', link: '/shop?category=shoes', image: '/images/collections/shoes/10.jpg' }
];

const CATEGORY_SHOWCASE = [
  {
    name: 'Men',
    heading: 'Modern Menswear',
    description: 'Crisp layers, tailored fits, and everyday staples.',
    link: '/shop?category=men',
    products: [
      {
        brand: 'Elite',
        name: 'Oxford Button-Down',
        price: '1299',
        image: '/images/collections/men/men-1.avif'
      },
      {
        brand: 'Elite',
        name: 'Tailored Linen Shirt',
        price: '1599',
        image: '/images/collections/men/men-2.avif'
      },
      {
        brand: 'Elite',
        name: 'Slim Chino Pants',
        price: '1699',
        image: '/images/collections/men/men-3.avif'
      },
      {
        brand: 'Elite',
        name: 'Minimal Crew Tee',
        price: '799',
        image: '/images/collections/men/men-4.avif'
      },
      {
        brand: 'Elite',
        name: 'Textured Polo',
        price: '999',
        image: '/images/collections/men/men-5.avif'
      },
      {
        brand: 'Elite',
        name: 'Weekend Overshirt',
        price: '1799',
        image: '/images/collections/men/men-6.jpg'
      }
    ]
  },
  {
    name: 'Women',
    heading: 'Women Favorites',
    description: 'Flowing silhouettes and confident statement pieces.',
    link: '/shop?category=women',
    products: [
      {
        brand: 'Elite',
        name: 'Soft Knit Top',
        price: '1199',
        image: '/images/collections/women/product-01.jpg'
      },
      {
        brand: 'Elite',
        name: 'Satin Midi Dress',
        price: '2499',
        image: '/images/collections/women/product-02.jpg'
      },
      {
        brand: 'Elite',
        name: 'Linen Wrap Blouse',
        price: '1499',
        image: '/images/collections/women/product-04.jpg'
      },
      {
        brand: 'Elite',
        name: 'Pleated Skirt',
        price: '1899',
        image: '/images/collections/women/product-05.jpg'
      },
      {
        brand: 'Elite',
        name: 'Relaxed Denim',
        price: '1699',
        image: '/images/collections/women/product-07.jpg'
      },
      {
        brand: 'Elite',
        name: 'Evening Camisole',
        price: '999',
        image: '/images/collections/women/product-08.jpg'
      }
    ]
  },
  {
    name: 'Kids',
    heading: 'Kids Essentials',
    description: 'Play-ready comfort with bright everyday style.',
    link: '/shop?category=kids',
    products: [
      {
        brand: 'Elite',
        name: 'Cozy Sweat Set',
        price: '699',
        image: '/images/collections/kids/kids-1.jpg'
      },
      {
        brand: 'Elite',
        name: 'Printed Play Tee',
        price: '499',
        image: '/images/collections/kids/kids-2.jpg'
      },
      {
        brand: 'Elite',
        name: 'Denim Jacket',
        price: '1299',
        image: '/images/collections/kids/kids-3.jpg'
      },
      {
        brand: 'Elite',
        name: 'Summer Romper',
        price: '799',
        image: '/images/collections/kids/kids-4.jpg'
      },
      {
        brand: 'Elite',
        name: 'Stretch Joggers',
        price: '599',
        image: '/images/collections/kids/kids-5.jpg'
      },
      {
        brand: 'Elite',
        name: 'Everyday Hoodie',
        price: '899',
        image: '/images/collections/kids/kids-6.jpg'
      }
    ]
  }
];

const Home = () => {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/products/featured`);
      setFeaturedProducts(data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToWishlist = async (productId) => {
    if (!isAuthenticated) {
      toast.error('Please login to add to wishlist');
      return;
    }
    try {
      await axios.post(`${API_BASE_URL}/api/wishlist`, { productId });
      toast.success('Added to wishlist');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add to wishlist');
    }
  };

  const handleAddToCart = async (product) => {
    if (!isAuthenticated) {
      toast.error('Please login to add to cart');
      return;
    }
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
    <div className="min-h-screen">
      <section className="relative min-h-screen flex items-center overflow-hidden" data-testid="hero-section" style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
      }}>
        <div className="absolute inset-0 opacity-20">
          <div className="absolute inset-0" style={{
            backgroundImage: 'url(https://images.pexels.com/photos/5705490/pexels-photo-5705490.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            mixBlendMode: 'overlay'
          }}></div>
        </div>
        
        <div className="relative z-10 luxury-container w-full py-20">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-3xl"
          >
            <h1 className="text-6xl md:text-8xl mb-6 text-white font-bold" style={{ fontFamily: "'Playfair Display', serif" }} data-testid="hero-title">
              Elite <span className="italic">Fashion</span>
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-white/90 font-light leading-relaxed" data-testid="hero-subtitle">
              Discover premium collections that define your style. Modern. Elegant. Timeless.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/shop">
                <button className="btn-primary bg-white text-[#667eea] hover:bg-white/90" style={{
                  background: 'white',
                  color: '#667eea'
                }} data-testid="hero-cta-button">
                  Explore Collection
                </button>
              </Link>
              <Link to="/shop?category=kids">
                <button className="btn-secondary border-white text-white hover:bg-white hover:text-[#667eea]">
                  New Kids Collection
                </button>
              </Link>
            </div>
          </motion.div>
        </div>
        
        {/* Decorative Elements */}
        <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-white to-transparent"></div>
      </section>

      <section className="section-spacing bg-white" data-testid="categories-section">
        <div className="luxury-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-5xl md:text-6xl mb-4 gradient-text" style={{ fontFamily: "'Playfair Display', serif" }} data-testid="categories-heading">
              Shop by Category
            </h2>
            <p className="text-xl text-gray-600">Curated collections for every style</p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {CATEGORY_CARDS.map((category, index) => (
              <motion.div
                key={category.name}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                data-testid="category-card"
                className="group"
              >
                <Link to={category.link} className="block">
                  <div className="relative overflow-hidden rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-500">
                    <div className="aspect-[3/4]" style={{
                      backgroundImage: `url(${category.image})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center'
                    }}></div>
                    
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent group-hover:from-purple-600/80 transition-all duration-500"></div>
                    
                    <div className="absolute inset-0 flex flex-col items-center justify-end p-6 transform group-hover:scale-105 transition-transform duration-500">
                      <h3 className="text-white text-3xl font-bold uppercase tracking-wider mb-2" style={{ fontFamily: "'Playfair Display', serif" }}>
                        {category.name}
                      </h3>
                      <span className="text-white/80 text-sm uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        Explore →
                      </span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-spacing bg-[#F9F5F1]" data-testid="category-showcase-section">
        <div className="luxury-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl mb-4" style={{ fontFamily: "'Playfair Display', serif" }}>
              Curated Category Looks
            </h2>
            <p className="text-gray-600">Fresh styles across men, women, and kids.</p>
          </motion.div>

          <div className="space-y-16">
            {CATEGORY_SHOWCASE.map((category) => (
              <div key={category.name} className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.4em] text-[#6366F1]">{category.name}</p>
                    <h3 className="text-3xl md:text-4xl" style={{ fontFamily: "'Playfair Display', serif" }}>
                      {category.heading}
                    </h3>
                    <p className="text-gray-600">{category.description}</p>
                  </div>
                  <Link to={category.link} className="btn-secondary">
                    View {category.name}
                  </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-5">
                  {category.products.map((product) => (
                    <div key={product.name} className="product-card group bg-white">
                      <Link to={category.link} className="block">
                        <img
                          src={product.image}
                          alt={product.name}
                          className="product-image"
                          loading="lazy"
                        />
                      </Link>
                      <div className="px-4 pb-4 pt-3 space-y-1">
                        <p className="text-[10px] uppercase tracking-[0.3em] text-gray-500">{product.brand}</p>
                        <h4 className="text-sm font-semibold text-gray-900">{product.name}</h4>
                        <div className="flex items-center gap-2 text-sm">
                          <span className="font-semibold text-[#6366F1]">Rs. {product.price}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-spacing" data-testid="featured-products-section">
        <div className="luxury-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl mb-4" style={{ fontFamily: "'Playfair Display', serif" }} data-testid="featured-heading">
              Featured Collection
            </h2>
            <p className="text-gray-600 tracking-wide">Handpicked pieces for the discerning wardrobe</p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-12">
            {featuredProducts.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                onAddToWishlist={handleAddToWishlist}
                onAddToCart={handleAddToCart}
              />
            ))}
          </div>

          <div className="text-center mt-12">
            <Link to="/shop">
              <button className="btn-secondary" data-testid="view-all-button">View All Products</button>
            </Link>
          </div>
        </div>
      </section>

      <section className="section-spacing relative overflow-hidden" style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
      }} data-testid="cta-section">
        <div className="luxury-container text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
          >
            <h2 className="text-5xl md:text-6xl mb-6 text-white" style={{ fontFamily: "'Playfair Display', serif" }}>
              Join Our Elite Community
            </h2>
            <p className="text-xl mb-10 text-white/90 max-w-2xl mx-auto leading-relaxed">
              Subscribe to receive exclusive offers, style tips, and early access to new collections.
            </p>
            <div className="flex flex-col sm:flex-row justify-center items-center gap-4 max-w-xl mx-auto">
              <input
                type="email"
                placeholder="Enter your email"
                className="w-full sm:flex-1 px-6 py-4 rounded-lg bg-white/20 backdrop-blur-md border border-white/30 text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/50"
                data-testid="newsletter-input"
              />
              <button className="w-full sm:w-auto btn-primary bg-white text-purple-600 hover:bg-white/90" style={{
                background: 'white',
                color: '#667eea'
              }} data-testid="newsletter-button">Subscribe</button>
            </div>
          </motion.div>
        </div>
        
        {/* Decorative circles */}
        <div className="absolute top-10 right-10 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-10 left-10 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl"></div>
      </section>
    </div>
  );
};

export default Home;
