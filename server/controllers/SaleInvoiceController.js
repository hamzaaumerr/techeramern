import mongoose from "mongoose";
import SaleInvoice from "../models/SaleInvoice.js";
import Item from "../models/Item.js";
import Counter from "../models/SaleCounter.js";

//  GENERATE NEXT SALE INVOICE NO
async function getNextSaleInvoiceNumber() {
  const counter = await Counter.findByIdAndUpdate(
    { _id: "sale_invoice" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return counter?.seq ?? 1;
}

// Helper
const isObjectId = (v) => mongoose.Types.ObjectId.isValid(String(v));

// CREATE SALE INVOICE
export async function createSaleInvoice(req, res) {
  try {
    const { items, customerName = "", customerPhone = "", discount = 0 } = req.body;

    // Must contain items
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "No items provided" });
    }

    // Normalize
    const normalized = items.map((it) => ({
      itemCode: String(it.itemCode || "").trim(),
      name: String(it.name || "").trim(),
      category: String(it.category || "").trim(),
      salePrice: Number(it.salePrice || 0),
      quantity: Number(it.quantity || 0),
    }));

    // Validate each item
    for (const it of normalized) {
      if (!/^\d{5}$/.test(it.itemCode)) {
        return res.status(400).json({ message: `Invalid item code: ${it.itemCode}` });
      }
      if (!it.name) {
        return res.status(400).json({ message: `Missing name for ${it.itemCode}` });
      }
      if (!it.category) {
        return res.status(400).json({ message: `Missing category for ${it.itemCode}` });
      }
      if (it.salePrice < 0) {
        return res.status(400).json({ message: `Negative sale price for ${it.itemCode}` });
      }
      if (!Number.isFinite(it.quantity) || it.quantity <= 0) {
        return res.status(400).json({
          message: `Quantity must be > 0 for ${it.itemCode}`,
        });
      }
    }

    // Check item existence + stock
    const wantedCodes = normalized.map((n) => n.itemCode);
    const foundItems = await Item.find(
      { itemCode: { $in: wantedCodes } },
      { itemCode: 1, stockQuantity: 1 }
    );

    const stockMap = {};
    foundItems.forEach((d) => (stockMap[d.itemCode] = d.stockQuantity));

    const missingCodes = wantedCodes.filter((c) => !(c in stockMap));
    if (missingCodes.length) {
      return res.status(404).json({
        message: "Some items not found",
        missingCodes,
      });
    }

    const insufficient = normalized.filter(
      (it) => stockMap[it.itemCode] < it.quantity
    );
    if (insufficient.length > 0) {
      return res.status(400).json({
        message: "Insufficient stock",
        details: insufficient,
      });
    }

    // Compute totals
    const itemsWithTotals = normalized.map((n) => ({
      ...n,
      lineTotal: Number((n.salePrice * n.quantity).toFixed(2)),
    }));

    const subTotal = itemsWithTotals.reduce((sum, r) => sum + r.lineTotal, 0);
    const safeDiscount = Math.max(Number(discount) || 0, 0);
    const grandTotal = Number((subTotal - safeDiscount).toFixed(2));

    // Generate invoice number
    const invoiceNo = await getNextSaleInvoiceNumber();

    const actor = req.user?.email || req.user?.id || "system";

    // Create invoice
    const invoice = await SaleInvoice.create({
      invoiceNo,
      customerName,
      customerPhone,
      items: itemsWithTotals,
      subTotal,
      discount: safeDiscount,
      grandTotal,
      createdBy: actor,
    });

    // Reduce stock
    await Item.bulkWrite(
      itemsWithTotals.map((it) => ({
        updateOne: {
          filter: { itemCode: it.itemCode },
          update: { $inc: { stockQuantity: -it.quantity } },
        },
      }))
    );

    return res.status(201).json({
      message: "Sale invoice saved",
      invoiceId: invoice._id,
      invoiceNo,
      invoice,
    });
  } catch (err) {
    console.error("Sale invoice save error:", err);
    return res.status(500).json({
      message: "Server error saving sale invoice",
      error: err.message,
    });
  }
}

// LIST SALE INVOICES
export async function listSaleInvoices(req, res) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const { search, dateFrom, dateTo } = req.query;
    const filter = {};

    // Date filter
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) {
        const to = new Date(dateTo);
        to.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = to;
      }
    }

    // Search
    if (search && search.trim() !== "") {
      const s = search.trim();
      const maybeNumber = Number(s);

      const or = [];

      if (Number.isFinite(maybeNumber)) or.push({ invoiceNo: maybeNumber });

      or.push({
        items: {
          $elemMatch: {
            $or: [
              { itemCode: new RegExp(s, "i") },
              { name: new RegExp(s, "i") },
            ],
          },
        },
      });

      or.push({ customerName: new RegExp(s, "i") });
      or.push({ customerPhone: new RegExp(s, "i") });

      filter.$or = or;
    }

    const [items, total] = await Promise.all([
      SaleInvoice.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      SaleInvoice.countDocuments(filter),
    ]);

    return res.json({
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.error("listSaleInvoices error:", err);
    return res.status(500).json({
      message: "Server error",
      error: err.message,
    });
  }
}

// GET SALE INVOICE BY ID
export async function getSaleInvoiceById(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(String(id))) {
      return res.status(400).json({ message: "Invalid invoice ID" });
    }

    const invoice = await SaleInvoice.findById(id).lean();
    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    res.json(invoice);
  } catch (err) {
    console.error("getSaleInvoiceById error:", err);
    return res.status(500).json({
      message: "Server error",
      error: err.message,
    });
  }
}

// DELETE SALE INVOICE
export async function deleteSaleInvoice(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(String(id))) {
      return res.status(400).json({ message: "Invalid invoice ID" });
    }

    const deleted = await SaleInvoice.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    return res.json({ message: "Invoice deleted" });
  } catch (err) {
    console.error("deleteSaleInvoice error:", err);
    return res.status(500).json({
      message: "Server error",
      error: err.message,
    });
  }
}