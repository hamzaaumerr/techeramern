import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import AdminRoute from "./Routes/AdminRoute.jsx";
import ProtectedRoute from "./Routes/ProtectedRoute.jsx";
import PublicRoute from "./Routes/PublicRoute.jsx";
import Register from "./pages/Register/Register.jsx";
import Login from "./pages/Login/Login.jsx";
import Home from "./pages/Home/Home.jsx";
import AdminDashboard from "./pages/AdminDashboard/AdminDashboard.jsx";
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
import Breadcrumbs from "./components/Breadcrumbs/Breadcrumbs.jsx"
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
        {/* Home */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          }
        />

        {/* User Profile */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <UserProfile />
            </ProtectedRoute>
          }
        />

        {/* Edit Profile */}
        <Route
          path="/edit-profile"
          element={
            <ProtectedRoute>
              <EditProfile />
            </ProtectedRoute>
          }
        />

        {/* ADMIN: INVENTORY (Nested) */}
        <Route
          path="/inventory"
          element={
            <ProtectedRoute>
              <AdminRoute>
                <InventoryLayout />
              </AdminRoute>
            </ProtectedRoute>
          }
        >
          <Route path="add-inventory" element={<AddInventory />} />
          <Route path="inventory-list" element={<InventoryList />} />
          <Route path="purchase-invoice" element={<PurchaseInvoice />} />
          <Route path="purchase-invoices" element={<PurchaseInvoiceList />} />
          <Route path="purchase-invoices/:id" element={<PurchaseInvoiceView />} />
          <Route path="sale-invoice" element={<SaleInvoice />} />
          <Route path="sale-invoices" element={<SaleInvoiceList />} />
          <Route path="sale-invoices/:id" element={<SaleInvoiceView />} />
          <Route path="inventory-list/:id/edit" element={<EditInventory />} />
          <Route path="inventory-list/:id" element={<ViewInventory />} />
        </Route>

        {/* ADMIN: VENDOR (Nested) */}
        <Route
          path="/vendor"
          element={
            <ProtectedRoute>
              <AdminRoute>
                <VendorLayout />
              </AdminRoute>
            </ProtectedRoute>
          }
        >
          <Route path="add-vendor" element={<AddVendor />} />
          <Route path="vendor-list" element={<VendorList />} />
          <Route path="vendor-list/:id/edit" element={<EditVendor />} />
          <Route path="vendor-list/:id" element={<ViewVendor />} />
        </Route>

        {/* Admin Dashboard */}
        <Route
          path="/admin-dashboard"
          element={
            <ProtectedRoute>
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            </ProtectedRoute>
          }
        />

        {/* Public */}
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

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}