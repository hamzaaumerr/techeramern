import cron from "node-cron";
import PurchaseInvoice from "../models/PurchaseInvoice.js";
import { emailInvoiceWithPdf } from "../models/PurchaseInvoice.js";

const CRON_EMAIL_ENABLED = String(process.env.CRON_EMAIL_ENABLED || "true").toLowerCase() === "true";

export function startPurchaseInvoiceCron() {
  if (!CRON_EMAIL_ENABLED) {
    console.log("CRON_EMAIL_ENABLED=false → purchase invoice cron disabled");
    return;
  }

  cron.schedule("0 0 * * *", async () => {
    console.log("Cron: Checking for unsent purchase invoices...");

    try {
      const invoices = await PurchaseInvoice.find({
        emailedAt: null
      })
        .limit(1)
        .lean();

      if (!invoices.length) {
        console.log("Cron: No pending purchase invoices.");
        return;
      }

      console.log(`Cron: Found ${invoices.length} purchase invoice(s) to send.`);

      for (const invoice of invoices) {
        try {
          await emailInvoiceWithPdf(invoice);
          console.log("Purchase Invoice emailed:", invoice.invoiceNo);
        } catch (err) {
          console.error("Failed to send purchase invoice:", invoice.invoiceNo, err);
        }
      }
    } catch (err) {
      console.error("Purchase Cron job error:", err);
    }
  });

  console.log("Purchase Invoice Cron started (runs every 24 hours at midnight).");
}