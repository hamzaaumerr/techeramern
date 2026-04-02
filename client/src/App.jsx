import ProtectedRoute from "./Routes/ProtectedRoute.jsx";
import PublicRoute from "./Routes/PublicRoute.jsx";
import PermissionRoute from "./Routes/PermissionRoute.jsx";
import Unauthorized from "./pages/Unauthorized/Unauthorized.jsx";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Register from "./pages/Register/Register.jsx";
import Login from "./pages/Login/Login.jsx";
import Home from "./pages/Home/Home.jsx";
import AdminDashboard from "./pages/AdminDashboard/AdminDashboard.jsx";
import AssignRole from "./pages/Admin/AssignRole.jsx";
import RoleList from "./pages/Admin/RoleList.jsx";
import RoleLayout from "./pages/Admin/RoleLayout.jsx";
import EditRole from "./pages/Admin/RoleEdit.jsx";
import AddRole from "./pages/Admin/AddRole.jsx";
import UserProfile from "./pages/UserProfile/UserProfile.jsx";
import EditProfile from "./pages/UserProfile/EditProfile.jsx";
import Nav from "./components/Nav/Nav.jsx";
import { ToastContainer } from "react-toastify";
import InventoryLayout from "./pages/inventory/InventoryLayout.jsx";
import EditInventory from "./pages/inventory/EditInventory.jsx";
import ViewInventory from "./pages/inventory/ViewInventory.jsx";
import AddInventory from "./pages/inventory/AddInventory.jsx";
import PurchaseInvoice from "./pages/inventory/PurchaseInvoice.jsx";
import PurchaseInvoiceList from "./pages/inventory/PurchaseInvoiceList.jsx";
import PurchaseInvoiceView from "./pages/inventory/PurchaseInvoiceView.jsx";
import SaleInvoice from "./pages/inventory/SaleInvoice.jsx";
import SaleInvoiceList from "./pages/inventory/SaleInvoiceList.jsx";
import SaleInvoiceView from "./pages/inventory/SaleInvoiceView.jsx";
import InventoryList from "./pages/inventory/InventoryList.jsx";
import VendorLayout from "./pages/vendor/VendorLayout.jsx";
import AddVendor from "./pages/vendor/AddVendor.jsx";
import VendorList from "./pages/vendor/VendorList.jsx";
import EditVendor from "./pages/vendor/EditVendor.jsx";
import ViewVendor from "./pages/vendor/ViewVendor.jsx";
import Breadcrumbs from "./components/Breadcrumbs/Breadcrumbs.jsx";
import "react-toastify/dist/ReactToastify.css";

export default function App() {
  return (
    <Router>
      <Nav />
      <Breadcrumbs />

      <ToastContainer
        position="bottom-right"
        autoClose={4000}
        newestOnTop
        theme="colored"
      />

      <Routes>
        {/* HOME */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          }
        />

        {/* PROFILE */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <UserProfile />
            </ProtectedRoute>
          }
        />

        <Route
          path="/edit-profile"
          element={
            <ProtectedRoute>
              <EditProfile />
            </ProtectedRoute>
          }
        />

        {/* INVENTORY MODULE (RBAC) */}
        <Route
          path="/inventory"
          element={
            <ProtectedRoute>
              <PermissionRoute permission="InventoryModule">
                <InventoryLayout />
              </PermissionRoute>
            </ProtectedRoute>
          }
        >
          <Route
            path="add-inventory"
            element={
              <PermissionRoute permission="AddInventory">
                <AddInventory />
              </PermissionRoute>
            }
          />

          <Route
            path="inventory-list"
            element={
              <PermissionRoute permission="ViewInventory">
                <InventoryList />
              </PermissionRoute>
            }
          />

          <Route
            path="inventory-list/:id/edit"
            element={
              <PermissionRoute permission="EditInventory">
                <EditInventory />
              </PermissionRoute>
            }
          />

          <Route
            path="inventory-list/:id"
            element={
              <PermissionRoute permission="ViewItem">
                <ViewInventory />
              </PermissionRoute>
            }
          />

          <Route
            path="purchase-invoice"
            element={
              <PermissionRoute permission="CreatePurchaseInvoice">
                <PurchaseInvoice />
              </PermissionRoute>
            }
          />

          <Route
            path="purchase-invoices"
            element={
              <PermissionRoute permission="ViewPurchaseInvoices">
                <PurchaseInvoiceList />
              </PermissionRoute>
            }
          />

          <Route
            path="purchase-invoices/:id"
            element={
              <PermissionRoute permission="ViewPurchaseInvoice">
                <PurchaseInvoiceView />
              </PermissionRoute>
            }
          />

          <Route
            path="sale-invoice"
            element={
              <PermissionRoute permission="CreateSaleInvoice">
                <SaleInvoice />
              </PermissionRoute>
            }
          />

          <Route
            path="sale-invoices"
            element={
              <PermissionRoute permission="ViewSaleInvoices">
                <SaleInvoiceList />
              </PermissionRoute>
            }
          />

          <Route
            path="sale-invoices/:id"
            element={
              <PermissionRoute permission="ViewSaleInvoice">
                <SaleInvoiceView />
              </PermissionRoute>
            }
          />
        </Route>

        {/* VENDOR MODULE (RBAC) */}
        <Route
          path="/vendor"
          element={
            <ProtectedRoute>
              <PermissionRoute permission="VendorModule">
                <VendorLayout />
              </PermissionRoute>
            </ProtectedRoute>
          }
        >
          <Route
            path="add-vendor"
            element={
              <PermissionRoute permission="AddVendor">
                <AddVendor />
              </PermissionRoute>
            }
          />

          <Route
            path="vendor-list"
            element={
              <PermissionRoute permission="ViewVendors">
                <VendorList />
              </PermissionRoute>
            }
          />

          <Route
            path="vendor-list/:id/edit"
            element={
              <PermissionRoute permission="EditVendor">
                <EditVendor />
              </PermissionRoute>
            }
          />

          <Route
            path="vendor-list/:id"
            element={
              <PermissionRoute permission="ViewVendor">
                <ViewVendor />
              </PermissionRoute>
            }
          />
        </Route>

        {/* ROLE MODULE (RBAC) */}
        <Route
          path="/role"
          element={
            <ProtectedRoute>
              <PermissionRoute permission="RoleModule">
                <RoleLayout />
              </PermissionRoute>
            </ProtectedRoute>
          }
        >
          <Route
            path="add-role"
            element={
              <PermissionRoute permission="AddRole">
                <AddRole />
              </PermissionRoute>
            }
          />

          <Route
            path="role-list"
            element={
              <PermissionRoute permission="ViewRole">
                <RoleList />
              </PermissionRoute>
            }
          />

          <Route
            path="role-list/:id/edit"
            element={
              <PermissionRoute permission="EditRole">
                <EditRole />
              </PermissionRoute>
            }
          />

          <Route
            path="assign-role"
            element={
              <PermissionRoute permission="AssignRole">
                <AssignRole />
              </PermissionRoute>
            }
          />
        </Route>

        {/* ADMIN DASHBOARD (RBAC) */}
        <Route
          path="/admin-dashboard"
          element={
            <ProtectedRoute>
              <PermissionRoute permission="AdminDashboard">
                <AdminDashboard />
              </PermissionRoute>
            </ProtectedRoute>
          }
        />

        {/* PUBLIC ROUTES */}
        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />

        <Route
          path="/register"
          element={
            <PublicRoute>
              <Register />
            </PublicRoute>
          }
        />

        <Route path="/unauthorized" element={<Unauthorized />} />

        {/* FALLBACK */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}