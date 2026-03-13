import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import InventoryForm, { checkItemCodeAvailable } from "./InventoryForm";
import api from "../../services/apiClient";
import "./AddInventory.css";

export default function EditInventory({ authToken }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const token =
    authToken ||
    (typeof window !== "undefined" ? localStorage.getItem("token") : null);

  const [loading, setLoading] = useState(true);
  const [serverItem, setServerItem] = useState(null);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const res = await api.get(`/inventory/${id}`);
        if (!mounted) return;
        setServerItem(res.data);
      } catch (e) {
        console.error("Load item failed:", e);
        toast.error("Failed to load item");
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [id]);

  const extractVendorId = (doc) => {
    if (!doc || doc.vendorId == null) return "";
    if (typeof doc.vendorId === "object" && doc.vendorId !== null) {
      return doc.vendorId._id || "";
    }
    return String(doc.vendorId || "");
  };

  const initialValues = useMemo(() => {
    if (!serverItem) {
      return {
        itemCode: "",
        name: "",
        category: "",
        wsPrice: "",
        rtPrice: "",
        costPrice: "",
        stockQuantity: "",
        description: "",
        imageFile: null,
        vendorId: "",
      };
    }

    return {
      itemCode: serverItem.itemCode ?? "",
      name: serverItem.name ?? "",
      category: serverItem.category ?? "",
      wsPrice: String(serverItem.wsPrice ?? ""),
      rtPrice: String(serverItem.rtPrice ?? ""),
      costPrice: String(serverItem.costPrice ?? ""),
      stockQuantity: String(serverItem.stockQuantity ?? ""),
      description: serverItem.description ?? "",
      imageFile: null,
      vendorId: extractVendorId(serverItem),
    };
  }, [serverItem]);

  const handleUpdate = async (values, { setSubmitting, setFieldError }) => {
    try {
      if (!token) {
        toast.error("Not authorized. Please log in.");
        setSubmitting(false);
        return;
      }

      const originalCode = serverItem?.itemCode || "";
      const newCode = (values.itemCode || "").trim();

      if (newCode !== originalCode) {
        const available = await checkItemCodeAvailable(newCode, token);
        if (!available) {
          setFieldError("itemCode", "This item code already exists");
          setSubmitting(false);
          return;
        }
      }

      // Build FormData
      const formData = new FormData();
      formData.append("itemCode", newCode);
      formData.append("name", values.name.trim());
      formData.append("category", values.category.trim());
      formData.append("wsPrice", values.wsPrice);
      formData.append("rtPrice", values.rtPrice);
      formData.append("costPrice", values.costPrice);
      formData.append("stockQuantity", values.stockQuantity);

      if (values.description?.trim()) {
        formData.append("description", values.description.trim());
      } else {
        formData.append("description", "");
      }

      if (values.vendorId) {
        formData.append("vendorId", values.vendorId);
      } else {
        formData.append("vendorId", "");
      }

      if (values.imageFile instanceof File) {
        formData.append("imageFile", values.imageFile);
      }

      await api.put(`/inventory/${id}`, formData);

      toast.success("Inventory updated successfully");
      navigate("/inventory/inventory-list");
    } catch (e) {
      console.error("Update Error:", e);

      if (e.response?.status === 409) {
        setFieldError(
          "itemCode",
          e.response?.data?.message || "Item code already exists"
        );
      } else if (e.response?.status === 400) {
        toast.error(e.response?.data?.message || "Validation failed");
      } else if (e.response?.status === 401 || e.response?.status === 403) {
        toast.error("Not authorized. Admin access required.");
      } else {
        toast.error(
          e.response?.data?.message || "Failed to update inventory item"
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <h3 className="text-center mt-4">Loading...</h3>;
  }

  if (!serverItem) {
    return <h3 className="text-center mt-4">Item not found</h3>;
  }

  return (
    <div className="addinventory-page">
      <div className="addinventory-card">
        <h3 className="addinventory-title">Edit Inventory</h3>
        <p className="addinventory-subtitle">
          Update item details and save changes
        </p>

        <InventoryForm
          initialValues={initialValues}
          onSubmit={handleUpdate}
          submitLabel="Update Item"
          enableReinitialize
          validateOnChange={false}
          token={token}
          existingImage={serverItem?.image}
        />
      </div>
    </div>
  );
}