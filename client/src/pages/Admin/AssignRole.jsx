import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import api from "../../services/apiClient";
import "./AssignRole.css";

export default function UserRoleAssignment() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);

  const [selectedUser, setSelectedUser] = useState("");
  const [selectedRole, setSelectedRole] = useState("");

  useEffect(() => {
    loadUsers();
    loadRoles();
  }, []);

  const loadUsers = async () => {
    try {
      const res = await api.get("/users");

      setUsers(res.data || []);
    } catch {
      toast.error("Failed to load users");
    }
  };

  const loadRoles = async () => {
    try {
      const res = await api.get("/roles");
      setRoles(res.data || []);
    } catch {
      toast.error("Failed to load roles");
    }
  };

  const assignRole = async () => {
    if (!selectedUser || !selectedRole) {
      return toast.error("Select both user & role");
    }

    try {
      await api.post("/roles/assign", {
        userId: selectedUser,
        roleId: selectedRole,
      });

      toast.success("Role assigned successfully!");

      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to assign");
    }
  };

  return (
    <div className="user-role-page">

      {/* ASSIGN ROLE SECTION */}
      <div className="user-role-box">
        <h3>Assign Role To User</h3>

        <select
          value={selectedUser}
          onChange={(e) => setSelectedUser(e.target.value)}
        >
          <option value="">Select User</option>
          {users.map((u) => (
            <option key={u._id} value={u._id}>
              {u.firstName} {u.lastName} ({u.email})
            </option>
          ))}
        </select>

        <select
          value={selectedRole}
          onChange={(e) => setSelectedRole(e.target.value)}
        >
          <option value="">Select Role</option>
          {roles.map((r) => (
            <option key={r._id} value={r._id}>
              {r.roleName}
            </option>
          ))}
        </select>

        <button onClick={assignRole}>Assign Role</button>
      </div>

      {/* USER LIST WITH ROLES */}
      <div className="user-list-box">
        <h3>Users & Their Roles</h3>

        <table className="user-role-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Assigned Role</th>
            </tr>
          </thead>

          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td>
                  {u.firstName} {u.lastName}
                </td>
                <td>{u.email}</td>
                <td>
                  {u.roleId ? (
                    u.roleId.roleName
                  ) : (
                    <span style={{ color: "gray" }}>No Role Assigned</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}