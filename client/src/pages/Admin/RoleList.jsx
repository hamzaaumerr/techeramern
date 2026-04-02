import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { FiEdit2, FiTrash2 } from "react-icons/fi";
import api from "../../services/apiClient";
import usePaginatedList from "../../hooks/usePaginatedList";
import SearchInput from "../../components/listing/SearchInput";
import PerPageSelector from "../../components/listing/PerPageSelector";
import {
  Table,
  THead,
  TBody,
  TRow,
  TH,
  TCell,
} from "../../components/listing/Table";
import LoadingRow from "../../components/listing/LoadingRow";
import EmptyRow from "../../components/listing/EmptyRow";
import ActionButton from "../../components/listing/ActionButton";
import RefreshButton from "../../components/listing/RefreshButton";
import PaginationBar from "../../components/listing/PaginationBar";
import { confirmToast } from "../../components/listing/confirmToast";
import "./RoleList.css";

const ALL_PERMISSIONS = {
  InventoryModule: "Inventory Module Access",
  AddInventory: "Add Inventory",
  EditInventory: "Edit Inventory",
  ViewInventory: "View Inventory",
  ViewItem: "View Item",
  VendorModule: "Vendor Module Access",
  AddVendor: "Add Vendor",
  EditVendor: "Edit Vendor",
  ViewVendors: "View Vendors",
  ViewVendor: "View Vendor",
  CreatePurchaseInvoice: "Create Purchase Invoice",
  ViewPurchaseInvoices: "Purchase Invoice List",
  ViewPurchaseInvoice: "View Purchase Invoice",
  CreateSaleInvoice: "Create Sale Invoice",
  ViewSaleInvoices: "Sale Invoice List",
  ViewSaleInvoice: "View Sale Invoice",
  RoleModule: "Role Module Access",
  AddRole: "Add Role",
  ViewRole: "View Role",
  EditRole: "Edit Role",
  AssignRole: "Assign Role",
  AdminDashboard: "Admin Dashboard Access",
};

export default function RoleList() {
  const {
    items: roles,
    total,
    page,
    setPage,
    limit,
    setLimit,
    filters,
    setFilter,
    loading,
    totalPages,
    reload,
  } = usePaginatedList({
    url: "/roles",
    initialPage: 1,
    initialLimit: 10,
    initialFilters: { q: "" },
  });

  const handleRefresh = async () => {
    await reload();
    toast.success("Roles refreshed", { autoClose: 1000 });
  };

  const handleDelete = (id) => {
    confirmToast({
      title: "Delete this Role?",
      message: "This action cannot be undone.",
      onConfirm: async () => {
        try {
          await api.delete(`/roles/${id}`);
          await reload();
          toast.success("Role deleted", { autoClose: 1200 });
        } catch (err) {
          toast.error(err.response?.data?.message || "Failed to delete role");
        }
      },
    });
  };

  return (
    <div className="inventorylist-card">
      {/* Header */}
      <div className="inventorylist-header">
        <div>
          <h3 className="inventorylist-title">Roles List</h3>
          <p className="inventorylist-subtitle">
            Manage system roles and permissions
          </p>
        </div>

        <div className="inventorylist-header-actions">
          <div className="inventorylist-search">
            <SearchInput
              value={filters.q || ""}
              onChange={(v) => {
                setFilter("q", v);
                setPage(1);
              }}
              placeholder="Search roles..."
            />
          </div>

          <RefreshButton loading={loading} onClick={handleRefresh} />
        </div>
      </div>

      {/* Total + Per page */}
      <div className="inventorylist-actions">
        <div className="inventorylist-total">
          <strong>Total:</strong> {total}
        </div>

        <div className="inventorylist-perpage">
          <PerPageSelector
            value={limit}
            onChange={(n) => {
              setLimit(n);
              setPage(1);
            }}
          />
        </div>
      </div>

      {/* Table */}
      <Table>
        <THead>
          <TRow>
            <TH>Role Name</TH>
            <TH>Description</TH>
            <TH>Permissions</TH>
            <TH style={{ width: 150 }}>Actions</TH>
          </TRow>
        </THead>

        <TBody>
          {loading ? (
            <LoadingRow colSpan={4} />
          ) : roles.length === 0 ? (
            <EmptyRow colSpan={4} text="No roles found." />
          ) : (
            roles.map((role) => (
              <TRow key={role._id}>
                <TCell>{role.roleName}</TCell>
                <TCell>{role.description || "No description"}</TCell>

                <TCell>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 6,
                      maxWidth: 350,
                    }}
                  >
                    {Object.entries(role.roleMap || {})
                      .filter(([_, enabled]) => enabled)
                      .map(([key]) => (
                        <span
                          key={key}
                          style={{
                            background: "#eef2ff",
                            padding: "4px 8px",
                            borderRadius: 6,
                            fontSize: 12,
                          }}
                        >
                          {ALL_PERMISSIONS[key]}
                        </span>
                      ))}

                    {Object.keys(role.roleMap || {}).length === 0 && (
                      <span>No Permissions</span>
                    )}
                  </div>
                </TCell>

                <TCell>
                  <div className="actions icons">
                    <ActionButton title="Edit" variant="warn">
                      <Link to={`${role._id}/edit`}>
                        <FiEdit2 size={18} />
                      </Link>
                    </ActionButton>

                    <ActionButton
                      title="Delete"
                      variant="danger"
                      onClick={() => handleDelete(role._id)}
                    >
                      <FiTrash2 size={18} />
                    </ActionButton>
                  </div>
                </TCell>
              </TRow>
            ))
          )}
        </TBody>
      </Table>

      {/* Pagination */}
      <PaginationBar
        page={page}
        totalPages={totalPages}
        loading={loading}
        onPrev={() => setPage((p) => Math.max(1, p - 1))}
        onNext={() => setPage((p) => Math.min(totalPages, p + 1))}
      />
    </div>
  );
}