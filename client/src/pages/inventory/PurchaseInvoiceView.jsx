import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { toast } from "react-toastify";
import jsPDF from "jspdf";
import api from "../../services/apiClient";
import "./Purchaseinvoiceview.css";

const CURRENCY = "PKR";

const money = (n) =>
  `${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} ${CURRENCY}`;

const fmtDate = (val) => (val ? new Date(val).toLocaleString() : "-");

export default function PurchaseInvoiceView() {
  const { id } = useParams();

  const token = useMemo(
    () => (typeof window !== "undefined" ? localStorage.getItem("token") : null),
    []
  );

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);

  // ----------- PDF DOWNLOAD (updated) -----------
  const downloadPDF = () => {
    if (!invoice) return;

    const pdf = new jsPDF({ unit: "pt", format: "a4" });

    // Title
    pdf.setFont("Helvetica", "bold");
    pdf.setFontSize(18);
    pdf.text(`Purchase Invoice #${invoice.invoiceNo}`, 40, 40);

    // Vendor Info (LEFT)
    const v = invoice.vendor || {};
    const vendorName = v.name || "Vendor";
    const vendorPhone = v.phone || "N/A";
    const vendorEmail = v.email || "N/A";

    let y = 80;
    pdf.setFontSize(14);
    pdf.text(vendorName, 40, y);
    y += 16;

    pdf.setFont("Helvetica", "normal");
    pdf.setFontSize(11);
    pdf.text(`Phone: ${vendorPhone}`, 40, y);
    y += 14;
    pdf.text(`Email: ${vendorEmail}`, 40, y);

    // Invoice Info (RIGHT)
    const rightX = 350;
    let y2 = 80;

    pdf.setFont("Helvetica", "bold");
    pdf.setFontSize(12);
    pdf.text(`Invoice Info`, rightX, y2);
    y2 += 16;

    pdf.setFont("Helvetica", "normal");
    pdf.setFontSize(11);
    pdf.text(`Created: ${fmtDate(invoice.createdAt)}`, rightX, y2);
    y2 += 14;
    pdf.text(`Updated: ${fmtDate(invoice.updatedAt)}`, rightX, y2);
    
    // Table Header
    y = 150;
    pdf.setFont("Helvetica", "bold");
    pdf.text("#", 40, y);
    pdf.text("Item Code", 70, y);
    pdf.text("Name", 150, y);
    pdf.text("Category", 270, y);
    pdf.text("Cost", 350, y);
    pdf.text("Qty", 430, y);
    pdf.text("Total", 480, y);

    y += 14;
    pdf.line(40, y, 550, y);
    y += 14;

    // Table Rows
    pdf.setFont("Helvetica", "normal");
    (invoice.items || []).forEach((it, idx) => {
      pdf.text(String(idx + 1), 40, y);
      pdf.text(String(it.itemCode || "-"), 70, y);
      pdf.text(String(it.name || "-"), 150, y);
      pdf.text(String(it.category || "-"), 270, y);
      pdf.text(money(it.costPrice), 350, y);
      pdf.text(String(it.quantity), 430, y);
      pdf.text(money(it.lineTotal), 480, y);
      y += 20;
    });

    // Totals Section
    y += 20;
    pdf.line(40, y, 550, y);
    y += 20;

    pdf.setFont("Helvetica", "bold");
    pdf.text("Subtotal:", 400, y);
    pdf.text(money(invoice.subTotal), 500, y);
    y += 16;

    pdf.text("Discount:", 400, y);
    pdf.text(money(invoice.discount), 500, y);
    y += 16;

    pdf.text("Grand Total:", 400, y);
    pdf.text(money(invoice.grandTotal), 500, y);

    pdf.save(`Purchase-Invoice-${invoice.invoiceNo}.pdf`);
  };

  // ----------- LOAD INVOICE -----------
  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const res = await api.get(`/purchases/invoices/${id}`);
        if (active) setInvoice(res.data);
      } catch (err) {
        console.error("Load invoice error:", err);
        toast.error(err.response?.data?.message || "Failed to load invoice");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id, token]);

  if (loading)
    return <div className="pi-card" style={{ textAlign: "center" }}>Loading...</div>;

  if (!invoice)
    return <div className="pi-card" style={{ textAlign: "center" }}>Invoice not found.</div>;

  const vendor = invoice.vendor || {};

  return (
    <div className="pi-card">

      <div className="pi-header-flex">
        <div className="pi-header-left">
          <h2 className="pi-vendor-title">{vendor.name}</h2>
          <p className="pi-vendor-lines">
            Phone: {vendor.phone || "N/A"} <br />
            Email: {vendor.email || "N/A"}
          </p>
        </div>

        <div className="pi-header-right">
          <div className="pi-invoice-info">
            <h2 className="pi-title">Invoice #{invoice.invoiceNo}</h2>
            <p className="pi-subtitle">
              Created: {fmtDate(invoice.createdAt)} <br />
              Updated: {fmtDate(invoice.updatedAt)}
            </p>
          </div>

          <button className="pi-btn" onClick={downloadPDF}>
            Download PDF
          </button>
        </div>
      </div>

      {/* ---------------- ITEMS TABLE ---------------- */}
      <div className="pi-table-wrap">
        <table className="pi-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Item Code</th>
              <th>Name</th>
              <th>Category</th>
              <th>Cost</th>
              <th>Qty</th>
              <th>Total</th>
            </tr>
          </thead>

          <tbody>
            {(invoice.items || []).map((it, idx) => (
              <tr key={idx}>
                <td className="pi-text-center">{idx + 1}</td>
                <td className="pi-text-center">{it.itemCode}</td>
                <td className="pi-text-center">{it.name}</td>
                <td className="pi-text-center">{it.category || "-"}</td>
                <td className="pi-text-center">{money(it.costPrice)}</td>
                <td className="pi-text-center">{it.quantity}</td>
                <td className="pi-text-center">{money(it.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ---------------- TOTALS ---------------- */}
      <div className="pi-totals" style={{ marginTop: 20 }}>
        <div className="pi-totals-card">
          <div className="pi-total-row">
            <span className="label">Subtotal</span>
            <span className="value">{money(invoice.subTotal)}</span>
          </div>

          <div className="pi-total-row">
            <span className="label">Discount</span>
            <span className="value">{money(invoice.discount)}</span>
          </div>

          <div className="pi-total-row">
            <strong>Grand Total</strong>
            <strong>{money(invoice.grandTotal)}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}