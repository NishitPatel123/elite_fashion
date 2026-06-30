import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import axios from 'axios';
import { API_BASE_URL } from '../../config';
import { toast } from 'sonner';

const normalizeUsersPayload = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.users)) return payload.users;
  return [];
};

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activatingAll, setActivatingAll] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/users`);
      setUsers(normalizeUsersPayload(data));
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Failed to load user records');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusToggle = async (userId, nextState) => {
    try {
      const { data } = await axios.put(`${API_BASE_URL}/api/admin/users/${userId}`, {
        isActive: nextState
      });
      setUsers((prev) => prev.map((user) => (user._id === userId ? { ...user, ...data } : user)));
      toast.success(`${nextState ? 'Activated' : 'Deactivated'} successfully`);
    } catch (error) {
      console.error('Error updating user status:', error);
      toast.error(error.response?.data?.message || 'Failed to update status');
    }
  };

  const handleActivateAllUsers = async () => {
    setActivatingAll(true);

    try {
      const { data } = await axios.put(`${API_BASE_URL}/api/admin/users/activate-all`);
      setUsers(normalizeUsersPayload(data));
      toast.success(data?.message || 'All users activated successfully');
    } catch (error) {
      console.error('Error activating all users:', error);
      toast.error(error.response?.data?.message || 'Failed to activate all users');
    } finally {
      setActivatingAll(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    return users.filter((user) => {
      const name = user.name?.toLowerCase() || '';
      const email = user.email?.toLowerCase() || '';
      const role = user.role || 'user';
      const isActive = user.isActive !== false;

      const matchesSearch = !term || name.includes(term) || email.includes(term);
      const matchesRole = roleFilter === 'all' || role === roleFilter;
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && isActive) ||
        (statusFilter === 'inactive' && !isActive);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchTerm, roleFilter, statusFilter]);

  const activeUsers = users.filter((user) => user.isActive !== false).length;
  const inactiveUsers = users.filter((user) => user.isActive === false).length;
  const adminUsers = users.filter((user) => user.role === 'admin').length;

  const formatDate = (value) => {
    if (!value) return 'N/A';
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? 'N/A' : parsed.toLocaleDateString();
  };

  return (
    <div className="space-y-8" data-testid="admin-users">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Accounts</p>
          <h1 className="text-3xl md:text-4xl mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
            Users and Admins
          </h1>
          <p className="text-sm text-[#1A1A1A]/60 mt-2">
            Review active accounts, older admin records, and restore access in one place.
          </p>
        </div>
        <button
          type="button"
          onClick={handleActivateAllUsers}
          disabled={activatingAll}
          className="bg-[#A0522D] text-white px-5 py-3 text-xs uppercase tracking-[0.3em] rounded-sm transition-all duration-300 hover:bg-[#7A3E22] disabled:opacity-50"
        >
          {activatingAll ? 'Activating...' : 'Activate All Users'}
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: 'Active Accounts', value: activeUsers.toLocaleString('en-IN'), detail: 'Users currently enabled' },
          { label: 'Admin Records', value: adminUsers.toLocaleString('en-IN'), detail: 'Admin-side accounts shown' },
          { label: 'Inactive Accounts', value: inactiveUsers.toLocaleString('en-IN'), detail: 'Ready for reactivation' }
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
        <div className="flex flex-col gap-4 mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Directory</p>
              <h2 className="text-2xl font-semibold mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
                All Account Records
              </h2>
            </div>
            <div className="flex items-center gap-2 border-b border-black/10 py-2">
              <Search className="h-4 w-4 text-[#1A1A1A]/50" />
              <input
                type="search"
                placeholder="Search by name or email"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="bg-transparent text-sm uppercase tracking-[0.2em] placeholder:text-[#1A1A1A]/40 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-3">
            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
              className="border border-black/10 rounded-sm px-3 py-3 text-xs uppercase tracking-[0.2em] bg-white"
            >
              <option value="all">All Roles</option>
              <option value="admin">Admins</option>
              <option value="user">Users</option>
            </select>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="border border-black/10 rounded-sm px-3 py-3 text-xs uppercase tracking-[0.2em] bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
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
                  <th className="py-3 px-4">Account</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Joined</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user._id} className="border-b border-black/5">
                    <td className="py-3 px-4">
                      <p className="font-medium">{user.name || 'Unnamed account'}</p>
                      <p className="text-xs uppercase tracking-[0.2em] text-[#1A1A1A]/50 mt-1">{user._id}</p>
                    </td>
                    <td className="py-3 px-4">{user.email || 'N/A'}</td>
                    <td className="py-3 px-4">
                      <span className="text-xs uppercase tracking-[0.2em] text-[#A0522D]">
                        {user.role || 'user'}
                      </span>
                    </td>
                    <td className="py-3 px-4">{formatDate(user.createdAt)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-3 py-1 text-xs uppercase tracking-[0.2em] rounded-sm ${
                          user.isActive === false ? 'bg-[#F4E4E1] text-[#7A2E1F]' : 'bg-[#E7F1EA] text-[#2F5C46]'
                        }`}
                      >
                        {user.isActive === false ? 'Inactive' : 'Active'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleStatusToggle(user._id, user.isActive === false)}
                        className="text-xs uppercase tracking-[0.25em] text-[#A0522D] hover:text-[#7A3E22] transition-colors"
                      >
                        {user.isActive === false ? 'Activate' : 'Deactivate'}
                      </button>
                    </td>
                  </tr>
                ))}
                {!loading && filteredUsers.length === 0 && (
                  <tr>
                    <td className="py-8 px-4 text-center text-[#1A1A1A]/60" colSpan="6">
                      No matching user or admin records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default Users;
