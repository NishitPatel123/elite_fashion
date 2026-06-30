import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';

const Profile = () => {
  const [profile, setProfile] = useState({ name: '', phone: '' });
  const [addresses, setAddresses] = useState([]);
  const [newAddress, setNewAddress] = useState({
    fullName: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    pincode: '',
    isDefault: false
  });
  const [showAddressForm, setShowAddressForm] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      setProfile({ name: user.name, phone: user.phone || '' });
      fetchAddresses();
    }
  }, [user]);

  const fetchAddresses = async () => {
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/users/addresses`);
      setAddresses(data);
    } catch (error) {
      console.error('Error fetching addresses:', error);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`${API_BASE_URL}/api/users/profile`, profile);
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error('Failed to update profile');
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    
    // Validate all required fields
    if (!newAddress.fullName || !newAddress.phone || !newAddress.addressLine1 || 
        !newAddress.city || !newAddress.state || !newAddress.pincode) {
      toast.error('Please fill in all required fields');
      return;
    }
    
    // Validate phone number (must be 10 digits)
    const phoneDigits = newAddress.phone.replace(/\D/g, '');
    if (phoneDigits.length !== 10) {
      toast.error('Please enter a valid 10-digit phone number');
      return;
    }
    
    // Validate pincode (must be 6 digits)
    const pincodeDigits = newAddress.pincode.replace(/\D/g, '');
    if (pincodeDigits.length !== 6) {
      toast.error('Please enter a valid 6-digit pincode');
      return;
    }
    
    try {
      await axios.post(`${API_BASE_URL}/api/users/addresses`, newAddress);
      toast.success('Address added successfully');
      await fetchAddresses(); // Refetch addresses
      setNewAddress({
        fullName: '',
        phone: '',
        addressLine1: '',
        addressLine2: '',
        city: '',
        state: '',
        pincode: '',
        isDefault: false
      });
      setShowAddressForm(false);
    } catch (error) {
      console.error('Address save error:', error);
      toast.error(error.response?.data?.message || 'Failed to add address. Please try again.');
    }
  };

  const handleDeleteAddress = async (addressId) => {
    try {
      await axios.delete(`${API_BASE_URL}/api/users/addresses/${addressId}`);
      toast.success('Address deleted successfully');
      fetchAddresses();
    } catch (error) {
      toast.error('Failed to delete address');
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F5F1]" data-testid="profile-page">
      <div className="luxury-container py-12">
        <h1 className="text-4xl md:text-5xl mb-8" style={{ fontFamily: "'Playfair Display', serif" }} data-testid="profile-heading">
          My Profile
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white p-6">
            <h3 className="text-xl font-bold mb-6 uppercase tracking-wider">Personal Information</h3>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Name</label>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 focus:border-[#6366F1] transition-colors"
                  data-testid="profile-name-input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Email</label>
                <input
                  type="email"
                  value={user?.email}
                  disabled
                  className="w-full px-4 py-3 border border-gray-300 bg-gray-100"
                  data-testid="profile-email-input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Phone</label>
                <input
                  type="tel"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 focus:border-[#6366F1] transition-colors"
                  data-testid="profile-phone-input"
                />
              </div>
              <button type="submit" className="btn-primary" data-testid="update-profile-button">
                Update Profile
              </button>
            </form>
          </div>

          <div className="bg-white p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold uppercase tracking-wider">Saved Addresses</h3>
              <button
                onClick={() => setShowAddressForm(!showAddressForm)}
                className="btn-secondary text-xs"
                data-testid="add-address-toggle-button"
              >
                {showAddressForm ? 'Cancel' : 'Add New'}
              </button>
            </div>

            {showAddressForm && (
              <form onSubmit={handleAddAddress} className="space-y-3 mb-6 p-4 border border-gray-200">
                <input
                  type="text"
                  placeholder="Full Name"
                  value={newAddress.fullName}
                  onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                  required
                  className="w-full px-4 py-2 border border-gray-300 focus:border-[#6366F1]"
                  data-testid="address-fullname-input"
                />
                <input
                  type="tel"
                  placeholder="Phone"
                  value={newAddress.phone}
                  onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                  required
                  className="w-full px-4 py-2 border border-gray-300 focus:border-[#6366F1]"
                  data-testid="address-phone-input"
                />
                <input
                  type="text"
                  placeholder="Address Line 1"
                  value={newAddress.addressLine1}
                  onChange={(e) => setNewAddress({ ...newAddress, addressLine1: e.target.value })}
                  required
                  className="w-full px-4 py-2 border border-gray-300 focus:border-[#6366F1]"
                  data-testid="address-line1-input"
                />
                <input
                  type="text"
                  placeholder="Address Line 2"
                  value={newAddress.addressLine2}
                  onChange={(e) => setNewAddress({ ...newAddress, addressLine2: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 focus:border-[#6366F1]"
                  data-testid="address-line2-input"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="City"
                    value={newAddress.city}
                    onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                    required
                    className="px-4 py-2 border border-gray-300 focus:border-[#6366F1]"
                    data-testid="address-city-input"
                  />
                  <input
                    type="text"
                    placeholder="State"
                    value={newAddress.state}
                    onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                    required
                    className="px-4 py-2 border border-gray-300 focus:border-[#6366F1]"
                    data-testid="address-state-input"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Pincode"
                  value={newAddress.pincode}
                  onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value })}
                  required
                  className="w-full px-4 py-2 border border-gray-300 focus:border-[#6366F1]"
                  data-testid="address-pincode-input"
                />
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={newAddress.isDefault}
                    onChange={(e) => setNewAddress({ ...newAddress, isDefault: e.target.checked })}
                    data-testid="address-default-checkbox"
                  />
                  <span className="text-sm">Set as default address</span>
                </label>
                <button type="submit" className="w-full btn-primary" data-testid="save-address-button">
                  Save Address
                </button>
              </form>
            )}

            <div className="space-y-3">
              {addresses.map((addr) => (
                <div key={addr._id} className="p-4 border border-gray-200" data-testid="saved-address">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium">{addr.fullName}</p>
                      <p className="text-sm text-gray-600">{addr.phone}</p>
                      <p className="text-sm text-gray-600">
                        {addr.addressLine1}, {addr.addressLine2 && `${addr.addressLine2}, `}
                        {addr.city}, {addr.state} - {addr.pincode}
                      </p>
                      {addr.isDefault && (
                        <span className="text-xs text-[#6366F1] font-medium">Default</span>
                      )}
                    </div>
                    <button
                      onClick={() => handleDeleteAddress(addr._id)}
                      className="text-red-500 text-sm hover:underline"
                      data-testid="delete-address-button"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
