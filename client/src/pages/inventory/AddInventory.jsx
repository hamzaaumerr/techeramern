import React from "react";
import { toast } from "react-toastify";
import InventoryForm, { checkItemCodeAvailable } from "./InventoryForm";
import "./AddInventory.css";
import api from "../../services/apiClient";

export default function AddInventory({ authToken }) {
  const token =
    authToken ||
    (typeof window !== "undefined" ? localStorage.getItem("token") : null);

  const initialValues = {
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

  const handleAdd = async (
    values,
    { setSubmitting, resetForm, setFieldError }
  ) => {
    try {
      if (!token) {
        toast.error("Not authorized. Please log in.");
        setSubmitting(false);
        return;
      }

      const code = (values.itemCode || "").trim();
      const available = await checkItemCodeAvailable(code, token);
      if (!available) {
        setFieldError("itemCode", "This item code already exists");
        setSubmitting(false);
        return;
      }

      const formData = new FormData();
      formData.append("itemCode", code);
      formData.append("name", values.name.trim());
      formData.append("category", values.category.trim());
      formData.append("wsPrice", values.wsPrice);
      formData.append("rtPrice", values.rtPrice);
      formData.append("costPrice", values.costPrice);
      formData.append("stockQuantity", values.stockQuantity ?? 0);

      if (values.description?.trim()) {
        formData.append("description", values.description.trim());
      }

      if (values.imageFile instanceof File) {
        formData.append("imageFile", values.imageFile);
      }

      if (values.vendorId) {
        formData.append("vendorId", values.vendorId);
      }

      await api.post(`/inventory`, formData);

      toast.success("Inventory item added successfully");
      resetForm();
    } catch (e) {
      console.error("AddInventory Error:", e);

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
        toast.error(e.response?.data?.message || "Failed to add inventory item");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="addinventory-card">
      <h3 className="addinventory-title">Add Inventory</h3>
      <p className="addinventory-subtitle">
        Enter item details and save to inventory
      </p>

      <InventoryForm
        initialValues={initialValues}
        onSubmit={handleAdd}
        submitLabel="Save Item"
        validateOnChange={false}
        token={token}
      />
    </div>
  );
}