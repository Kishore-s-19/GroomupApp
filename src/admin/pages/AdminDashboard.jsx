import { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  adminAuthService,
  getAdminUser,
  adminDashboardService,
  adminProductService,
} from '../services/adminApi';
import {
  FiBox,
  FiUsers,
  FiShoppingBag,
  FiTrendingUp,
  FiSearch,
  FiBell,
  FiLogOut,
  FiActivity,
  FiAlertTriangle,
  FiExternalLink,
  FiRefreshCw,
  FiShield,
  FiMenu,
  FiX,
  FiDollarSign,
} from 'react-icons/fi';
import './AdminDashboard.css';

export function AdminDashboard() {
  const navigate = useNavigate();
  const adminUser = getAdminUser();

  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    totalUsers: 0,
    salesHistory: [],
    topProducts: [],
    categoryEarnings: {},
  });
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const loadAll = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const [statsRes, productsRes] = await Promise.allSettled([
        adminDashboardService.getStats(),
        adminProductService.getAllProducts(),
      ]);

      if (statsRes.status === 'fulfilled' && statsRes.value) {
        setStats(statsRes.value);
      }
      if (productsRes.status === 'fulfilled') {
        const list = Array.isArray(productsRes.value)
          ? productsRes.value
          : productsRes.value?.content || [];
        setProducts(list);
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAll(false);
  }, []);

  const handleLogout = () => {
    adminAuthService.logout();
    navigate('/admin/login');
  };

  const avgOrderValue = useMemo(() => {
    if (!stats.totalOrders) return 0;
    return Math.round(Number(stats.totalRevenue || 0) / Number(stats.totalOrders));
  }, [stats.totalOrders, stats.totalRevenue]);

  const lowStockProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products
      .filter((p) => {
        const matchesQuery =
          !q ||
          String(p.name || '').toLowerCase().includes(q) ||
          String(p.category || '').toLowerCase().includes(q);
        const qty = Number(p.stockQuantity ?? 0);
        return matchesQuery && qty <= 10;
      })
      .sort((a, b) => Number(a.stockQuantity ?? 0) - Number(b.stockQuantity ?? 0))
      .slice(0, 8);
  }, [products, searchTerm]);

  const outOfStockCount = useMemo(
    () => products.filter((p) => Number(p.stockQuantity ?? 0) <= 0).length,
    [products]
  );

  const categoryEntries = useMemo(() => {
    const entries = Object.entries(stats.categoryEarnings || {});
    const total = entries.reduce((sum, [, val]) => sum + Number(val || 0), 0) || 1;
    return entries
      .sort((a, b) => Number(b[1] || 0) - Number(a[1] || 0))
      .map(([name, val]) => ({
        name,
        amount: Number(val || 0),
        pct: Math.round((Number(val || 0) / total) * 100),
      }));
  }, [stats.categoryEarnings]);

  const maxRevenue = useMemo(
    () => Math.max(...(stats.salesHistory || []).map((h) => Number(h.revenue || 0)), 1000),
    [stats.salesHistory]
  );

  const generateAreaPath = () => {
    if (!stats.salesHistory || stats.salesHistory.length < 2) return 'M0,180 L800,180';
    const points = stats.salesHistory.map((h, i) => {
      const x = (i / (stats.salesHistory.length - 1)) * 800;
      const y = 200 - (Number(h.revenue || 0) / maxRevenue) * 155;
      return `${x},${y}`;
    });
    return `M0,200 L${points[0]} ${points.slice(1).map((p) => `L${p}`).join(' ')} L800,200 Z`;
  };

  const generateLinePath = () => {
    if (!stats.salesHistory || stats.salesHistory.length < 2) return 'M0,180 L800,180';
    const points = stats.salesHistory.map((h, i) => {
      const x = (i / (stats.salesHistory.length - 1)) * 800;
      const y = 200 - (Number(h.revenue || 0) / maxRevenue) * 155;
      return `${x},${y}`;
    });
    return `M${points[0]} ${points.slice(1).map((p) => `L${p}`).join(' ')}`;
  };

  const adminName = adminUser?.name || adminUser?.email?.split('@')[0] || 'Admin';

  return (
    <div className="admin-dashboard">
      {sidebarOpen && (
        <div className="admin-sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="admin-sidebar-header">
          <div className="admin-logo">G</div>
          <div className="admin-logo-text">
            <h2>GROOMUP</h2>
            <span>COMMERCE CONSOLE</span>
          </div>
          <button
            type="button"
            className="admin-sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <FiX />
          </button>
        </div>

        <div className="admin-sidebar-section">
          <span className="section-label">OPERATIONS</span>
          <nav className="admin-nav">
            <Link to="/admin/dashboard" className="admin-nav-item active">
              <FiActivity className="nav-icon" />
              <span>Overview</span>
            </Link>
            <Link to="/admin/products" className="admin-nav-item">
              <FiBox className="nav-icon" />
              <span>Catalog &amp; Inventory</span>
              {outOfStockCount > 0 && (
                <span className="badge danger">{outOfStockCount}</span>
              )}
            </Link>
            <Link to="/" className="admin-nav-item">
              <FiExternalLink className="nav-icon" />
              <span>Live Storefront</span>
            </Link>
          </nav>
        </div>

        <div className="admin-sidebar-section">
          <span className="section-label">SECURITY &amp; HEALTH</span>
          <div className="admin-health-card">
            <div className="health-row">
              <FiShield />
              <span>JWT + Rate Limit Active</span>
            </div>
            <div className="health-row">
              <span className="status-dot ok" />
              <span>OTP Verification Enabled</span>
            </div>
          </div>
        </div>

        <div className="admin-sidebar-footer">
          <button onClick={handleLogout} className="admin-logout-btn">
            <FiLogOut /> <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div className="header-left">
            <button
              type="button"
              className="menu-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <FiMenu />
            </button>
            <div className="admin-search">
              <FiSearch />
              <input
                type="text"
                placeholder="Filter inventory alerts by SKU or category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="header-right">
            <button
              type="button"
              className={`admin-refresh-btn ${refreshing ? 'spinning' : ''}`}
              onClick={() => loadAll(true)}
              title="Refresh live metrics"
            >
              <FiRefreshCw />
              <span>Refresh</span>
            </button>

            <Link to="/admin/products" className="admin-primary-cta">
              + Manage Products
            </Link>

            <div className="notification-bell" title="Low stock alerts">
              <FiBell className="header-icon" />
              {lowStockProducts.length > 0 && (
                <span className="bell-badge">{lowStockProducts.length}</span>
              )}
            </div>

            <div className="admin-user-profile">
              <div className="admin-avatar">{adminName.charAt(0).toUpperCase()}</div>
              <span>{adminName}</span>
            </div>
          </div>
        </header>

        <div className="admin-content">
          {/* 4 KPI CARDS */}
          <div className="admin-kpi-grid">
            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">TOTAL REVENUE</span>
                <FiDollarSign className="kpi-icon" />
              </div>
              <div className="kpi-value">
                Rs. {loading ? '...' : Number(stats.totalRevenue || 0).toLocaleString('en-IN')}
              </div>
              <div className="kpi-meta positive">
                <FiTrendingUp /> Avg Order: Rs. {avgOrderValue.toLocaleString('en-IN')}
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">TOTAL ORDERS</span>
                <FiShoppingBag className="kpi-icon" />
              </div>
              <div className="kpi-value">
                {loading ? '...' : Number(stats.totalOrders || 0).toLocaleString('en-IN')}
              </div>
              <div className="kpi-meta">Live order stream</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">REGISTERED USERS</span>
                <FiUsers className="kpi-icon" />
              </div>
              <div className="kpi-value">
                {loading ? '...' : Number(stats.totalUsers || 0).toLocaleString('en-IN')}
              </div>
              <div className="kpi-meta">Verified member accounts</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">CATALOG &amp; STOCK</span>
                <FiAlertTriangle className={`kpi-icon ${outOfStockCount > 0 ? 'warn' : ''}`} />
              </div>
              <div className="kpi-value">
                {loading ? '...' : products.length || stats.totalProducts} SKUs
              </div>
              <div className={`kpi-meta ${outOfStockCount > 0 ? 'danger' : 'positive'}`}>
                {outOfStockCount} out of stock
              </div>
            </div>
          </div>

          {/* ANALYTICS ROW */}
          <div className="admin-analytics-grid">
            <div className="chart-card sales-analytics">
              <div className="chart-header">
                <div>
                  <h3>Revenue Trajectory</h3>
                  <span className="chart-sub">Daily gross sales performance</span>
                </div>
                <span className="live-pill">LIVE</span>
              </div>

              <div className="main-area-chart">
                <svg viewBox="0 0 800 200" className="svg-chart">
                  <defs>
                    <linearGradient id="hmChartGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#e50010" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#e50010" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  {!loading && (
                    <>
                      <path d={generateAreaPath()} fill="url(#hmChartGrad)" />
                      <path d={generateLinePath()} fill="none" stroke="#111111" strokeWidth="2.5" />
                      {(stats.salesHistory || []).map((h, i) => (
                        <circle
                          key={i}
                          cx={
                            stats.salesHistory.length > 1
                              ? (i / (stats.salesHistory.length - 1)) * 800
                              : 400
                          }
                          cy={200 - (Number(h.revenue || 0) / maxRevenue) * 155}
                          r="4"
                          fill="#e50010"
                        />
                      ))}
                    </>
                  )}
                </svg>
                <div className="chart-labels">
                  {(stats.salesHistory || []).map((h, i) => (
                    <span key={i}>{h.date}</span>
                  ))}
                </div>
              </div>
            </div>

            <div className="chart-card">
              <div className="chart-header">
                <div>
                  <h3>Category Earnings</h3>
                  <span className="chart-sub">Share by department</span>
                </div>
              </div>
              <div className="category-bars">
                {categoryEntries.length > 0 ? (
                  categoryEntries.map((cat) => (
                    <div className="cat-bar-row" key={cat.name}>
                      <div className="cat-bar-top">
                        <span className="cat-name">{cat.name}</span>
                        <span className="cat-val">
                          Rs. {cat.amount.toLocaleString('en-IN')} ({cat.pct}%)
                        </span>
                      </div>
                      <div className="cat-bar-track">
                        <div className="cat-bar-fill" style={{ width: `${cat.pct}%` }} />
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="empty-hint">No category earnings recorded yet.</p>
                )}
              </div>
            </div>
          </div>

          {/* BOTTOM OPERATIONS ROW: TOP PRODUCTS + LOW STOCK ALERTS */}
          <div className="admin-ops-grid">
            <div className="chart-card">
              <div className="chart-header">
                <h3>Top Performing Products</h3>
                <Link to="/admin/products" className="table-link">
                  View Catalog →
                </Link>
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Units</th>
                      <th>Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(stats.topProducts || []).length > 0 ? (
                      stats.topProducts.map((p, idx) => (
                        <tr key={idx}>
                          <td className="strong-cell">{p.name}</td>
                          <td>{p.unitsSold ?? p.quantity ?? '-'}</td>
                          <td>Rs. {Number(p.revenue || 0).toLocaleString('en-IN')}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="3" className="empty-cell">
                          No sales data yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="chart-card">
              <div className="chart-header">
                <h3>Inventory Alerts (Stock ≤ 10)</h3>
                <Link to="/admin/products" className="table-link">
                  Restock →
                </Link>
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>SKU / Product</th>
                      <th>Category</th>
                      <th>Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lowStockProducts.length > 0 ? (
                      lowStockProducts.map((p) => {
                        const qty = Number(p.stockQuantity ?? 0);
                        return (
                          <tr key={p.id}>
                            <td className="strong-cell">{p.name}</td>
                            <td>{p.category || 'General'}</td>
                            <td>
                              <span className={`stock-pill ${qty <= 0 ? 'out' : 'low'}`}>
                                {qty <= 0 ? 'OUT OF STOCK' : `${qty} left`}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan="3" className="empty-cell">
                          All products have healthy stock levels.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default AdminDashboard;
