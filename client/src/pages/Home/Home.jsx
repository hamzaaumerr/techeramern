import "./Home.css";
import React from "react";
import { Link } from "react-router-dom";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,
} from "chart.js";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import api from "../../services/apiClient.js";

// Register chart.js components
ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler
);

export default function Home() {
  // ---------------- Dashboard State ----------------
  const [range, setRange] = React.useState("weekly");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [totals, setTotals] = React.useState({
    sale: 0,
    cost: 0,
    profit: 0,
  });
  const [lineData, setLineData] = React.useState({
    labels: [],
    sale: [],
    cost: [],
    profit: [],
  });

  // --------------- Helpers: Date & Format ---------------
  const pad2 = (n) => String(n).padStart(2, "0");

  const toDateOnly = (d) =>
    `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

  const toMonthKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;

  const hourLabel = (h) => `${pad2(h)}:00`;

  const currency = new Intl.NumberFormat(navigator.language || "en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  function getDateRange(key) {
    const now = new Date();
    const end = new Date(now);
    let start = new Date(now);

    if (key === "today") {
      // from start of today to now
      start.setHours(0, 0, 0, 0);
    } else if (key === "weekly") {
      // last 7 full days incl today
      start.setDate(start.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
    } else if (key === "monthly") {
      // last 30 days
      start.setDate(start.getDate() - 29);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
    } else if (key === "yearly") {
      // last 12 months (approx 365 days)
      start.setFullYear(start.getFullYear() - 1);
      start.setDate(start.getDate() + 1);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
    }

    return { start, end };
  }

  // Build bins and labels for line chart based on current range
  function buildBins(rangeKey) {
    const now = new Date();
    if (rangeKey === "today") {
      const labels = Array.from({ length: 24 }, (_, h) => hourLabel(h));
      const keys = Array.from({ length: 24 }, (_, h) => h);
      return { labels, keys, keyFn: (d) => d.getHours() };
    }

    if (rangeKey === "weekly") {
      const labels = [];
      const keys = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        d.setHours(0, 0, 0, 0);
        labels.push(
          d.toLocaleDateString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
          })
        );
        keys.push(toDateOnly(d));
      }
      return { labels, keys, keyFn: (d) => toDateOnly(d) };
    }

    if (rangeKey === "monthly") {
      const labels = [];
      const keys = [];
      for (let i = 29; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        d.setHours(0, 0, 0, 0);
        labels.push(
          d.toLocaleDateString(undefined, { month: "short", day: "numeric" })
        );
        keys.push(toDateOnly(d));
      }
      return { labels, keys, keyFn: (d) => toDateOnly(d) };
    }

    const labels = [];
    const keys = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now);
      d.setMonth(d.getMonth() - i, 1);
      d.setHours(0, 0, 0, 0);
      labels.push(
        d.toLocaleDateString(undefined, { month: "short", year: "2-digit" })
      );
      keys.push(toMonthKey(d));
    }
    return { labels, keys, keyFn: (d) => toMonthKey(d) };
  }

  // ---------------- Fetch & Aggregate ----------------
  React.useEffect(() => {
    let isCancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError("");

        const { start, end } = getDateRange(range);

        const params = {
          dateFrom: start.toISOString(),
          dateTo: end.toISOString(),
          limit: 1000,
          page: 1,
        };

        const [salesRes, purRes] = await Promise.all([
          api.get("/sales/invoices", params),
          api.get("/purchases/invoices", params),
        ]);

        const salesJson = salesRes?.data;
        const purJson = purRes?.data;

        const sales = Array.isArray(salesJson?.items) ? salesJson.items : [];
        const purchases = Array.isArray(purJson?.items) ? purJson.items : [];

        // Totals
        const totalSale = sales.reduce(
          (sum, s) => sum + Number(s?.grandTotal || 0),
          0
        );
        const totalCost = purchases.reduce(
          (sum, p) => sum + Number(p?.grandTotal || 0),
          0
        );
        const totalProfit = totalSale - totalCost;

        // Build line-series by bins
        const { labels, keys, keyFn } = buildBins(range);

        const initObj = {};
        keys.forEach((k) => (initObj[k] = 0));

        const saleBuckets = { ...initObj };
        const costBuckets = { ...initObj };

        for (const s of sales) {
          const d = new Date(s?.createdAt || s?.date || Date.now());
          const k = keyFn(d);
          if (k in saleBuckets) saleBuckets[k] += Number(s?.grandTotal || 0);
        }

        for (const p of purchases) {
          const d = new Date(p?.createdAt || p?.date || Date.now());
          const k = keyFn(d);
          if (k in costBuckets) costBuckets[k] += Number(p?.grandTotal || 0);
        }

        const saleSeries = keys.map((k) => saleBuckets[k] || 0);
        const costSeries = keys.map((k) => costBuckets[k] || 0);
        const profitSeries = keys.map((_, i) => saleSeries[i] - costSeries[i]);

        if (!isCancelled) {
          setTotals({ sale: totalSale, cost: totalCost, profit: totalProfit });
          setLineData({
            labels,
            sale: saleSeries,
            cost: costSeries,
            profit: profitSeries,
          });
        }
      } catch (e) {
        if (!isCancelled) {
          const msg =
            e?.response?.data?.message ||
            e?.message ||
            "Failed to load dashboard";
          setError(msg);
        }
      } finally {
        if (!isCancelled) setLoading(false);
      }
    }

    load();
    return () => {
      isCancelled = true;
    };
  }, [range]);

  // ----------------- Chart Configs -----------------
  const colors = {
    sale: "#2e7d32",
    cost: "#f57c00",
    profit: "#1565c0",
    loss: "#d32f2f",
    grid: "#e5e7eb",
  };

  const barData = {
    labels: [
      "Total Sale",
      "Total Cost",
      totals.profit < 0 ? "Total Loss" : "Total Profit",
    ],
    datasets: [
      {
        label: "Amount",
        data: [totals.sale, totals.cost, totals.profit],
        backgroundColor: [
          colors.sale,
          colors.cost,
          totals.profit < 0 ? colors.loss : colors.profit,
        ],
        borderRadius: 8,
      },
    ],
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { mode: "index" } },
    scales: {
      x: { grid: { color: colors.grid } },
      y: {
        grid: { color: colors.grid },
        ticks: {
          callback: (value) => currency.format(value),
        },
      },
    },
  };

  const doughnutData = {
    labels: ["Sale", "Cost", totals.profit < 0 ? "Loss" : "Profit"],
    datasets: [
      {
        data: [
          Math.max(0, totals.sale),
          Math.max(0, totals.cost),
          Math.abs(totals.profit),
        ],
        backgroundColor: [
          colors.sale,
          colors.cost,
          totals.profit < 0 ? colors.loss : colors.profit,
        ],
        borderWidth: 1,
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "bottom" },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const total = ctx.dataset.data.reduce((a, b) => a + b, 0) || 1;
            const val = ctx.raw || 0;
            const pct = ((val / total) * 100).toFixed(1);
            return `${ctx.label}: ${currency.format(val)} (${pct}%)`;
          },
        },
      },
    },
  };

  const lineChartData = {
    labels: lineData.labels,
    datasets: [
      {
        label: "Sale",
        data: lineData.sale,
        borderColor: colors.sale,
        backgroundColor: colors.sale + "22",
        pointRadius: 2,
        tension: 0.3,
        fill: true,
      },
      {
        label: "Cost",
        data: lineData.cost,
        borderColor: colors.cost,
        backgroundColor: colors.cost + "22",
        pointRadius: 2,
        tension: 0.3,
        fill: true,
      },
      {
        label: totals.profit < 0 ? "Loss" : "Profit",
        data: lineData.profit,
        borderColor: totals.profit < 0 ? colors.loss : colors.profit,
        backgroundColor:
          (totals.profit < 0 ? colors.loss : colors.profit) + "22",
        pointRadius: 2,
        tension: 0.3,
        fill: true,
      },
    ],
  };

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "bottom" },
      tooltip: {
        mode: "index",
        intersect: false,
        callbacks: {
          label: (ctx) => {
            const label = ctx.dataset.label || "";
            const val = Number(ctx.raw || 0);
            const isLoss = label.toLowerCase().includes("loss") || val < 0;
            const formatted = currency.format(val);
            return `${label}: ${isLoss ? "-" : ""}${isLoss ? currency.format(Math.abs(val)) : formatted}`;
          },
        },
      },
    },
    scales: {
      x: { grid: { color: colors.grid } },
      y: {
        grid: { color: colors.grid },
        ticks: {
          callback: (value) => currency.format(value),
        },
      },
    },
  };

  return (
    <div className="home-page">
      <div className="dashboard-header">
        <h1 className="home-title">Dashboard</h1>

        <div className="header-actions">
          <select
            className="range-select"
            value={range}
            onChange={(e) => setRange(e.target.value)}
            aria-label="Select time range"
          >
            <option value="today">Today</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="grid-4">
        {/* Top-left: Info */}
        <section className="panel info-card">
          <div className="info-row">
            <div className="info-item">
              <span className="label">Total Sale</span>
              <span className="value" style={{ color: colors.sale }}>
                {currency.format(totals.sale)}
              </span>
            </div>
            <div className="info-item">
              <span className="label">Total Cost</span>
              <span className="value" style={{ color: colors.cost }}>
                {currency.format(totals.cost)}
              </span>
            </div>
            <div className="info-item">
              <span className="label">
                {totals.profit < 0 ? "Total Loss" : "Total Profit"}
              </span>
              <span
                className="value"
                style={{ color: totals.profit < 0 ? colors.loss : colors.profit }}
              >
                {currency.format(totals.profit)}
              </span>
            </div>
          </div>
          <div className="muted">Range: {range.toUpperCase()}</div>
          {loading && <div className="loading">Loading...</div>}
          {/* Inside the info-card section, below the totals */}
          <div style={{ marginTop: 8 }}>
            <Link
              to={`/inventory/inventory-list?lowStock=5`}
              className="link-button"
              title="Show items with stock quantity less than 5"
            >
              View low stock (&lt;5)
            </Link>
          </div>
        </section>

        {/* Top-right: BAR */}
        <section className="panel chart-panel">
          <h3 className="panel-title">Summary (Bar)</h3>
          <div className="chart-area">
            <Bar data={barData} options={barOptions} />
          </div>
        </section>

        {/* Bottom-left: DOUGHNUT */}
        <section className="panel chart-panel">
          <h3 className="panel-title">Distribution (Doughnut)</h3>
          <div className="chart-area">
            <Doughnut data={doughnutData} options={doughnutOptions} />
          </div>
        </section>

        {/* Bottom-right: LINE */}
        <section className="panel chart-panel">
          <h3 className="panel-title">Trend (Line)</h3>
          <div className="chart-area">
            <Line data={lineChartData} options={lineOptions} />
          </div>
        </section>
      </div>
    </div>
  );
}