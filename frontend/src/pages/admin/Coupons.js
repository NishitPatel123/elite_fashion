import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Percent, Plus, Search, Pencil, Trash2, Upload, Download } from 'lucide-react';
import axios from 'axios';
import { API_BASE_URL } from '../../config';
import { toast } from 'sonner';
import AdminModal from '../../components/AdminModal';

const Coupons = () => {
  const emptyForm = {
    code: '',
    description: '',
    discountType: 'percentage',
    discountValue: '',
    minPurchase: '',
    maxDiscount: '',
    usageLimit: '',
    validFrom: '',
    validUntil: '',
    isActive: true
  };

  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const csvInputRef = useRef(null);

  useEffect(() => {
    fetchCoupons();
  }, []);

  const fetchCoupons = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/coupons`);
      setCoupons(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching coupons:', error);
      toast.error('Failed to load coupons');
    } finally {
      setLoading(false);
    }
  };

  const filteredCoupons = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return coupons;
    return coupons.filter((coupon) => coupon.code?.toLowerCase().includes(term));
  }, [coupons, searchTerm]);

  const now = new Date();
  const activeCoupons = coupons.filter(
    (coupon) => coupon.isActive !== false && (!coupon.validUntil || new Date(coupon.validUntil) >= now)
  ).length;
  const expiredCoupons = coupons.filter(
    (coupon) => coupon.validUntil && new Date(coupon.validUntil) < now
  ).length;
  const totalRedemptions = coupons.reduce((sum, coupon) => sum + (coupon.usedCount || 0), 0);

  const formatDiscount = (coupon) => {
    if (coupon.discountType === 'percentage') {
      return `${coupon.discountValue || 0}%`;
    }
    return `Rs. ${Number(coupon.discountValue || 0).toLocaleString('en-IN')}`;
  };

  const getStatusLabel = (coupon) => {
    if (coupon.validUntil && new Date(coupon.validUntil) < now) return 'Expired';
    if (coupon.isActive === false) return 'Paused';
    return 'Active';
  };

  const getStatusClass = (status) => {
    if (status === 'Active') return 'bg-[#E7F1EA] text-[#2F5C46]';
    if (status === 'Expired') return 'bg-[#F4E4E1] text-[#7A2E1F]';
    return 'bg-[#F4EDE6] text-[#A0522D]';
  };

  const openCreateModal = () => {
    setEditingCoupon(null);
    setFormData(emptyForm);
    setModalOpen(true);
  };

  const openEditModal = (coupon) => {
    setEditingCoupon(coupon);
    setFormData({
      code: coupon.code || '',
      description: coupon.description || '',
      discountType: coupon.discountType || 'percentage',
      discountValue: coupon.discountValue ?? '',
      minPurchase: coupon.minPurchase ?? '',
      maxDiscount: coupon.maxDiscount ?? '',
      usageLimit: coupon.usageLimit ?? '',
      validFrom: coupon.validFrom ? coupon.validFrom.slice(0, 10) : '',
      validUntil: coupon.validUntil ? coupon.validUntil.slice(0, 10) : '',
      isActive: coupon.isActive !== false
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
    if (!formData.code || !formData.discountValue || !formData.validFrom || !formData.validUntil) {
      toast.error('Please complete all required fields.');
      return;
    }

    const payload = {
      code: formData.code.trim().toUpperCase(),
      description: formData.description?.trim() || '',
      discountType: formData.discountType,
      discountValue: Number(formData.discountValue),
      minPurchase: formData.minPurchase ? Number(formData.minPurchase) : 0,
      maxDiscount: formData.maxDiscount ? Number(formData.maxDiscount) : undefined,
      usageLimit: formData.usageLimit ? Number(formData.usageLimit) : undefined,
      validFrom: formData.validFrom,
      validUntil: formData.validUntil,
      isActive: formData.isActive
    };

    try {
      if (editingCoupon) {
        await axios.put(`${API_BASE_URL}/api/admin/coupons/${editingCoupon._id}`, payload);
        toast.success('Coupon updated');
      } else {
        await axios.post(`${API_BASE_URL}/api/admin/coupons`, payload);
        toast.success('Coupon created');
      }
      setModalOpen(false);
      setEditingCoupon(null);
      fetchCoupons();
    } catch (error) {
      console.error('Error saving coupon:', error);
      toast.error(error.response?.data?.message || 'Failed to save coupon');
    }
  };

  const handleDelete = async (coupon) => {
    const confirmed = window.confirm(`Delete ${coupon.code}? This cannot be undone.`);
    if (!confirmed) return;

    try {
      await axios.delete(`${API_BASE_URL}/api/admin/coupons/${coupon._id}`);
      toast.success('Coupon deleted');
      fetchCoupons();
    } catch (error) {
      console.error('Error deleting coupon:', error);
      toast.error(error.response?.data?.message || 'Failed to delete coupon');
    }
  };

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

  const handleCsvImport = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const payload = new FormData();
    payload.append('file', file);

    try {
      const { data } = await axios.post(`${API_BASE_URL}/api/admin/coupons/import`, payload);
      toast.success(
        `Import complete: ${data.created || 0} created, ${data.updated || 0} updated, ${data.skipped || 0} skipped`
      );
      fetchCoupons();
    } catch (error) {
      console.error('Error importing coupons:', error);
      toast.error(error.response?.data?.message || 'Failed to import CSV');
    } finally {
      event.target.value = '';
    }
  };

  const handleCsvExport = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/admin/coupons/export`, {
        responseType: 'blob'
      });
      const filename =
        extractFilename(response.headers['content-disposition']) || `coupons-${Date.now()}.csv`;
      downloadBlob(response.data, filename);
    } catch (error) {
      console.error('Error exporting coupons:', error);
      toast.error('Failed to export CSV');
    }
  };

  return (
    <div className="space-y-8" data-testid="admin-coupons">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Promotions</p>
          <h1 className="text-3xl md:text-4xl mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
            Coupons
          </h1>
          <p className="text-sm text-[#1A1A1A]/60 mt-2">
            Launch curated offers without diluting the brand experience.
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
          Create Coupon
        </button>
      </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: 'Active Campaigns', value: activeCoupons.toLocaleString('en-IN'), detail: 'Running this week' },
          { label: 'Redemptions', value: totalRedemptions.toLocaleString('en-IN'), detail: 'Across all offers' },
          { label: 'Expired', value: expiredCoupons.toLocaleString('en-IN'), detail: 'Needs review' }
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
            <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Offer Vault</p>
            <h2 className="text-2xl font-semibold mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
              Active Codes
            </h2>
          </div>
          <div className="flex items-center gap-2 border-b border-black/10 py-2">
            <Search className="h-4 w-4 text-[#1A1A1A]/50" />
            <input
              type="search"
              placeholder="Search codes"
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
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Discount</th>
                  <th className="py-3 px-4">Usage</th>
                  <th className="py-3 px-4">Validity</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCoupons.map((coupon) => {
                  const statusLabel = getStatusLabel(coupon);
                  return (
                    <tr key={coupon._id} className="border-b border-black/5">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <Percent className="h-4 w-4 text-[#A0522D]" />
                          <span className="font-medium">{coupon.code}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">{formatDiscount(coupon)}</td>
                      <td className="py-3 px-4">
                        {coupon.usedCount || 0}
                        {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ''}
                      </td>
                      <td className="py-3 px-4">
                        {coupon.validUntil ? new Date(coupon.validUntil).toLocaleDateString() : 'Open ended'}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-3 py-1 text-xs uppercase tracking-[0.2em] rounded-sm ${getStatusClass(statusLabel)}`}>
                          {statusLabel}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openEditModal(coupon)}
                            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#A0522D] hover:text-[#7A3E22] transition-colors"
                          >
                            <Pencil className="h-4 w-4" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(coupon)}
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
                {!loading && filteredCoupons.length === 0 && (
                  <tr>
                    <td className="py-8 px-4 text-center text-[#1A1A1A]/60" colSpan="6">
                      No coupons created yet. Launch your first offer.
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
        title={editingCoupon ? 'Edit Coupon' : 'Create Coupon'}
        subtitle="Craft limited-time offers and premium customer incentives."
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Code *</label>
              <input
                name="code"
                value={formData.code}
                onChange={handleFormChange}
                className="w-full border-b border-black/20 bg-transparent py-2 focus:border-[#A0522D] transition-colors"
                required
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Discount Type *</label>
              <select
                name="discountType"
                value={formData.discountType}
                onChange={handleFormChange}
                className="w-full border-b border-black/20 bg-transparent py-2 focus:border-[#A0522D] transition-colors"
              >
                <option value="percentage">Percentage</option>
                <option value="fixed">Fixed Amount</option>
              </select>
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Discount Value *</label>
              <input
                name="discountValue"
                type="number"
                value={formData.discountValue}
                onChange={handleFormChange}
                className="w-full border-b border-black/20 bg-transparent py-2 focus:border-[#A0522D] transition-colors"
                required
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Usage Limit</label>
              <input
                name="usageLimit"
                type="number"
                value={formData.usageLimit}
                onChange={handleFormChange}
                className="w-full border-b border-black/20 bg-transparent py-2 focus:border-[#A0522D] transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Minimum Purchase</label>
              <input
                name="minPurchase"
                type="number"
                value={formData.minPurchase}
                onChange={handleFormChange}
                className="w-full border-b border-black/20 bg-transparent py-2 focus:border-[#A0522D] transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Maximum Discount</label>
              <input
                name="maxDiscount"
                type="number"
                value={formData.maxDiscount}
                onChange={handleFormChange}
                className="w-full border-b border-black/20 bg-transparent py-2 focus:border-[#A0522D] transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Valid From *</label>
              <input
                name="validFrom"
                type="date"
                value={formData.validFrom}
                onChange={handleFormChange}
                className="w-full border-b border-black/20 bg-transparent py-2 focus:border-[#A0522D] transition-colors"
                required
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.3em] mb-2">Valid Until *</label>
              <input
                name="validUntil"
                type="date"
                value={formData.validUntil}
                onChange={handleFormChange}
                className="w-full border-b border-black/20 bg-transparent py-2 focus:border-[#A0522D] transition-colors"
                required
              />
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
          </div>

          <label className="flex items-center gap-3 text-xs uppercase tracking-[0.3em]">
            <input
              type="checkbox"
              name="isActive"
              checked={formData.isActive}
              onChange={handleFormChange}
              className="h-4 w-4 border-black/30"
            />
            Active Campaign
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
              {editingCoupon ? 'Update Coupon' : 'Create Coupon'}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
};

export default Coupons;
