import mongoose from "mongoose";
import PurchaseInvoice from "../models/PurchaseInvoice.js";
import Item from "../models/Item.js";
import Vendor from "../models/Vendor.js";
import Counter from "../models/PurchaseCounter.js";

async function getNextInvoiceNumber() {
  const counter = await Counter.findByIdAndUpdate(
    { _id: "purchase_invoice" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return counter.seq;
}

const isObjectId = (v) => mongoose.Types.ObjectId.isValid(String(v));

export async function createPurchaseInvoice(req, res) {
  try {
    const { items, discount = 0, vendorId } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "No items provided" });
    }

    if (!vendorId || !isObjectId(vendorId)) {
      return res.status(400).json({ message: "Invalid vendorId" });
    }

    const normalized = items.map((it) => ({
      itemCode: String(it.itemCode || "").trim(),
      name: String(it.name || "").trim(),
      category: String(it.category || ""),
      costPrice: Number(it.costPrice || 0),
      quantity: Number(it.quantity || 0),
    }));

    // Validate items
    for (const it of normalized) {
      if (!/^\d{5}$/.test(it.itemCode)) {
        return res.status(400).json({ message: `Invalid item code: ${it.itemCode}` });
      }
      if (!it.name) {
        return res.status(400).json({ message: `Missing name for ${it.itemCode}` });
      }
      if (!it.category) {
        return res.status(400).json({
          message: `Missing category for ${it.itemCode}`,
        });
      }
      if (it.costPrice < 0) {
        return res.status(400).json({ message: `Negative cost for ${it.itemCode}` });
      }
      if (!Number.isFinite(it.quantity) || it.quantity <= 0) {
        return res.status(400).json({ message: `Quantity must be > 0 for ${it.itemCode}` });
      }
    }

    // Check if items exist
    const wantedCodes = normalized.map((n) => n.itemCode);
    const foundItems = await Item.find({ itemCode: { $in: wantedCodes } }, { itemCode: 1 });
    const foundSet = new Set(foundItems.map((d) => d.itemCode));

    const missingCodes = wantedCodes.filter((c) => !foundSet.has(c));
    if (missingCodes.length) {
      return res.status(404).json({ message: "Some items not found", missingCodes });
    }

    // Load vendor snapshot
    const vendorDoc = await Vendor.findById(vendorId, {
      companyName: 1,
      phone: 1,
      number: 1,
      email: 1,
    }).lean();

    if (!vendorDoc) {
      return res.status(404).json({ message: "Vendor not found" });
    }

    const vendorSnapshot = {
      name: vendorDoc.companyName || "Unnamed Vendor",
      phone: vendorDoc.phone || "",
      email: vendorDoc.email || "",
    };

    // Compute totals
    const itemsWithTotals = normalized.map((it) => ({
      ...it,
      lineTotal: Number((it.costPrice * it.quantity).toFixed(2)),
    }));

    const serverSubTotal = itemsWithTotals.reduce((sum, r) => sum + r.lineTotal, 0);
    const safeDiscount = Math.max(Number(discount) || 0, 0);
    const serverGrand = Number((serverSubTotal - safeDiscount).toFixed(2));

    const nextInvoiceNo = await getNextInvoiceNumber();

    const invoice = await PurchaseInvoice.create({
      invoiceNo: nextInvoiceNo,
      vendorId,
      vendor: vendorSnapshot,
      items: itemsWithTotals,
      subTotal: serverSubTotal,
      discount: safeDiscount,
      grandTotal: serverGrand,
    });

    // Increase stock
    const stockOps = itemsWithTotals.map((it) => ({
      updateOne: {
        filter: { itemCode: it.itemCode },
        update: { $inc: { stockQuantity: it.quantity } },
      },
    }));

    await Item.bulkWrite(stockOps);

    return res.status(201).json({
      message: "Invoice saved",
      invoiceId: invoice._id,
      invoiceNo: invoice.invoiceNo,
      invoice,
    });
  } catch (err) {
    console.error("Invoice save error:", err);
    return res.status(500).json({
      message: "Server error saving invoice",
      error: err.message,
    });
  }
}

export async function listPurchaseInvoices(req, res) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const { search, dateFrom, dateTo } = req.query;
    const filter = {};

    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) {
        const from = new Date(dateFrom);
        if (!isNaN(from)) filter.createdAt.$gte = from;
      }
      if (dateTo) {
        const to = new Date(dateTo);
        if (!isNaN(to)) {
          to.setHours(23, 59, 59, 999);
          filter.createdAt.$lte = to;
        }
      }
    }

    if (search && String(search).trim() !== "") {
      const s = String(search).trim();
      const maybeNumber = Number(s);
      const orConditions = [];

      if (Number.isFinite(maybeNumber)) {
        orConditions.push({ invoiceNo: maybeNumber });
      }

      orConditions.push({
        items: {
          $elemMatch: {
            $or: [
              { itemCode: new RegExp(s, "i") },
              { name: new RegExp(s, "i") },
            ],
          },
        },
      });

      orConditions.push({ "vendor.name": new RegExp(s, "i") });

      filter.$or = orConditions;
    }

    const [items, total] = await Promise.all([
      PurchaseInvoice.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      PurchaseInvoice.countDocuments(filter),
    ]);

    return res.json({
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.error("listPurchaseInvoices error:", err);
    return res.status(500).json({
      message: "Server error",
      error: err.message,
    });
  }
}

export async function getPurchaseInvoiceById(req, res) {
  try {
    const { id } = req.params;
    if (!isObjectId(id)) {
      return res.status(400).json({ message: "Invalid invoice id" });
    }
    const invoice = await PurchaseInvoice.findById(id).lean();
    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }
    res.json(invoice);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
}

export async function deletePurchaseInvoice(req, res) {
  try {
    const { id } = req.params;
    if (!isObjectId(id)) {
      return res.status(400).json({ message: "Invalid invoice id" });
    }
    const deleted = await PurchaseInvoice.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: "Invoice not found" });
    return res.json({ message: "Invoice deleted" });
  } catch (err) {
    console.error("deletePurchaseInvoice error:", err);
    return res.status(500).json({ message: "Server error", error: err.message });
  }
}