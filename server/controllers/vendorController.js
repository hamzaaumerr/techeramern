import Vendor from "../models/Vendor.js";

// CHECK Vendor ID availability
export const checkVendorId = async (req, res) => {
  try {
    const vendorId = (req.query.vendorId || "").trim();
    if (!vendorId) return res.status(400).json({ message: "Missing vendorId" });

    const exists = await Vendor.findOne({ vendorId }).lean();
    return res.json({ available: !exists });
  } catch (err) {
    console.error("checkVendorId error:", err);
    return res.status(500).json({ message: "Failed to check vendor ID" });
  }
};

// LIST Vendors
export const listVendors = async (req, res) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;

    const filter = {};

    if (q) {
      const rx = new RegExp(q.trim(), "i");
      filter.$or = [
        { vendorId: rx },
        { name: rx },
        { companyName: rx },
        { email: rx },
        { phone: rx },
        { city: rx },
        { country: rx },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [items, total] = await Promise.all([
      Vendor.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Vendor.countDocuments(filter),
    ]);

    return res.json({ items, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    console.error("listVendors error:", err);
    return res.status(500).json({ message: "Failed to fetch vendors" });
  }
};

// GET one vendor
export const getVendor = async (req, res) => {
  try {
    const doc = await Vendor.findById(req.params.id).lean();
    if (!doc) return res.status(404).json({ message: "Not found" });
    return res.json(doc);
  } catch (err) {
    console.error("getVendor error:", err);
    return res.status(500).json({ message: "Failed to fetch vendor" });
  }
};

// CREATE Vendor
export const createVendor = async (req, res) => {
  try {
    const {
      vendorId,
      name,
      companyName,
      email,
      phone,
      address,
      city,
      country,
      contactPerson,
      status,
    } = req.body;

    if (!vendorId || !name)
      return res.status(400).json({ message: "Vendor ID and Name are required" });

    const exists = await Vendor.findOne({ vendorId: vendorId.trim() }).lean();
    if (exists)
      return res.status(409).json({ message: "Vendor ID already exists" });

    const actor = req.user?.email || req.user?.id || "system";

    const doc = await Vendor.create({
      vendorId: vendorId.trim(),
      name: name.trim(),
      companyName: companyName?.trim(),
      email: email?.trim(),
      phone: phone?.trim(),
      address: address?.trim(),
      city: city?.trim(),
      country: country?.trim(),
      contactPerson: contactPerson?.trim(),
      status: status || "active",
      createdBy: actor,
      updatedBy: actor,
    });

    return res.status(201).json(doc);
  } catch (err) {
    console.error("createVendor error:", err);
    return res.status(500).json({ message: "Failed to create vendor" });
  }
};

// UPDATE Vendor (PATCH)
export const updateVendor = async (req, res) => {
  try {
    const allowed = [
      "vendorId",
      "name",
      "companyName",
      "email",
      "phone",
      "address",
      "city",
      "country",
      "contactPerson",
      "status",
    ];

    const update = {};
    for (const key of allowed) {
      if (key in req.body) update[key] = req.body[key]?.trim?.() || req.body[key];
    }

    // unique vendorId check
    if (update.vendorId) {
      const exists = await Vendor.findOne({
        vendorId: update.vendorId.trim(),
        _id: { $ne: req.params.id },
      });
      if (exists)
        return res.status(409).json({ message: "Vendor ID already exists" });
    }

    update.updatedBy = req.user?.email || req.user?.id || "system";

    const doc = await Vendor.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });

    if (!doc) return res.status(404).json({ message: "Not found" });

    return res.json(doc);
  } catch (err) {
    console.error("updateVendor error:", err);
    return res.status(500).json({ message: "Failed to update vendor" });
  }
};

// DELETE Vendor
export const deleteVendor = async (req, res) => {
  try {
    const doc = await Vendor.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: "Not found" });

    return res.json({ ok: true });
  } catch (err) {
    console.error("deleteVendor error:", err);
    return res.status(500).json({ message: "Failed to delete vendor" });
  }
};