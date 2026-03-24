import mongoose from "mongoose";
import { transporter } from "../utils/mailer.js";
import { buildSaleInvoicePdf } from "../utils/saleInvoicePdf.js";

const SaleItemSchema = new mongoose.Schema(
  {
    itemCode: { type: String, required: true, match: [/^\d{5}$/], trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: false, trim: true },
    salePrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true },
  },
  { _id: false }
);

const SaleInvoiceSchema = new mongoose.Schema(
  {
    invoiceNo: { type: Number, unique: true, index: true },
    customerName: { type: String, default: "", trim: true },
    customerPhone: { type: String, default: "", trim: true },
    items: [SaleItemSchema],
    subTotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    grandTotal: { type: Number, required: true },
    emailedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const APP_NAME = process.env.APP_NAME || "App";
const EMAIL_TRIGGER_ENABLED = String(process.env.EMAIL_TRIGGER_ENABLED || "true").toLowerCase() === "true";

function resolveRecipient() {
  return (
    process.env.SALES_INVOICE_TO || 
    process.env.INVOICE_EMAIL_TO || 
    process.env.SMTP_TO || 
    process.env.SMTP_USER || 
    ""
  ).trim();
}

async function emailSaleInvoice(doc) {
    if (!EMAIL_TRIGGER_ENABLED) {
    console.log(
      `[Email Trigger Disabled] Skipping email for Sale Invoice #${doc.invoiceNo}`
    );
    return;
  }

  if (doc.emailedAt) return;

  const to = resolveRecipient();
  if (!to) {
    console.warn("[SaleInvoice] No email recipient configured! Skipping send.");
    return;
  }

  const pdfBuffer = await buildSaleInvoicePdf(doc);

  const from = `"${APP_NAME} Sales" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`;

  const subject = `Sale Invoice #${doc.invoiceNo}`;
  const text = `Hello,

Please find attached the Sale Invoice #${doc.invoiceNo}.
Grand Total: ${Number(doc.grandTotal).toFixed(2)} PKR

Thank you,
${APP_NAME}`;

  await transporter.sendMail({
    from,
    to,
    subject,
    text,
    attachments: [
      {
        filename: `SaleInvoice-${doc.invoiceNo}.pdf`,
        content: pdfBuffer,
      },
    ],
  });

  await mongoose.model("SaleInvoice").updateOne(
    { _id: doc._id, emailedAt: null },
    { $set: { emailedAt: new Date() } }
  );
}

SaleInvoiceSchema.pre("save", function () {
  this._wasNew = this.isNew;
});

SaleInvoiceSchema.post("save", async function (doc) {
  try {
    if (this._wasNew) {
      await emailSaleInvoice(doc);
    }
  } catch (err) {
    console.error("[SaleInvoice post-save email] error:", err);
  }
});

export default mongoose.model("SaleInvoice", SaleInvoiceSchema);