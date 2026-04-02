import mongoose from "mongoose";
import path from "path";
import slugify from "slugify";
import InventoryItem from "../models/Item.js";
import Vendor from "../models/Vendor.js";
import { supabase } from "../config/supabaseClient.js";

const BUCKET = process.env.SUPABASE_BUCKET || "inventory-images";

function buildImagePath(itemCode, name, originalname) {
  const ext = path.extname(originalname || "").toLowerCase() || ".jpg";
  const safeName = slugify(name || "item", { lower: true, strict: true });
  const ts = Date.now();
  return `${itemCode}/${ts}_${safeName}${ext}`;
}

async function uploadToSupabase(file, storagePath) {
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, file.buffer, {
      contentType: file.mimetype,
      upsert: true,
    });

  if (error) throw new Error(`Supabase upload failed: ${error.message}`);

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(storagePath);
  return { publicUrl: data.publicUrl, storagePath };
}

async function removeFromSupabase(storagePath) {
  if (!storagePath) return;
  const { error } = await supabase.storage.from(BUCKET).remove([storagePath]);
  if (error) console.warn("Supabase remove warning:", error.message);
}

export const getInventoryList = async (req, res) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (q) {
      const rx = new RegExp(q.trim(), "i");
      filter.$or = [{ name: rx }, { itemCode: rx }, { category: rx }];
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [items, total] = await Promise.all([
      InventoryItem.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .select(
          "itemCode name category wsPrice rtPrice costPrice stockQuantity image vendorId createdAt"
        ),
      InventoryItem.countDocuments(filter),
    ]);

    res.json({ items, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch inventory" });
  }
};

export const getInventoryLowStock = async (req, res) => {
  try {
    const threshold = Math.max(0, Number(req.query.threshold) || 5);
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
    const skip = (page - 1) * limit;
    const q = String(req.query.q || "").trim();

    const filter = { stockQuantity: { $lt: threshold } };

    if (q) {
      const rx = new RegExp(q, "i");
      filter.$or = [{ name: rx }, { itemCode: rx }, { category: rx }];
    }

    const [items, total] = await Promise.all([
      InventoryItem.find(filter)
        .sort({ stockQuantity: 1, itemCode: 1 })
        .skip(skip)
        .limit(limit)
        .select(
          "itemCode name category wsPrice rtPrice costPrice stockQuantity image vendorId createdAt"
        )
        .lean(),
      InventoryItem.countDocuments(filter),
    ]);

    return res.json({
      items,
      total,
      page: Number(page),
      limit: Number(limit),
      pages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.error("low-stock error:", err);
    res.status(500).json({ message: "Failed to fetch low-stock items" });
  }
};

export const getInventoryItem = async (req, res) => {
  try {
    const doc = await InventoryItem.findById(req.params.id)
      .populate({
        path: "vendorId",
        select: "companyName",
        options: { lean: true },
      })
      .lean();

    if (!doc) return res.status(404).json({ message: "Not found" });

    res.json(doc);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch item" });
  }
};

export const getInventoryByCode = async (req, res) => {
  try {
    const code = (req.params.itemCode || "").trim();
    if (!code) return res.status(400).json({ message: "Missing itemCode" });

    const item = await InventoryItem.findOne({ itemCode: code })
      .select(
        "itemCode name category wsPrice rtPrice costPrice stockQuantity image vendorId"
      )
      .lean();

    if (!item) return res.status(404).json({ message: "Item not found" });

    res.json(item);
  } catch (err) {
    console.error("by-code error:", err);
    res.status(500).json({ message: "Failed to fetch item by code" });
  }
};

export const checkItemCode = async (req, res) => {
  try {
    const code = (req.query.code || "").trim();
    if (!code) return res.status(400).json({ message: "Missing code" });

    const exists = await InventoryItem.findOne({ itemCode: code }).lean();
    res.json({ available: !exists });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to check item code" });
  }
};

export const createInventoryItem = async (req, res) => {
  try {
    const {
      itemCode,
      name,
      category,
      wsPrice,
      rtPrice,
      costPrice,
      stockQuantity,
      description,
      vendorId,
    } = req.body;

    const code = String(itemCode || "").trim();
    if (!code) return res.status(400).json({ message: "Item code is required" });

    const exists = await InventoryItem.findOne({ itemCode: code });
    if (exists) return res.status(409).json({ message: "Item code already exists" });

    const ws = Number(wsPrice);
    const rt = Number(rtPrice);
    const cost = Number(costPrice);
    if (!(rt >= ws && ws >= cost)) {
      return res.status(400).json({
        message: "Price rule: retail ≥ wholesale ≥ cost",
      });
    }

    const vendorDoc = await Vendor.findById(vendorId);
    if (!vendorDoc) return res.status(404).json({ message: "Vendor not found" });

    let image = null;
    let imagePath = null;

    if (req.file) {
      const storagePath = buildImagePath(code, name, req.file.originalname);
      const uploaded = await uploadToSupabase(req.file, storagePath);
      image = uploaded.publicUrl;
      imagePath = uploaded.storagePath;
    }

    const actor = req.user?.email || req.user?.id || "system";

    const doc = await InventoryItem.create({
      itemCode: code,
      name,
      category,
      wsPrice: ws,
      rtPrice: rt,
      costPrice: cost,
      stockQuantity: Number(stockQuantity ?? 0),
      description: String(description || "").trim(),
      vendorId,
      image,
      imagePath,
      createdBy: actor,
      updatedBy: actor,
    });

    return res.status(201).json(doc);
  } catch (err) {
    console.error("Create inventory error:", err);
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};

export const updateInventoryItem = async (req, res) => {
  try {
    const allowed = [
      "itemCode",
      "name",
      "category",
      "wsPrice",
      "rtPrice",
      "costPrice",
      "stockQuantity",
      "description",
      "vendorId",
    ];

    const current = await InventoryItem.findById(req.params.id);
    if (!current) return res.status(404).json({ message: "Not found" });

    const update = {};

    for (const key of allowed) {
      if (key in req.body) update[key] = req.body[key];
    }

    if (update.itemCode) {
      const newCode = String(update.itemCode || "").trim();
      const exists = await InventoryItem.findOne({
        itemCode: newCode,
        _id: { $ne: req.params.id },
      });

      if (exists)
        return res.status(409).json({ message: "Item code already exists" });

      update.itemCode = newCode;
    }

    if ("vendorId" in update) {
      const vid = update.vendorId;
      if (!mongoose.Types.ObjectId.isValid(vid))
        return res.status(400).json({ message: "Invalid vendorId" });

      const exists = await Vendor.findById(vid);
      if (!exists) return res.status(404).json({ message: "Vendor not found" });
    }

    const ws = Number(update.wsPrice ?? current.wsPrice);
    const rt = Number(update.rtPrice ?? current.rtPrice);
    const cost = Number(update.costPrice ?? current.costPrice);
    if (!(rt >= ws && ws >= cost)) {
      return res.status(400).json({ message: "Price rule: retail ≥ wholesale ≥ cost" });
    }

    if (req.file) {
      const effectiveCode = update.itemCode || current.itemCode;
      const effectiveName = update.name || current.name;
      const storagePath = buildImagePath(
        effectiveCode,
        effectiveName,
        req.file.originalname
      );

      const uploaded = await uploadToSupabase(req.file, storagePath);
      update.image = uploaded.publicUrl;
      update.imagePath = uploaded.storagePath;

      if (current.imagePath && current.imagePath !== update.imagePath) {
        await removeFromSupabase(current.imagePath);
      }
    }

    update.updatedBy = req.user?.email || req.user?.id || "system";

    const doc = await InventoryItem.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });

    res.json(doc);
  } catch (err) {
    console.error("Update inventory error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

export const deleteInventoryItem = async (req, res) => {
  try {
    const doc = await InventoryItem.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: "Not found" });

    if (doc.imagePath) await removeFromSupabase(doc.imagePath);

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete inventory item" });
  }
};