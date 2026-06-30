import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import ProductCard from '../components/ProductCard';
import { Filter } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const SHOP_PAGE_CONTENT = {
  default: {
    eyebrow: 'All Collections',
    title: 'Shop All',
    description:
      'Browse every collection in one place with polished essentials, statement looks, and seasonal favorites for the full wardrobe.',
    highlights: ['New arrivals every week', 'Premium styles across categories', 'Easy filtering for faster browsing']
  },
  men: {
    eyebrow: 'Menswear Edit',
    title: 'Men Collection',
    description:
      'Explore sharp shirts, everyday trousers, relaxed layers, and polished staples designed for modern dressing with a refined edge.',
    highlights: ['Tailored everyday pieces', 'Smart casual layering', 'Comfort with a clean finish']
  },
  women: {
    eyebrow: 'Womenswear Edit',
    title: 'Women Collection',
    description:
      'Discover versatile dresses, elegant separates, and statement silhouettes that balance comfort, detail, and confident styling.',
    highlights: ['Soft textures and fluid fits', 'Day-to-evening options', 'Modern styles with premium feel']
  },
  kids: {
    eyebrow: 'Kids Edit',
    title: 'Kids Collection',
    description:
      'Find playful outfits, easy essentials, and comfortable pieces made for movement, bright looks, and everyday wear.',
    highlights: ['Play-ready comfort', 'Colorful everyday basics', 'Easy picks for growing wardrobes']
  },
  accessories: {
    eyebrow: 'Accessories Edit',
    title: 'Accessories Collection',
    description:
      'Complete every look with finishing touches that add personality, practicality, and a more elevated final presentation.',
    highlights: ['Style-finishing details', 'Easy add-on pieces', 'Functional and fashion-forward picks']
  },
  shoes: {
    eyebrow: 'Footwear Edit',
    title: 'Shoes Collection',
    description:
      'Step into versatile footwear options that bring together comfort, clean design, and everyday outfit flexibility.',
    highlights: ['Comfort-led choices', 'Looks for casual and dressed-up wear', 'A stronger finish for every outfit']
  }
};

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    category: searchParams.get('category') || '',
    search: searchParams.get('search') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    sort: searchParams.get('sort') || 'newest'
  });
  const [showFilters, setShowFilters] = useState(false);
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1 });
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const searchParamString = searchParams.toString();
  const normalizedCategory = filters.category.trim().toLowerCase();
  const activePageContent = SHOP_PAGE_CONTENT[normalizedCategory] || SHOP_PAGE_CONTENT.default;
  const showCollectionHero = !normalizedCategory;

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const { data } = await axios.get(`${API_BASE_URL}/api/categories`);
        setCategories(data);
      } catch (error) {
        console.error('Error fetching categories:', error);
        setLoading(false);
      }
    };

    loadCategories();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(searchParamString);
    const nextFilters = {
      category: params.get('category') || '',
      search: params.get('search') || '',
      minPrice: params.get('minPrice') || '',
      maxPrice: params.get('maxPrice') || '',
      sort: params.get('sort') || 'newest'
    };

    setFilters((current) => {
      const hasChanged = Object.keys(nextFilters).some((key) => current[key] !== nextFilters[key]);
      return hasChanged ? nextFilters : current;
    });

    setPagination((current) =>
      current.currentPage === 1 ? current : { ...current, currentPage: 1 }
    );
  }, [searchParamString]);

  useEffect(() => {
    if (categories.length === 0) {
      return;
    }

    const loadProducts = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();

        if (filters.category) {
          const category = categories.find(
            (cat) => cat.name.toLowerCase() === filters.category.toLowerCase()
          );
          if (category) {
            params.append('category', category._id);
          }
        }

        if (filters.search) params.append('search', filters.search);
        if (filters.minPrice) params.append('minPrice', filters.minPrice);
        if (filters.maxPrice) params.append('maxPrice', filters.maxPrice);
        if (filters.sort) params.append('sort', filters.sort);
        params.append('page', pagination.currentPage);
        params.append('limit', 12);

        const { data } = await axios.get(`${API_BASE_URL}/api/products?${params}`);
        setProducts(data.products);
        setPagination({ currentPage: data.currentPage, totalPages: data.totalPages });
      } catch (error) {
        console.error('Error fetching products:', error);
        toast.error('Failed to load products');
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, [categories, filters, pagination.currentPage]);

  const updateSearchParamState = (nextFilters) => {
    const nextParams = new URLSearchParams();

    if (nextFilters.category) nextParams.set('category', nextFilters.category);
    if (nextFilters.search) nextParams.set('search', nextFilters.search);
    if (nextFilters.minPrice) nextParams.set('minPrice', nextFilters.minPrice);
    if (nextFilters.maxPrice) nextParams.set('maxPrice', nextFilters.maxPrice);
    if (nextFilters.sort && nextFilters.sort !== 'newest') nextParams.set('sort', nextFilters.sort);

    setSearchParams(nextParams);
  };

  const handleFilterChange = (key, value) => {
    const nextFilters = { ...filters, [key]: value };
    setFilters(nextFilters);
    updateSearchParamState(nextFilters);
    setPagination({ ...pagination, currentPage: 1 });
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

  const clearFilters = () => {
    const nextFilters = {
      category: '',
      search: '',
      minPrice: '',
      maxPrice: '',
      sort: 'newest'
    };

    setFilters(nextFilters);
    setSearchParams({});
  };

  return (
    <div className="min-h-screen bg-white" data-testid="shop-page">
      <div className="luxury-container py-12">
        {showCollectionHero && (
          <div className="mb-8 rounded-[2rem] overflow-hidden bg-[#0E1A34] text-white shadow-xl">
            <div className="grid grid-cols-1 xl:grid-cols-[1.1fr_0.9fr]">
              <div className="p-8 md:p-10">
                <p className="text-xs uppercase tracking-[0.35em] text-white/60 mb-3">
                  {activePageContent.eyebrow}
                </p>
                <h1
                  className="text-4xl md:text-5xl mb-4"
                  style={{ fontFamily: "'Playfair Display', serif" }}
                  data-testid="shop-heading"
                >
                  {activePageContent.title}
                </h1>
                <p className="text-lg text-white/75 leading-relaxed max-w-3xl">
                  {activePageContent.description}
                </p>
              </div>

              <div className="p-8 md:p-10 bg-white/5 border-t xl:border-t-0 xl:border-l border-white/10">
                <p className="text-xs uppercase tracking-[0.35em] text-white/60 mb-4">Page Highlights</p>
                <div className="grid grid-cols-1 gap-4">
                  {activePageContent.highlights.map((highlight) => (
                    <div
                      key={highlight}
                      className="rounded-[1.5rem] border border-white/10 bg-white/10 px-5 py-4 text-white/85"
                    >
                      {highlight}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between mb-8">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-gray-500 mb-1">
              {loading ? 'Loading collection' : `${products.length} products currently visible`}
            </p>
            <p className="text-gray-600">
              {normalizedCategory
                ? `You are viewing the ${normalizedCategory} category page.`
                : 'Choose a category or use filters to refine the full collection.'}
            </p>
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="lg:hidden flex items-center space-x-2 btn-secondary"
            data-testid="mobile-filter-toggle"
          >
            <Filter size={18} />
            <span>Filters</span>
          </button>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          <aside className={`lg:w-64 ${showFilters ? 'block' : 'hidden lg:block'}`} data-testid="filters-sidebar">
            <div className="bg-[#F9F5F1] p-6 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold uppercase tracking-wider">Filters</h3>
                <button onClick={clearFilters} className="text-sm text-[#6366F1] hover:underline" data-testid="clear-filters-button">
                  Clear All
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium uppercase tracking-wider mb-3">Search</label>
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  placeholder="Search products..."
                  className="w-full px-4 py-2 border border-gray-300 focus:border-[#6366F1] transition-colors"
                  data-testid="search-input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium uppercase tracking-wider mb-3">Category</label>
                <select
                  value={filters.category}
                  onChange={(e) => handleFilterChange('category', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 focus:border-[#6366F1] transition-colors"
                  data-testid="category-filter"
                >
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat.name.toLowerCase()}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium uppercase tracking-wider mb-3">Price Range</label>
                <div className="flex space-x-2">
                  <input
                    type="number"
                    value={filters.minPrice}
                    onChange={(e) => handleFilterChange('minPrice', e.target.value)}
                    placeholder="Min"
                    className="w-1/2 px-4 py-2 border border-gray-300 focus:border-[#6366F1] transition-colors"
                    data-testid="min-price-input"
                  />
                  <input
                    type="number"
                    value={filters.maxPrice}
                    onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
                    placeholder="Max"
                    className="w-1/2 px-4 py-2 border border-gray-300 focus:border-[#6366F1] transition-colors"
                    data-testid="max-price-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium uppercase tracking-wider mb-3">Sort By</label>
                <select
                  value={filters.sort}
                  onChange={(e) => handleFilterChange('sort', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 focus:border-[#6366F1] transition-colors"
                  data-testid="sort-filter"
                >
                  <option value="newest">Newest</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                </select>
              </div>
            </div>
          </aside>

          <main className="flex-1">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="loading-spinner"></div>
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-20" data-testid="no-products-message">
                <p className="text-xl text-gray-500">No products found</p>
                <button onClick={clearFilters} className="mt-4 btn-secondary">
                  Clear Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12" data-testid="products-grid">
                  {products.map((product) => (
                    <ProductCard
                      key={product._id}
                      product={product}
                      onAddToWishlist={handleAddToWishlist}
                      onAddToCart={handleAddToCart}
                    />
                  ))}
                </div>

                {pagination.totalPages > 1 && (
                  <div className="flex justify-center items-center space-x-4 mt-12" data-testid="pagination">
                    <button
                      onClick={() => setPagination({ ...pagination, currentPage: pagination.currentPage - 1 })}
                      disabled={pagination.currentPage === 1}
                      className="btn-secondary disabled:opacity-50"
                      data-testid="prev-page-button"
                    >
                      Previous
                    </button>
                    <span className="text-sm">
                      Page {pagination.currentPage} of {pagination.totalPages}
                    </span>
                    <button
                      onClick={() => setPagination({ ...pagination, currentPage: pagination.currentPage + 1 })}
                      disabled={pagination.currentPage === pagination.totalPages}
                      className="btn-secondary disabled:opacity-50"
                      data-testid="next-page-button"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};

export default Shop;
