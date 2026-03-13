import { useEffect, useState, useMemo } from "react";
import { useParams } from "react-router-dom";
import "./ViewInventory.css";
import api from "../../services/apiClient";

const formatMoney = (n) =>
  typeof n === "number"
    ? new Intl.NumberFormat("en-PK", {
        style: "currency",
        currency: "PKR",
        maximumFractionDigits: 2,
      }).format(n)
    : n;

const PLACEHOLDER_DATA_URL =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='240'>
      <rect width='100%' height='100%' fill='#f7f7f7'/>
      <text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='#bdbdbd' font-size='16' font-family='sans-serif'>No Image</text>
    </svg>`
  );

export default function ViewInventory() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errMsg, setErrMsg] = useState("");

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const res = await api.get(`/inventory/${id}`);

        if (!mounted) return;
        setItem(res.data);
      } catch (err) {
        if (!mounted) return;

        const msg =
          err?.response?.data?.message ||
          (err?.response?.status === 401
            ? "Not authorized. Please log in."
            : "Failed to load item");

        setErrMsg(msg);
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [id]);

  // ✅ Vendor name only (works for populated object or plain id)
  const vendorName = useMemo(() => {
    if (!item || !item.vendorId) return "—";
    if (typeof item.vendorId === "object" && item.vendorId !== null) {
      return item.vendorId.companyName || "Unnamed Vendor";
    }
    // Only an ID string without populate
    return "Vendor (ID only)";
  }, [item]);

  const createdAt = useMemo(
    () => (item?.createdAt ? new Date(item.createdAt).toLocaleString() : ""),
    [item]
  );

  const updatedAt = useMemo(
    () => (item?.updatedAt ? new Date(item.updatedAt).toLocaleString() : ""),
    [item]
  );

  if (loading) {
    return (
      <div className="viewinventory-card">
        <h3 className="viewinventory-title">Loading item details...</h3>
      </div>
    );
  }

  if (errMsg) {
    return (
      <div className="viewinventory-card">
        <h3 className="viewinventory-title">Inventory Details</h3>
        <p className="viewinventory-subtitle">Something went wrong</p>

        <div
          className="view-value"
          style={{
            borderColor: "#fecaca",
            background: "#fef2f2",
            color: "#991b1b",
          }}
        >
          {errMsg}
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="viewinventory-card">
        <h3 className="viewinventory-title">Item not found</h3>
      </div>
    );
  }

  const imgSrc = item?.image || PLACEHOLDER_DATA_URL;
  const imgAlt = item?.name ? `${item.name} image` : "item image";

  return (
    <div className="viewinventory-card">
      <h3 className="viewinventory-title">Inventory Details</h3>
      <p className="viewinventory-subtitle">Here are the full item details</p>

      {/* === TWO COLUMN LAYOUT START === */}
      <div className="viewinventory-layout">
        {/* LEFT SIDE */}
        <div className="view-left">
          <div className="view-grid two">
            <div>
              <div className="view-label">Name</div>
              <div className="view-value">{item.name}</div>
            </div>

            <div>
              <div className="view-label">Vendor</div>
              <div className="view-value">{vendorName}</div>
            </div>
          </div>

          <div className="view-grid" style={{ marginTop: 8 }}>
            <div>
              <div className="view-label">Item Code</div>
              <div className="view-value">{item.itemCode}</div>
            </div>

            <div>
              <div className="view-label">Category</div>
              <div className="view-value">{item.category}</div>
            </div>

            <div>
              <div className="view-label">Stock Quantity</div>
              <div className="view-value">{item.stockQuantity}</div>
            </div>
          </div>

          <div className="view-grid" style={{ marginTop: 8 }}>
            <div>
              <div className="view-label">Wholesale (WS)</div>
              <div className="view-value">{formatMoney(item.wsPrice)}</div>
            </div>

            <div>
              <div className="view-label">Retail (RT)</div>
              <div className="view-value">{formatMoney(item.rtPrice)}</div>
            </div>

            <div>
              <div className="view-label">Cost</div>
              <div className="view-value">{formatMoney(item.costPrice)}</div>
            </div>
          </div>

          {/* Description */}
          <div className="view-description" style={{ marginTop: 16 }}>
            <div className="view-label">Description</div>
            <div className="view-value">
              {item.description || "No description"}
            </div>
          </div>

          {/* Footer */}
          <div className="view-footer">
            <div>
              <strong>Created:</strong> {createdAt || "—"}
            </div>
            <div>
              <strong>Updated:</strong> {updatedAt || "—"}
            </div>
          </div>
        </div>

        {/* RIGHT SIDE */}
        <div className="view-right">
          <a
            href={item?.image || "#"}
            target="_blank"
            rel="noreferrer"
            aria-label="Open image in new tab"
            onClick={(e) => {
              if (!item?.image) e.preventDefault();
            }}
          >
            <img
              src={imgSrc}
              alt={imgAlt}
              className="view-image"
              loading="lazy"
              onError={(e) => (e.currentTarget.src = PLACEHOLDER_DATA_URL)}
            />
          </a>
          <div className="view-image-hint">
            {item?.image
              ? "Click to open full-size image."
              : "No image uploaded."}
          </div>
        </div>
      </div>
    </div>
  );
}