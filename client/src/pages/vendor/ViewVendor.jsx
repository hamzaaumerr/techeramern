import { useEffect, useState, useMemo } from "react";
import { useParams } from "react-router-dom";
import "./ViewVendor.css";
import api from "../../services/apiClient";

export default function ViewVendor() {
  const { id } = useParams();
  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errMsg, setErrMsg] = useState("");

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const res = await api.get(`/vendors/${id}`);

        if (!mounted) return;
        setVendor(res.data);
      } catch (err) {
        if (!mounted) return;

        const msg =
          err?.response?.data?.message ||
          (err?.response?.status === 401
            ? "Not authorized. Please log in."
            : "Failed to load vendor details");

        setErrMsg(msg);
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [id]);

  const createdAt = useMemo(
    () => (vendor?.createdAt ? new Date(vendor.createdAt).toLocaleString() : ""),
    [vendor]
  );

  const updatedAt = useMemo(
    () => (vendor?.updatedAt ? new Date(vendor.updatedAt).toLocaleString() : ""),
    [vendor]
  );

  /* ---------------------------- LOADING STATE ---------------------------- */
  if (loading) {
    return (
      <div className="viewvendor-card">
        <h3 className="viewvendor-title">Loading vendor details...</h3>
      </div>
    );
  }

  /* ----------------------------- ERROR STATE ----------------------------- */
  if (errMsg) {
    return (
      <div className="viewvendor-card">
        <h3 className="viewvendor-title">Vendor Details</h3>
        <p className="viewvendor-subtitle">Something went wrong</p>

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

  /* ---------------------------- NOT FOUND STATE --------------------------- */
  if (!vendor) {
    return (
      <div className="viewvendor-card">
        <h3 className="viewvendor-title">Vendor not found</h3>
      </div>
    );
  }

  /* ------------------------------ MAIN VIEW ------------------------------- */
  return (
    <div className="viewvendor-card">
      <h3 className="viewvendor-title">Vendor Details</h3>
      <p className="viewvendor-subtitle">Here are the full vendor details</p>

      {/* A) Vendor ID + Name */}
      <div className="view-grid two" style={{ marginTop: 8 }}>
        <div>
          <div className="view-label">Vendor ID</div>
          <div className="view-value">{vendor.vendorId}</div>
        </div>

        <div>
          <div className="view-label">Name</div>
          <div className="view-value">{vendor.name}</div>
        </div>
      </div>

      {/* B) Company + Contact Person + Status */}
      <div className="view-grid" style={{ marginTop: 8 }}>
        <div>
          <div className="view-label">Company Name</div>
          <div className="view-value">{vendor.companyName || "—"}</div>
        </div>

        <div>
          <div className="view-label">Contact Person</div>
          <div className="view-value">{vendor.contactPerson || "—"}</div>
        </div>

        <div>
          <div className="view-label">Status</div>
          <div className="view-value">{vendor.status}</div>
        </div>
      </div>

      {/* C) Contact Info */}
      <div className="view-grid" style={{ marginTop: 8 }}>
        <div>
          <div className="view-label">Email</div>
          <div className="view-value">{vendor.email || "—"}</div>
        </div>

        <div>
          <div className="view-label">Phone</div>
          <div className="view-value">{vendor.phone || "—"}</div>
        </div>

        <div>
          <div className="view-label">City</div>
          <div className="view-value">{vendor.city || "—"}</div>
        </div>
      </div>

      {/* D) Address + Country */}
      <div className="view-grid two" style={{ marginTop: 8 }}>
        <div>
          <div className="view-label">Address</div>
          <div className="view-value">
            {vendor.address || "No address provided"}
          </div>
        </div>

        <div>
          <div className="view-label">Country</div>
          <div className="view-value">{vendor.country || "—"}</div>
        </div>
      </div>

      {/* Footer Meta */}
      <div className="view-footer">
        <div>
          <strong>Created:</strong> {createdAt || "—"}
        </div>
        <div>
          <strong>Updated:</strong> {updatedAt || "—"}
        </div>
      </div>
    </div>
  );
}