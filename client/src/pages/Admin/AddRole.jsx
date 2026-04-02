import React from "react";
import { toast } from "react-toastify";
import RoleForm from "./RoleForm.jsx";
import api from "../../services/apiClient";
import "./AddRole.css";

export default function AddRole() {
  const initialValues = {
    roleName: "",
    description: "",
    roleMap: {},
  };

  const handleAdd = async (values, { setSubmitting, resetForm }) => {
    try {
      await api.post("/roles", values);

      toast.success("Role created successfully!");

      resetForm();
    } catch (e) {
      toast.error(
        e.response?.data?.message || "Failed to create role"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="addinventory-card">
      <h3 className="addinventory-title">Add Role</h3>
      <p className="addinventory-subtitle">
        Create a role and configure permissions
      </p>

      <RoleForm
        initialValues={initialValues}
        onSubmit={handleAdd}
        submitLabel="Save Role"
        validateOnChange={false}
      />
    </div>
  );
}