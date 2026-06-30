import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Upload, Search, Pencil, Trash2, Download } from 'lucide-react';
import axios from 'axios';
import { API_BASE_URL } from '../../config';
import { toast } from 'sonner';
import AdminModal from '../../components/AdminModal';

const Products = () => {
  const emptyForm = {
    name: '',
    description: '',
    price: '',
    discountPrice: '',
    category: '',
    brand: '',
    images: '',
    sizes: '',
    colors: '',
    stock: '',
    isFeatured: false,
    isActive: true
  };

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [summary, setSummary] = useState({ total: 0 });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [uploadingImages, setUploadingImages] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const csvInputRef = useRef(null);
  const imageInputRef = useRef(null);

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const limit = 50;
      let page = 1;
      let totalPages = 1;
      let totalProducts = 0;
      let allProducts = [];

      while (page <= totalPages) {
        const { data } = await axios.get(`${API_BASE_URL}/api/products?page=${page}&limit=${limit}`);
        const nextProducts = data.products || [];
        allProducts = allProducts.concat(nextProducts);
        totalPages = data.totalPages || 1;
        totalProducts = data.totalProducts || allProducts.length;
        page += 1;
      }

      setProducts(allProducts);
      setSummary({ total: totalProducts });
    } catch (error) {
      console.error('Error fetching products:', error);
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/categories`);
      setCategories(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching categories:', error);
      toast.error('Failed to load categories');
    }
  };

  const filteredProducts = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return products;
    return products.filter((product) => {
      const name = product.name?.toLowerCase() || '';
      const brand = product.brand?.toLowerCase() || '';
      const category =
        typeof product.category === 'string'
          ? product.category.toLowerCase()
          : product.category?.name?.toLowerCase() || '';
      return name.includes(term) || brand.includes(term) || category.includes(term);
    });
  }, [products, searchTerm]);

  const lowStockCount = products.filter((product) => Number(product.stock || 0) <= 10).length;
  const featuredCount = products.filter((product) => product.isFeatured).length;
  const outOfStockCount = products.filter((product) => Number(product.stock || 0) === 0).length;

  const parseList = (value) => {
    if (!value) return [];
    return String(value)
      .split(/[|;,]/)
      .map((item) => item.trim())
      .filter(Boolean);
  };

  const imageList = useMemo(() => parseList(formData.images), [formData.images]);

  const formatCurrency = (value) =>
    `Rs. ${Number(value || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;

  const extractFilename = (disposition) => {
    if (!disposition) return '';
    const match = disposition.match(/filename="?([^"]+)"?/i);
    return match ? match[1] : '';
  };

  const downloadBlob = (blob, filename) => {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => window.URL.revokeObjectURL(url), 1000);
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormData(emptyForm);
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name || '',
      description: product.description || '',
      price: product.price || '',
      discountPrice: product.discountPrice || '',
      category: product.category?._id || product.category || '',
      brand: product.brand || '',
      images: Array.isArray(product.images) ? product.images.join(', ') : '',
      sizes: Array.isArray(product.sizes) ? product.sizes.join(', ') : '',
      colors: Array.isArray(product.colors) ? product.colors.join(', ') : '',
      stock: product.stock ?? '',
      isFeatured: !!product.isFeatured,
      isActive: product.isActive !== false
    });
    setModalOpen(true);
  };

  const handleFormChange = (event) => {
    const { name, value, type, checked } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const buildPayload = () => {
    if (!formData.name || !formData.description || !formData.price || !formData.category || !formData.brand) {
      toast.error('Please fill in all required fields.');
      return null;
    }

    const payload = {
      name: formData.name.trim(),
      description: formData.description.trim(),
      price: Number(formData.price),
      category: formData.category,
      brand: formData.brand.trim(),
      stock: Number(formData.stock || 0),
      isFeatured: formData.isFeatured,
      isActive: formData.isActive
    };

    if (formData.discountPrice) {
      payload.discountPrice = Number(formData.discountPrice);
    }

    const images = formData.images
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    if (images.length > 0) payload.images = images;

    const sizes = formData.sizes
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    if (sizes.length > 0) payload.sizes = sizes;

    const colors = formData.colors
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    if (colors.length > 0) payload.colors = colors;

    return payload;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const payload = buildPayload();
    if (!payload) return;

    try {
      if (editingProduct) {
        await axios.put(`${API_BASE_URL}/api/products/${editingProduct._id}`, payload);
        toast.success('Product updated');
      } else {
        await axios.post(`${API_BASE_URL}/api/products`, payload);
        toast.success('Product created');
      }
      setModalOpen(false);
      setEditingProduct(null);
      fetchProducts();
    } catch (error) {
      console.error('Error saving product:', error);
      toast.error(error.response?.data?.message || 'Failed to save product');
    }
  };

  const handleDelete = async (product) => {
    const confirmed = window.confirm(`Delete ${product.name}? This cannot be undone.`);
    if (!confirmed) return;

    try {
      await axios.delete(`${API_BASE_URL}/api/products/${product._id}`);
      toast.success('Product deleted');
      fetchProducts();
    } catch (error) {
      console.error('Error deleting product:', error);
      toast.error(error.response?.data?.message || 'Failed to delete product');
    }
  };

  const handleCsvImport = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const payload = new FormData();
    payload.append('file', file);

    try {
      const { data } = await axios.post(`${API_BASE_URL}/api/admin/products/import`, payload);
      toast.success(
        `Import complete: ${data.created || 0} created, ${data.updated || 0} updated, ${data.skipped || 0} skipped`
      );
      fetchProducts();
    } catch (error) {
      console.error('Error importing products:', error);
      toast.error(error.response?.data?.message || 'Failed to import CSV');
    } finally {
      event.target.value = '';
    }
  };

  const handleCsvExport = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/admin/products/export`, {
        responseType: 'blob'
      });
      const filename =
        extractFilename(response.headers['content-disposition']) || `products-${Date.now()}.csv`;
      downloadBlob(response.data, filename);
    } catch (error) {
      console.error('Error exporting products:', error);
      toast.error('Failed to export CSV');
    }
  };

  const handleImageUpload = async (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;
    const payload = new FormData();
    files.forEach((file) => payload.append('images', file));

    setUploadingImages(true);
    try {
      const { data } = await axios.post(`${API_BASE_URL}/api/admin/uploads`, payload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const urls = (data.files || []).map((file) => file.url).filter(Boolean);
      if (urls.length > 0) {
        const updated = [...imageList, ...urls].join(', ');
        setFormData((prev) => ({ ...prev, images: updated }));
        toast.success('Images uploaded');
      }
    } catch (error) {
      console.error('Error uploading images:', error);
      toast.error(error.response?.data?.message || 'Image upload failed');
    } finally {
      setUploadingImages(false);
      event.target.value = '';
    }
  };

  const removeImage = (url) => {
    const updated = imageList.filter((item) => item !== url);
    setFormData((prev) => ({ ...prev, images: updated.join(', ') }));
  };

  return (
    <div className="space-y-8" data-testid="admin-products">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Catalog</p>
          <h1 className="text-3xl md:text-4xl mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
            Products
          </h1>
          <p className="text-sm text-[#1A1A1A]/60 mt-2">
            Curate the collection and keep inventory balanced across seasons.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => csvInputRef.current?.click()}
            className="flex items-center gap-2 border border-[#A0522D] text-[#A0522D] px-4 py-2 text-xs uppercase tracking-[0.3em] rounded-sm transition-all duration-300 hover:bg-[#A0522D] hover:text-white"
          >
            <Upload className="h-4 w-4" />
            Import CSV
          </button>
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleCsvImport}
          />
          <button
            type="button"
            onClick={handleCsvExport}
            className="flex items-center gap-2 border border-black/10 text-[#1A1A1A] px-4 py-2 text-xs uppercase tracking-[0.3em] rounded-sm transition-all duration-300 hover:border-[#A0522D] hover:text-[#A0522D]"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="flex items-center gap-2 bg-[#A0522D] text-white px-4 py-2 text-xs uppercase tracking-[0.3em] rounded-sm transition-all duration-300 hover:bg-[#7A3E22]"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: 'Active Products', value: summary.total.toLocaleString('en-IN'), detail: 'Live in the catalog' },
          { label: 'Low Stock', value: lowStockCount.toLocaleString('en-IN'), detail: 'Below 10 units' },
          { label: 'Featured', value: featuredCount.toLocaleString('en-IN'), detail: 'Highlighted in collections' }
        ].map((item) => (
          <div
            key={item.label}
            className="bg-white border border-black/5 rounded-sm p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]"
          >
            <p className="text-xs uppercase tracking-[0.3em] text-[#1A1A1A]/50">{item.label}</p>
            <p className="text-3xl font-semibold mt-4">{item.value}</p>
            <p className="text-sm text-[#1A1A1A]/60 mt-2">{item.detail}</p>
          </div>
        ))}
      </div>

      <section className="bg-white border border-black/5 rounded-sm p-6 md:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Inventory</p>
            <h2 className="text-2xl font-semibold mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
              Featured Inventory
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 border-b border-black/10 py-2">
              <Search className="h-4 w-4 text-[#1A1A1A]/50" />
              <input
                type="search"
                placeholder="Search products"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="bg-transparent text-sm uppercase tracking-[0.2em] placeholder:text-[#1A1A1A]/40 focus:outline-none"
              />
            </div>
            <button
              type="button"
              className="border border-black/10 px-4 py-2 text-xs uppercase tracking-[0.3em] rounded-sm transition-all duration-300 hover:border-[#A0522D] hover:text-[#A0522D]"
            >
              Filters
            </button>
          </div>
        </div>
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="loading-spinner"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-black/5 text-left text-xs uppercase tracking-[0.2em] text-[#1A1A1A]/60">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Price</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => {
                  const categoryName =
                    typeof product.category === 'string' ? product.category : product.category?.name;
                  const stockValue = Number(product.stock || 0);
                  const statusLabel = stockValue === 0 ? 'Out of stock' : stockValue <= 10 ? 'Low stock' : 'In stock';
                  const statusClass =
                    stockValue === 0
                      ? 'bg-[#F4E4E1] text-[#7A2E1F]'
                      : stockValue <= 10
                      ? 'bg-[#F4EDE6] text-[#A0522D]'
                      : 'bg-[#E7F1EA] text-[#2F5C46]';

                  return (
                    <tr key={product._id} className="border-b border-black/5">
                      <td className="py-3 px-4">
                        <p className="font-medium">{product.name}</p>
                        <p className="text-xs uppercase tracking-[0.2em] text-[#1A1A1A]/50 mt-1">
                          {product.brand || 'Elite Fashion'}
                        </p>
                      </td>
                      <td className="py-3 px-4">{categoryName || 'Unassigned'}</td>
                      <td className="py-3 px-4 text-[#A0522D] font-medium">
                        {formatCurrency(product.discountPrice || product.price)}
                      </td>
                      <td className="py-3 px-4">{stockValue}</td>
                      <td className="py-3 px-4">
                        <span className={`px-3 py-1 text-xs uppercase tracking-[0.2em] rounded-sm ${statusClass}`}>
                          {statusLabel}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#A0522D] hover:text-[#7A3E22] transition-colors"
                          >
                            <Pencil className="h-4 w-4" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(product)}
                            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#7A2E1F] hover:text-[#5A1F15] transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!loading && filteredProducts.length === 0 && (
                  <tr>
                    <td className="py-8 px-4 text-center text-[#1A1A1A]/60" colSpan="6">
                      No products found. Try a different search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        {!loading && (
          <div className="mt-6 flex items-center justify-between text-xs uppercase tracking-[0.3em] text-[#1A1A1A]/50">
            <span>
              Showing {filteredProducts.length.toLocaleString('en-IN')} of {summary.total.toLocaleString('en-IN')} products
            </span>
            <span>Out of stock: {outOfStockCount.toLocaleString('en-IN')}</span>
          </div>
        )}
      </section>

      <AdminModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProduct ? 'Edit Product' : 'Create Product'}
        subtitle="Define pricing, category, and presentation details for the catalog."
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Product Image *</label>
              <input
                name="name"
                value={formData.name}
                onChange={handleFormChange}
                className="w-full border-b border-black/20 bg-transparent py-2 focus:border-[#A0522D] transition-colors"
                required
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Brand *</label>
              <input
                name="brand"
                value={formData.brand}
                onChange={handleFormChange}
                className="w-full border-b border-black/20 bg-transparent py-2 focus:border-[#A0522D] transition-colors"
                required
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Category *</label>
              <select
                name="category"
                value={formData.category}
                onChange={handleFormChange}
                className="w-full border-b border-black/20 bg-transparent py-2 focus:border-[#A0522D] transition-colors"
                required
              >
                <option value="">Select category</option>
                {categories.map((category) => (
                  <option key={category._id} value={category._id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Stock *</label>
              <input
                name="stock"
                type="number"
                value={formData.stock}
                onChange={handleFormChange}
                className="w-full border-b border-black/20 bg-transparent py-2 focus:border-[#A0522D] transition-colors"
                required
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Price *</label>
              <input
                name="price"
                type="number"
                step="0.01"
                value={formData.price}
                onChange={handleFormChange}
                className="w-full border-b border-black/20 bg-transparent py-2 focus:border-[#A0522D] transition-colors"
                required
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Discount Price</label>
              <input
                name="discountPrice"
                type="number"
                step="0.01"
                value={formData.discountPrice}
                onChange={handleFormChange}
                className="w-full border-b border-black/20 bg-transparent py-2 focus:border-[#A0522D] transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Images (comma separated)</label>
              <input
                name="images"
                value={formData.images}
                onChange={handleFormChange}
                className="w-full border-b border-black/20 bg-transparent py-2 focus:border-[#A0522D] transition-colors"
              />
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleImageUpload}
                />
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="px-4 py-2 text-xs uppercase tracking-[0.3em] border border-black/10 rounded-sm hover:border-[#A0522D] hover:text-[#A0522D] transition-colors"
                >
                  Upload Images
                </button>
                {uploadingImages && (
                  <span className="text-xs uppercase tracking-[0.2em] text-[#1A1A1A]/60">Uploading...</span>
                )}
              </div>
              {imageList.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {imageList.map((url) => (
                    <span
                      key={url}
                      className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] border border-black/10 rounded-sm px-2 py-1"
                    >
                      {url.split('/').pop()}
                      <button
                        type="button"
                        onClick={() => removeImage(url)}
                        className="text-[#7A2E1F] hover:text-[#5A1F15]"
                      >
                        Remove
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Sizes (comma separated)</label>
              <input
                name="sizes"
                value={formData.sizes}
                onChange={handleFormChange}
                className="w-full border-b border-black/20 bg-transparent py-2 focus:border-[#A0522D] transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Colors (comma separated)</label>
              <input
                name="colors"
                value={formData.colors}
                onChange={handleFormChange}
                className="w-full border-b border-black/20 bg-transparent py-2 focus:border-[#A0522D] transition-colors"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Description *</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleFormChange}
                rows="4"
                className="w-full border border-black/20 rounded-sm bg-transparent p-3 focus:border-[#A0522D] transition-colors"
                required
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <label className="flex items-center gap-3 text-xs uppercase tracking-[0.3em]">
              <input
                type="checkbox"
                name="isFeatured"
                checked={formData.isFeatured}
                onChange={handleFormChange}
                className="h-4 w-4 border-black/30"
              />
              Featured
            </label>
            <label className="flex items-center gap-3 text-xs uppercase tracking-[0.3em]">
              <input
                type="checkbox"
                name="isActive"
                checked={formData.isActive}
                onChange={handleFormChange}
                className="h-4 w-4 border-black/30"
              />
              Active
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-black/5">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-5 py-2 text-xs uppercase tracking-[0.3em] border border-black/10 rounded-sm hover:border-[#A0522D] hover:text-[#A0522D] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 text-xs uppercase tracking-[0.3em] bg-[#A0522D] text-white rounded-sm hover:bg-[#7A3E22] transition-colors"
            >
              {editingProduct ? 'Update Product' : 'Create Product'}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
};

export default Products;
