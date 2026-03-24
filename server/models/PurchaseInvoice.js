import mongoose from "mongoose";
import { transporter } from "../utils/mailer.js";
import { buildPurchaseInvoicePdf } from "../utils/purchaseInvoicePdf.js";

const PurchaseItemSchema = new mongoose.Schema(
  {
    itemCode: { type: String, required: true, match: [/^\d{5}$/], trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: false, trim: true },
    costPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true },
  },
  { _id: false }
);

const PurchaseInvoiceSchema = new mongoose.Schema(
  {
    invoiceNo: { type: Number, unique: true },
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true },
    vendor: {
      name: { type: String, required: true, trim: true },
      phone: { type: String, default: "" },
      email: { type: String, default: "" },
    },

    items: { type: [PurchaseItemSchema], required: true },
    subTotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    grandTotal: { type: Number, required: true },

    emailedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const APP_NAME = process.env.APP_NAME || "App";
const INVOICE_EMAIL_TO = process.env.INVOICE_EMAIL_TO || process.env.SMTP_TO || process.env.SMTP_USER;
const EMAIL_TRIGGER_ENABLED = String(process.env.EMAIL_TRIGGER_ENABLED || "true").toLowerCase() === "true";

async function emailInvoiceWithPdf(doc) {
  if (!EMAIL_TRIGGER_ENABLED) {
    console.log(
      `[Email Trigger Disabled] Skipping email for Purchase Invoice #${doc.invoiceNo}`
    );
    return;
  }

  if (doc.emailedAt) return;

  const pdfBuffer = await buildPurchaseInvoicePdf(doc);

  const from = `"${APP_NAME} Billing" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`;
  const subject = `Purchase Invoice #${doc.invoiceNo}`;
  const text = `Hi,

  Please find attached the Purchase Invoice #${doc.invoiceNo}.
  Vendor: ${doc.vendor?.name || "N/A"}
  Grand Total: ${Number(doc.grandTotal || 0).toFixed(2)} PKR

  Thanks,
  ${APP_NAME}`;

  await transporter.sendMail({
    from,
    to: INVOICE_EMAIL_TO,
    subject,
    text,
    attachments: [
      {
        filename: `PurchaseInvoice-${doc.invoiceNo}.pdf`,
        content: pdfBuffer,
      },
    ],
  });

  await mongoose.model("PurchaseInvoice").updateOne(
    { _id: doc._id, emailedAt: null },
    { $set: { emailedAt: new Date() } }
  );
}

PurchaseInvoiceSchema.pre("save", function () {
  this._wasNew = this.isNew;
});

PurchaseInvoiceSchema.post("save", async function (doc) {
  try {
    if (this._wasNew) {
      await emailInvoiceWithPdf(doc);
    }
  } catch (err) {
    console.error("[PurchaseInvoice post-save email] error:", err);
  }
});

PurchaseInvoiceSchema.post("insertMany", async function (docs) {
  try {
    if (Array.isArray(docs)) {
      for (const d of docs) {
        if (!d.emailedAt) {
          await emailInvoiceWithPdf(d);
        }
      }
    }
  } catch (err) {
    console.error("[PurchaseInvoice post-insertMany email] error:", err);
  }
});

export { emailInvoiceWithPdf };
export default mongoose.model("PurchaseInvoice", PurchaseInvoiceSchema);