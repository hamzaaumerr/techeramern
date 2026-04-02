import React, { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import RoleForm from "./RoleForm.jsx";
import api from "../../services/apiClient";
import "./AddRole.css";

export default function RoleEdit() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [serverRole, setServerRole] = useState(null);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const res = await api.get(`/roles/${id}`);
        if (!mounted) return;
        setServerRole(res.data);
      } catch (e) {
        toast.error("Failed to load role");
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [id]);

  const initialValues = useMemo(() => {
    if (!serverRole) {
      return {
        roleName: "",
        description: "",
        roleMap: {},
      };
    }

    return {
      roleName: serverRole.roleName || "",
      description: serverRole.description || "",
      roleMap: serverRole.roleMap || {},
    };
  }, [serverRole]);

  const handleUpdate = async (values, { setSubmitting }) => {
    try {
      await api.put(`/roles/${id}`, values);

      toast.success("Role updated successfully");
      navigate("/role/role-list");
    } catch (e) {
      toast.error(
        e.response?.data?.message || "Failed to update role"
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <h3 className="text-center mt-4">Loading...</h3>;
  if (!serverRole) return <h3 className="text-center mt-4">Role not found</h3>;

  return (
    <div className="addinventory-page">
      <div className="addinventory-card">
        <h3 className="addinventory-title">Edit Role</h3>
        <p className="addinventory-subtitle">
          Update role details and permissions
        </p>

        <RoleForm
          initialValues={initialValues}
          onSubmit={handleUpdate}
          submitLabel="Update Role"
          enableReinitialize
          validateOnChange={false}
        />
      </div>
    </div>
  );
}