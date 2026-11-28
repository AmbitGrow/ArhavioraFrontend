import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAsync } from '../../hooks/useAsync';
import { getDashboardSummary, getLowStock, getRecentOrders, getSalesTrend, getTopProducts } from '../../services/api/admin';
import { formatMoney } from '../../utils/currency';
import { Loading, ORDER_STATUSES, Pager, customerName, formatDateTime, isoDay, statusText } from './adminShared';

// PRA 18.4 basic analytics: summary KPIs, sales trend, top products, low stock and
// recent orders, exactly as the ADASH endpoints return them. No derived metrics.

const today = new Date();
const thirtyDaysAgo = new Date(today.getTime() - 29 * 24 * 60 * 60 * 1000);

const RangeFields = ({ range, onChange, children }) => (
  <div className="admin-filters">
    <label>From<input type="date" value={range.startDate} onChange={(e) => onChange({ ...range, startDate: e.target.value })} /></label>
    <label>To<input type="date" value={range.endDate} onChange={(e) => onChange({ ...range, endDate: e.target.value })} /></label>
    {children}
  </div>
);

const Summary = () => {
  const state = useAsync(() => getDashboardSummary(), []);
  return (
    <Loading state={state}>
      {(s) => (
        <>
          <div className="admin-kpis">
            <div className="admin-card"><div className="admin-kpi-value">{formatMoney(s.totalRevenue)}</div><div className="admin-kpi-label">Revenue</div></div>
            <div className="admin-card"><div className="admin-kpi-value">{s.totalOrders}</div><div className="admin-kpi-label">Orders</div></div>
            <div className="admin-card"><div className="admin-kpi-value">{s.totalCustomers}</div><div className="admin-kpi-label">Customers</div></div>
          </div>
          <div className="admin-card">
            <h2>Orders by status</h2>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <tbody>
                  {ORDER_STATUSES.filter((st) => st in s.ordersByStatus).map((st) => (
                    <tr key={st}><td>{statusText(st)}</td><td>{s.ordersByStatus[st]}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </Loading>
  );
};

const SalesTrend = () => {
  const [range, setRange] = useState({ startDate: isoDay(thirtyDaysAgo), endDate: isoDay(today) });
  const [granularity, setGranularity] = useState('day');
  const state = useAsync(() => getSalesTrend({ ...range, granularity }), [range.startDate, range.endDate, granularity]);
  return (
    <div className="admin-card">
      <h2>Sales trend</h2>
      <RangeFields range={range} onChange={setRange}>
        <label>Group by
          <select value={granularity} onChange={(e) => setGranularity(e.target.value)}>
            <option value="day">Day</option><option value="week">Week</option><option value="month">Month</option>
          </select>
        </label>
      </RangeFields>
      <Loading state={state}>
        {(t) => (
          <div className="admin-table-wrap" style={{ maxHeight: 360, overflowY: 'auto' }}>
            <table className="admin-table">
              <thead><tr><th>Period starting</th><th>Orders</th><th>Revenue</th></tr></thead>
              <tbody>
                {t.points.map((p) => (
                  <tr key={p.period}><td>{p.period}</td><td>{p.orderCount}</td><td>{formatMoney(p.revenue)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Loading>
    </div>
  );
};

const TopProducts = () => {
  const [range, setRange] = useState({ startDate: isoDay(thirtyDaysAgo), endDate: isoDay(today) });
  const [metric, setMetric] = useState('quantity');
  const state = useAsync(() => getTopProducts({ ...range, metric, limit: 10 }), [range.startDate, range.endDate, metric]);
  return (
    <div className="admin-card">
      <h2>Top products</h2>
      <RangeFields range={range} onChange={setRange}>
        <label>Rank by
          <select value={metric} onChange={(e) => setMetric(e.target.value)}>
            <option value="quantity">Quantity sold</option><option value="revenue">Revenue</option>
          </select>
        </label>
      </RangeFields>
      <Loading state={state}>
        {(t) =>
          t.products.length === 0 ? (
            <p className="admin-muted">No sales in this range.</p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Product</th><th>Quantity sold</th><th>Revenue</th></tr></thead>
                <tbody>
                  {t.products.map((p) => (
                    <tr key={p.productId}><td>{p.productName}</td><td>{p.quantitySold}</td><td>{formatMoney(p.revenue)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
      </Loading>
    </div>
  );
};

const LowStock = () => {
  const [threshold, setThreshold] = useState('');
  const [page, setPage] = useState(1);
  const t = Number(threshold);
  const state = useAsync(
    () => getLowStock({ threshold: Number.isInteger(t) && t > 0 ? t : undefined, page, limit: 10 }),
    [threshold, page]
  );
  return (
    <div className="admin-card">
      <h2>Low stock</h2>
      <div className="admin-filters">
        <label>Threshold (blank = default)
          <input type="number" min="1" value={threshold} onChange={(e) => { setThreshold(e.target.value); setPage(1); }} />
        </label>
      </div>
      <Loading state={state}>
        {(d) => (
          <>
            <p className="admin-muted">At or below {d.threshold} units.</p>
            {d.items.length === 0 ? (
              <p className="admin-muted">No variants are low on stock.</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>SKU</th><th>In stock</th></tr></thead>
                  <tbody>
                    {d.items.map((i) => <tr key={i.productVariantId}><td>{i.sku}</td><td>{i.stockQuantity}</td></tr>)}
                  </tbody>
                </table>
              </div>
            )}
            <Pager pagination={d.pagination} onPage={setPage} />
          </>
        )}
      </Loading>
    </div>
  );
};

const RecentOrders = () => {
  const state = useAsync(() => getRecentOrders({ page: 1, limit: 5 }), []);
  return (
    <div className="admin-card">
      <h2>Recent orders</h2>
      <Loading state={state}>
        {(d) => (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Order</th><th>Placed</th><th>Customer</th><th>Status</th><th>Total</th></tr></thead>
              <tbody>
                {d.orders.map((o) => (
                  <tr key={o.id}>
                    <td>{o.orderNumber}</td><td>{formatDateTime(o.createdAt)}</td><td>{customerName(o.customer)}</td>
                    <td>{statusText(o.status)}</td><td>{formatMoney(o.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Loading>
      <Link to="/admin/orders" className="admin-btn is-outline" style={{ display: 'inline-block', marginTop: 12, textDecoration: 'none' }}>All orders</Link>
    </div>
  );
};

export const AdminDashboard = () => (
  <>
    <Summary />
    <SalesTrend />
    <TopProducts />
    <LowStock />
    <RecentOrders />
  </>
);

export default AdminDashboard;
