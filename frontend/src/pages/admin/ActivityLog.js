import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import axios from 'axios';
import { API_BASE_URL } from '../../config';
import { toast } from 'sonner';

const ActivityLog = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/audit-logs`);
      setLogs(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching audit logs:', error);
      toast.error('Failed to load activity logs');
    } finally {
      setLoading(false);
    }
  };

  const formatAction = (action) =>
    (action || '')
      .split('.')
      .map((chunk) => chunk.charAt(0).toUpperCase() + chunk.slice(1))
      .join(' ');

  const formatActor = (log) => log.actor?.name || log.actor?.email || log.actorEmail || log.actorId || 'Admin';

  const formatTarget = (log) => {
    const label = log.targetLabel || log.targetId || 'N/A';
    const meta = log.targetMeta ? ` | ${log.targetMeta}` : '';
    return `${log.targetType || 'record'} | ${label}${meta}`;
  };

  const formatDetails = (details) => {
    if (!details) return 'N/A';
    if (details.from !== undefined || details.to !== undefined) {
      return `From ${details.from ?? 'N/A'} to ${details.to ?? 'N/A'}`;
    }

    return Object.entries(details)
      .map(([key, value]) => `${key}: ${value}`)
      .join(', ');
  };

  const filteredLogs = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return logs;

    return logs.filter((log) => {
      const actor = formatActor(log).toLowerCase();
      const action = (log.action || '').toLowerCase();
      const target = formatTarget(log).toLowerCase();
      const details = formatDetails(log.details).toLowerCase();
      return actor.includes(term) || action.includes(term) || target.includes(term) || details.includes(term);
    });
  }, [logs, searchTerm]);

  const userActions = logs.filter((log) => log.targetType === 'user').length;
  const orderActions = logs.filter((log) => log.targetType === 'order').length;
  const latestRecord = logs[0]?.createdAt ? new Date(logs[0].createdAt).toLocaleString() : 'No records yet';

  return (
    <div className="space-y-8" data-testid="admin-activity-log">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Governance</p>
          <h1 className="text-3xl md:text-4xl mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
            Admin Record History
          </h1>
          <p className="text-sm text-[#1A1A1A]/60 mt-2">
            Review older admin-side actions, order changes, and account updates from one timeline.
          </p>
        </div>
        <div className="flex items-center gap-2 border-b border-black/10 py-2">
          <Search className="h-4 w-4 text-[#1A1A1A]/50" />
          <input
            type="search"
            placeholder="Search activity"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="bg-transparent text-sm uppercase tracking-[0.2em] placeholder:text-[#1A1A1A]/40 focus:outline-none"
          />
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: 'Total Records', value: logs.length.toLocaleString('en-IN'), detail: 'Visible admin-side history' },
          { label: 'User Actions', value: userActions.toLocaleString('en-IN'), detail: 'Account access changes' },
          { label: 'Latest Record', value: latestRecord, detail: 'Most recent admin activity' }
        ].map((item) => (
          <div
            key={item.label}
            className="bg-white border border-black/5 rounded-sm p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]"
          >
            <p className="text-xs uppercase tracking-[0.3em] text-[#1A1A1A]/50">{item.label}</p>
            <p className="text-lg md:text-xl font-semibold mt-4 break-words">{item.value}</p>
            <p className="text-sm text-[#1A1A1A]/60 mt-2">{item.detail}</p>
          </div>
        ))}
      </div>

      <section className="bg-white border border-black/5 rounded-sm p-6 md:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Timeline</p>
            <h2 className="text-2xl font-semibold mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
              Historical Admin Records
            </h2>
          </div>
          <p className="text-xs uppercase tracking-[0.25em] text-[#1A1A1A]/50">
            Order actions: {orderActions.toLocaleString('en-IN')}
          </p>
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
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Record</th>
                  <th className="py-3 px-4">Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => (
                  <tr key={log._id || `${log.action}-${log.createdAt}`} className="border-b border-black/5">
                    <td className="py-3 px-4">
                      {log.createdAt ? new Date(log.createdAt).toLocaleString() : 'N/A'}
                    </td>
                    <td className="py-3 px-4">{formatActor(log)}</td>
                    <td className="py-3 px-4">
                      <span className="text-xs uppercase tracking-[0.2em] text-[#A0522D]">
                        {formatAction(log.action)}
                      </span>
                    </td>
                    <td className="py-3 px-4">{formatTarget(log)}</td>
                    <td className="py-3 px-4 text-[#1A1A1A]/60">{formatDetails(log.details)}</td>
                  </tr>
                ))}
                {!loading && filteredLogs.length === 0 && (
                  <tr>
                    <td className="py-8 px-4 text-center text-[#1A1A1A]/60" colSpan="5">
                      No activity records matched your search.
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

export default ActivityLog;
