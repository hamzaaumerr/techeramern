import cron from "node-cron";
import SaleInvoice from "../models/SaleInvoice.js";
import { emailSaleInvoice } from "../models/SaleInvoice.js";

const CRON_EMAIL_ENABLED = String(process.env.CRON_EMAIL_ENABLED || "true").toLowerCase() === "true";

export function startSaleInvoiceCron() {
  if (!CRON_EMAIL_ENABLED) {
    console.log("CRON_EMAIL_ENABLED=false → Sale invoice cron disabled");
    return;
  }

  cron.schedule("*/1 * * * *", async () => {
    console.log("Cron: Checking for unsent sale invoices...");

    try {
      const invoices = await SaleInvoice.find({
        emailedAt: null
      })
        .limit(1)
        .lean();

      if (!invoices.length) {
        console.log("Cron: No pending sale invoices.");
        return;
      }

      console.log(`Cron: Found ${invoices.length} sale invoice(s) to send.`);

      for (const invoice of invoices) {
        try {
          await emailSaleInvoice(invoice);
          console.log("Sale invoice emailed:", invoice.invoiceNo);
        } catch (err) {
          console.error("Failed to send sale invoice:", invoice.invoiceNo, err);
        }
      }
    } catch (err) {
      console.error("Sale invoice cron job error:", err);
    }
  });

  console.log("Sale Invoice Cron started (runs every 24 hours at midnight).");
}