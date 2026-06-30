import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3, Download, LineChart as LineIcon, TrendingUp } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar
} from 'recharts';
import axios from 'axios';
import { API_BASE_URL } from '../../config';
import { toast } from 'sonner';

const REPORT_PERIODS = [
  {
    value: 'weekly',
    label: 'Weekly',
    rangeLabel: 'Last 7 Days',
    revenueLabel: 'Weekly Revenue',
    averageOrderValueLabel: 'Weekly Avg. Order Value',
    ordersLabel: 'Weekly Orders',
    revenueTitle: 'Weekly Performance',
    orderTitle: 'Daily Orders',
    updatedLabel: 'Updated this week',
    topSellerLabel: 'This Week'
  },
  {
    value: 'monthly',
    label: 'Monthly',
    rangeLabel: 'Last 30 Days',
    revenueLabel: 'Monthly Revenue',
    averageOrderValueLabel: 'Monthly Avg. Order Value',
    ordersLabel: 'Monthly Orders',
    revenueTitle: 'Monthly Performance',
    orderTitle: 'Daily Orders',
    updatedLabel: 'Updated this month',
    topSellerLabel: 'This Month'
  },
  {
    value: 'yearly',
    label: 'Yearly',
    rangeLabel: 'Last 12 Months',
    revenueLabel: 'Yearly Revenue',
    averageOrderValueLabel: 'Yearly Avg. Order Value',
    ordersLabel: 'Yearly Orders',
    revenueTitle: 'Yearly Performance',
    orderTitle: 'Monthly Orders',
    updatedLabel: 'Updated this year',
    topSellerLabel: 'This Year'
  }
];

const DEFAULT_REPORT_PERIOD = 'monthly';

const Reports = () => {
  const [report, setReport] = useState({ salesData: [], totalRevenue: 0, topSellingProducts: [] });
  const [topProducts, setTopProducts] = useState([]);
  const [period, setPeriod] = useState(DEFAULT_REPORT_PERIOD);
  const [loading, setLoading] = useState(true);

  const activePeriod = useMemo(
    () => REPORT_PERIODS.find((option) => option.value === period) || REPORT_PERIODS[1],
    [period]
  );

  useEffect(() => {
    let isCurrent = true;

    const fetchReport = async () => {
      setLoading(true);

      try {
        const { data } = await axios.get(`${API_BASE_URL}/api/admin/sales-report`, {
          params: { period }
        });

        if (!isCurrent) return;

        const salesData = Array.isArray(data.salesData) ? data.salesData : [];
        const totalRevenue = Number(data.totalRevenue || 0);
        const topSellingProducts = Array.isArray(data.topSellingProducts) ? data.topSellingProducts : [];

        setReport({
          salesData,
          totalRevenue,
          topSellingProducts
        });

        if (topSellingProducts.length === 0) {
          setTopProducts([]);
          return;
        }

        const productsWithNames = topSellingProducts.filter((item) => item?.name);
        if (productsWithNames.length === topSellingProducts.length) {
          setTopProducts(
            topSellingProducts.map((item, index) => ({
              name: item.name || `Product ${index + 1}`,
              totalQuantity: item.totalQuantity || 0,
              totalRevenue: item.totalRevenue || 0
            }))
          );
          return;
        }

        const missingNameEntries = topSellingProducts
          .map((item, index) => ({ item, index }))
          .filter(({ item }) => !item?.name && item?._id);

        const productResponses = await Promise.allSettled(
          missingNameEntries.map(({ item }) => axios.get(`${API_BASE_URL}/api/products/${item._id}`))
        );

        if (!isCurrent) return;

        const fetchedNames = new Map();
        productResponses.forEach((response, responseIndex) => {
          const entry = missingNameEntries[responseIndex];
          if (response.status === 'fulfilled' && entry) {
            fetchedNames.set(entry.index, response.value.data?.name);
          }
        });

        setTopProducts(
          topSellingProducts.map((item, index) => ({
            name: item.name || fetchedNames.get(index) || `Product ${index + 1}`,
            totalQuantity: item.totalQuantity || 0,
            totalRevenue: item.totalRevenue || 0
          }))
        );
      } catch (error) {
        if (!isCurrent) return;
        console.error('Error fetching sales report:', error);
        toast.error('Failed to load reports');
      } finally {
        if (isCurrent) {
          setLoading(false);
        }
      }
    };

    fetchReport();

    return () => {
      isCurrent = false;
    };
  }, [period]);

  const totalOrders = useMemo(
    () => report.salesData.reduce((sum, day) => sum + (day.orderCount || 0), 0),
    [report.salesData]
  );
  const averageOrderValue = totalOrders > 0 ? report.totalRevenue / totalOrders : 0;

  const chartData = useMemo(
    () =>
      report.salesData.map((day) => ({
        date: day._id,
        revenue: day.totalSales || 0,
        orders: day.orderCount || 0
      })),
    [report.salesData]
  );

  const topProductData = useMemo(
    () =>
      topProducts.map((item) => ({
        name: item.name,
        revenue: item.totalRevenue || 0,
        units: item.totalQuantity || 0
      })),
    [topProducts]
  );

  const formatCurrency = (value) =>
    `Rs. ${Number(value || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;

  const escapeCsvValue = (value) => {
    if (value === undefined || value === null) return '';
    const stringValue = String(value);
    if (/[",\n]/.test(stringValue)) {
      return `"${stringValue.replace(/"/g, '""')}"`;
    }
    return stringValue;
  };

  const downloadBlob = (blob, filename) => {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => window.URL.revokeObjectURL(url), 1000);
  };

  const formatDateLabel = (value, includeYear = false) => {
    if (!value) return '';

    if (period === 'yearly') {
      const [year, month] = String(value).split('-');
      const parsedDate = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
      if (Number.isNaN(parsedDate.getTime())) return value;
      return parsedDate.toLocaleDateString('en-IN', includeYear ? { month: 'short', year: 'numeric' } : { month: 'short' });
    }

    const [year, month, day] = String(value).split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString(
      'en-IN',
      includeYear ? { month: 'short', day: 'numeric', year: 'numeric' } : { month: 'short', day: 'numeric' }
    );
  };

  const handleReportDownload = () => {
    const lines = [
      [ 'Sales Report', activePeriod.label, activePeriod.rangeLabel ],
      [],
      [ 'Summary' ],
      [ 'Metric', 'Value' ],
      [ 'Period', activePeriod.label ],
      [ 'Range', activePeriod.rangeLabel ],
      [ `${activePeriod.revenueLabel} (INR)`, Number(report.totalRevenue || 0).toFixed(2) ],
      [ `${activePeriod.averageOrderValueLabel} (INR)`, Number(averageOrderValue || 0).toFixed(2) ],
      [ activePeriod.ordersLabel, totalOrders ],
      [],
      [ 'Sales Trend' ],
      [ period === 'yearly' ? 'Month' : 'Date', 'Revenue (INR)', 'Orders' ],
      ...chartData.map((entry) => [
        formatDateLabel(entry.date, true),
        Number(entry.revenue || 0).toFixed(2),
        entry.orders || 0
      ]),
      [],
      [ 'Best Sellers' ],
      [ 'Product', 'Revenue (INR)', 'Units Sold' ],
      ...topProductData.map((entry) => [
        entry.name,
        Number(entry.revenue || 0).toFixed(2),
        entry.units || 0
      ])
    ];

    const csv = lines.map((row) => row.map(escapeCsvValue).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const filename = `sales-report-${period}-${new Date().toISOString().slice(0, 10)}.csv`;
    downloadBlob(blob, filename);
    toast.success('Sales report downloaded');
  };

  return (
    <div className="space-y-8" data-testid="admin-reports">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Insights</p>
          <h1 className="text-3xl md:text-4xl mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
            Sales Reports
          </h1>
          <p className="text-sm text-[#1A1A1A]/60 mt-2">
            Measure revenue performance, campaign response, and collection momentum.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 lg:justify-end">
          <div className="flex flex-wrap gap-3">
            {REPORT_PERIODS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setPeriod(option.value)}
                className={`px-4 py-2 text-xs uppercase tracking-[0.3em] rounded-sm border transition-all duration-300 ${
                  period === option.value
                    ? 'border-[#A0522D] bg-[#A0522D] text-white'
                    : 'border-black/10 text-[#1A1A1A]/70 hover:border-[#A0522D] hover:text-[#A0522D]'
                }`}
                aria-pressed={period === option.value}
              >
                {option.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleReportDownload}
            className="flex items-center gap-2 border border-black/10 text-[#1A1A1A] px-4 py-2 text-xs uppercase tracking-[0.3em] rounded-sm transition-all duration-300 hover:border-[#A0522D] hover:text-[#A0522D]"
          >
            <Download className="h-4 w-4" />
            Download CSV
          </button>
        </div>
      </header>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="loading-spinner"></div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { label: activePeriod.revenueLabel, value: formatCurrency(report.totalRevenue), icon: TrendingUp },
              {
                label: activePeriod.averageOrderValueLabel,
                value: formatCurrency(averageOrderValue),
                icon: BarChart3
              },
              { label: activePeriod.ordersLabel, value: totalOrders.toLocaleString('en-IN'), icon: LineIcon }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="bg-white border border-black/5 rounded-sm p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]"
                >
                  <Icon className="h-6 w-6 text-[#A0522D]" />
                  <p className="text-xs uppercase tracking-[0.3em] text-[#1A1A1A]/50 mt-4">{item.label}</p>
                  <p className="text-3xl font-semibold mt-3">{item.value}</p>
                  <p className="text-sm text-[#1A1A1A]/60 mt-2">{activePeriod.rangeLabel}</p>
                </div>
              );
            })}
          </div>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-black/5 rounded-sm p-6 md:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Revenue Flow</p>
                  <h2 className="text-2xl font-semibold mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
                    {activePeriod.revenueTitle}
                  </h2>
                </div>
                <span className="text-xs uppercase tracking-[0.3em] text-[#1A1A1A]/50">{activePeriod.rangeLabel}</span>
              </div>
              {chartData.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                      <CartesianGrid stroke="#ECE9E4" strokeDasharray="4 4" />
                      <XAxis
                        dataKey="date"
                        tickFormatter={(value) => formatDateLabel(value)}
                        tick={{ fontSize: 10, fill: '#7A6A5A' }}
                        axisLine={{ stroke: '#E5DED6' }}
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: '#7A6A5A' }}
                        axisLine={{ stroke: '#E5DED6' }}
                        tickFormatter={(value) => `Rs.${Math.round(value / 1000)}k`}
                      />
                      <Tooltip
                        formatter={(value) => formatCurrency(value)}
                        labelFormatter={(value) => formatDateLabel(value, true)}
                        contentStyle={{
                          borderRadius: '4px',
                          borderColor: '#E5DED6',
                          fontSize: '12px'
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke="#A0522D"
                        strokeWidth={2}
                        dot={{ r: 3, fill: '#A0522D' }}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-[#1A1A1A]/60">No sales data available yet.</p>
              )}
            </div>

            <div className="bg-white border border-black/5 rounded-sm p-6 md:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Order Volume</p>
                  <h2 className="text-2xl font-semibold mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
                    {activePeriod.orderTitle}
                  </h2>
                </div>
                <span className="text-xs uppercase tracking-[0.3em] text-[#1A1A1A]/50">{activePeriod.rangeLabel}</span>
              </div>
              {chartData.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                      <CartesianGrid stroke="#ECE9E4" strokeDasharray="4 4" />
                      <XAxis
                        dataKey="date"
                        tickFormatter={(value) => formatDateLabel(value)}
                        tick={{ fontSize: 10, fill: '#7A6A5A' }}
                        axisLine={{ stroke: '#E5DED6' }}
                      />
                      <YAxis tick={{ fontSize: 10, fill: '#7A6A5A' }} axisLine={{ stroke: '#E5DED6' }} />
                      <Tooltip
                        formatter={(value) => `${value} orders`}
                        labelFormatter={(value) => formatDateLabel(value, true)}
                        contentStyle={{
                          borderRadius: '4px',
                          borderColor: '#E5DED6',
                          fontSize: '12px'
                        }}
                      />
                      <Bar dataKey="orders" fill="#A0522D" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-[#1A1A1A]/60">Order volume will appear once sales begin.</p>
              )}
            </div>
          </section>

          <section className="bg-white border border-black/5 rounded-sm p-6 md:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-[#A0522D]">Top Collections</p>
                <h2 className="text-2xl font-semibold mt-2" style={{ fontFamily: "'Playfair Display', serif" }}>
                  Best Sellers
                </h2>
              </div>
              <span className="text-xs uppercase tracking-[0.3em] text-[#1A1A1A]/50">{activePeriod.topSellerLabel}</span>
            </div>
            {topProductData.length > 0 ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topProductData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke="#ECE9E4" strokeDasharray="4 4" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 10, fill: '#7A6A5A' }}
                      axisLine={{ stroke: '#E5DED6' }}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                      height={60}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: '#7A6A5A' }}
                      axisLine={{ stroke: '#E5DED6' }}
                        tickFormatter={(value) => `Rs.${Math.round(value / 1000)}k`}
                    />
                    <Tooltip
                      formatter={(value, name) =>
                        name === 'revenue' ? formatCurrency(value) : `${value} units`
                      }
                      contentStyle={{
                        borderRadius: '4px',
                        borderColor: '#E5DED6',
                        fontSize: '12px'
                      }}
                    />
                    <Bar dataKey="revenue" fill="#A0522D" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-[#1A1A1A]/60">Top-selling products will appear here.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default Reports;
