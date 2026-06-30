import React, { useEffect, useMemo, useState } from 'react';
import { Layers, Plus, Search, Pencil, Trash2 } from 'lucide-react';
import axios from 'axios';
import { API_BASE_URL } from '../../config';
import { toast } from 'sonner';
import AdminModal from '../../components/AdminModal';

const Categories = () => {
  const emptyForm = {
    name: '',
    description: '',
    image: '',
    parentCategory: '',
    isActive: true
  };

  const [categories, setCategories] = useState([]);
  const [productCounts, setProductCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  useEffect(() => {
    fetchCategoriesAndCounts();
  }, []);

  const fetchCategoriesAndCounts = async () => {
    setLoading(true);
    try {
      const { data: categoryData } = await axios.get(`${API_BASE_URL}/api/admin/categories`);

      const limit = 50;
      let page = 1;
      let totalPages = 1;
      let allProducts = [];

      while (page <= totalPages) {
        const { data } = await axios.get(`${API_BASE_URL}/api/products?page=${page}&limit=${limit}`);
        allProducts = allProducts.concat(data.products || []);
        totalPages = data.totalPages || 1;
        page += 1;
      }

      const counts = allProducts.reduce((acc, product) => {
        const categoryId = product.category?._id || product.category;
        if (categoryId) {
          acc[categoryId] = (acc[categoryId] || 0) + 1;
        }
        return acc;
      }, {});

      setCategories(Array.isArray(categoryData) ? categoryData : []);
      setProductCounts(counts);
    } catch (error) {
      console.error('Error fetching categories:', error);
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  const filteredCategories = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return categories;
    return categories.filter((category) => category.name?.toLowerCase().includes(term));
  }, [categories, searchTerm]);

  const activeCount = categories.filter((category) => category.isActive !== false).length;

  const openCreateModal = () => {
    setEditingCategory(null);
    setFormData(emptyForm);
    setModalOpen(true);
  };

  const openEditModal = (category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name || '',
      description: category.description || '',
      image: category.image || '',
      parentCategory: category.parentCategory?._id || category.parentCategory || '',
      isActive: category.isActive !== false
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

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!formData.name) {
      toast.error('Category name is required.');
      return;
    }

    const payload = {
      name: formData.name.trim(),
      description: formData.description?.trim() || '',
      image: formData.image?.trim() || '',
      isActive: formData.isActive
    };
    if (formData.parentCategory) {
      payload.parentCategory = formData.parentCategory;
    }

    try {
      if (editingCategory) {
        await axios.put(`${API_BASE_URL}/api/categories/${editingCategory._id}`, payload);
        toast.success('Category updated');
      } else {
        await axios.post(`${API_BASE_URL}/api/categories`, payload);
        toast.success('Category created');
      }
      setModalOpen(false);
      setEditingCategory(null);
      fetchCategoriesAndCounts();
    } catch (error) {
      console.error('Error saving category:', error);
      toast.error(error.response?.data?.message || 'Failed to save category');
    }
  };

  const handleDelete = async (category) => {
    const confirmed = window.confirm(`Delete ${category.name}? This cannot be undone.`);
    if (!confirmed) return;

    try {
      await axios.delete(`${API_BASE_URL}/api/categories/${category._id}`);
      toast.success('Category deleted');
      fetchCategoriesAndCounts();
    } catch (error) {
      console.error('Error deleting category:', error);
      toast.error(error.response?.data?.message || 'Failed to delete category');
    }
  };

  return (
    <div className="space-y-8" data-testid="admin-categories">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Catalog Structure</p>
          <h1 className="text-3xl md:text-4xl mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
            Categories
          </h1>
          <p className="text-sm text-[#1A1A1A]/60 mt-2">
            Organize the store with clear editorial groupings and navigation paths.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="flex items-center gap-2 bg-[#A0522D] text-white px-4 py-2 text-xs uppercase tracking-[0.3em] rounded-sm transition-all duration-300 hover:bg-[#7A3E22]"
        >
          <Plus className="h-4 w-4" />
          New Category
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: 'Active Categories', value: activeCount.toLocaleString('en-IN'), detail: 'Visible in storefront' },
          { label: 'Total Categories', value: categories.length.toLocaleString('en-IN'), detail: 'Including seasonal' },
          {
            label: 'Products Tagged',
            value: Object.values(productCounts).reduce((sum, count) => sum + count, 0).toLocaleString('en-IN'),
            detail: 'Across categories'
          }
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
            <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Category Overview</p>
            <h2 className="text-2xl font-semibold mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
              Curated Sections
            </h2>
          </div>
          <div className="flex items-center gap-2 border-b border-black/10 py-2">
            <Search className="h-4 w-4 text-[#1A1A1A]/50" />
            <input
              type="search"
              placeholder="Search categories"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="bg-transparent text-sm uppercase tracking-[0.2em] placeholder:text-[#1A1A1A]/40 focus:outline-none"
            />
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
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Products</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCategories.map((category) => (
                  <tr key={category._id} className="border-b border-black/5">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <Layers className="h-4 w-4 text-[#A0522D]" />
                        <div>
                          <p className="font-medium">{category.name}</p>
                          <p className="text-xs uppercase tracking-[0.2em] text-[#1A1A1A]/50 mt-1">
                            {category.slug || 'Category'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#1A1A1A]/60">
                      {category.description || 'Curated selection within the Elite Fashion catalog.'}
                    </td>
                    <td className="py-3 px-4">{(productCounts[category._id] || 0).toLocaleString('en-IN')}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-3 py-1 text-xs uppercase tracking-[0.2em] rounded-sm ${
                          category.isActive === false ? 'bg-[#F4E4E1] text-[#7A2E1F]' : 'bg-[#E7F1EA] text-[#2F5C46]'
                        }`}
                      >
                        {category.isActive === false ? 'Inactive' : 'Active'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openEditModal(category)}
                          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#A0522D] hover:text-[#7A3E22] transition-colors"
                        >
                          <Pencil className="h-4 w-4" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(category)}
                          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#7A2E1F] hover:text-[#5A1F15] transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && filteredCategories.length === 0 && (
                  <tr>
                    <td className="py-8 px-4 text-center text-[#1A1A1A]/60" colSpan="5">
                      No categories yet. Create a new one to start organizing the catalog.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <AdminModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCategory ? 'Edit Category' : 'Create Category'}
        subtitle="Define high-level catalog groupings and hierarchy."
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Category Name *</label>
              <input
                name="name"
                value={formData.name}
                onChange={handleFormChange}
                className="w-full border-b border-black/20 bg-transparent py-2 focus:border-[#A0522D] transition-colors"
                required
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Parent Category</label>
              <select
                name="parentCategory"
                value={formData.parentCategory}
                onChange={handleFormChange}
                className="w-full border-b border-black/20 bg-transparent py-2 focus:border-[#A0522D] transition-colors"
              >
                <option value="">No parent</option>
                {categories
                  .filter((category) => category._id !== editingCategory?._id)
                  .map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.name}
                    </option>
                  ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleFormChange}
                rows="3"
                className="w-full border border-black/20 rounded-sm bg-transparent p-3 focus:border-[#A0522D] transition-colors"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Image URL</label>
              <input
                name="image"
                value={formData.image}
                onChange={handleFormChange}
                className="w-full border-b border-black/20 bg-transparent py-2 focus:border-[#A0522D] transition-colors"
              />
            </div>
          </div>

          <label className="flex items-center gap-3 text-xs uppercase tracking-[0.3em]">
            <input
              type="checkbox"
              name="isActive"
              checked={formData.isActive}
              onChange={handleFormChange}
              className="h-4 w-4 border-black/30"
            />
            Active Category
          </label>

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
              {editingCategory ? 'Update Category' : 'Create Category'}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
};

export default Categories;
