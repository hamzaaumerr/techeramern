import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import "./Nav.css";
import { toast } from "react-toastify";
import { useEffect, useRef, useState } from "react";

export default function Nav() {
  const { pathname } = useLocation();
  const { isAuthenticated, user, roleMap, logout } = useAuth();
  const navigate = useNavigate();

  const [openInventory, setOpenInventory] = useState(false);
  const [openVendor, setOpenVendor] = useState(false);
  const [openAccount, setOpenAccount] = useState(false);
  const [openRoles, setOpenRoles] = useState(false);

  const inventoryRef = useRef(null);
  const vendorRef = useRef(null);
  const accountRef = useRef(null);
  const roleRef = useRef(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (inventoryRef.current && !inventoryRef.current.contains(e.target)) {
        setOpenInventory(false);
      }
      if (vendorRef.current && !vendorRef.current.contains(e.target)) {
        setOpenVendor(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setOpenAccount(false);
      }
      if (roleRef.current && !roleRef.current.contains(e.target)) {
        setOpenRoles(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    setOpenInventory(false);
    setOpenVendor(false);
    setOpenAccount(false);
    setOpenRoles(false);
  }, [pathname]);

  const handleLogout = () => {
    toast.info(
      ({ closeToast }) => (
        <div>
          <strong>Are you sure you want to logout?</strong>
          <div style={{ marginTop: "8px", display: "flex", gap: "8px" }}>
            <button
              onClick={() => {
                closeToast();
                logout();
                toast.success("Logged out successfully.", { autoClose: 1500 });
                navigate("/login", { replace: true });
              }}
              style={{
                padding: "6px 10px",
                backgroundColor: "#d9534f",
                color: "#fff",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
              }}
            >
              Logout
            </button>

            <button
              onClick={closeToast}
              style={{
                padding: "6px 10px",
                backgroundColor: "#6c757d",
                color: "#fff",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      ),
      { autoClose: false }
    );
  };

  const inventoryActive = pathname.startsWith("/inventory");
  const vendorActive = pathname.startsWith("/vendor");
  const roleActive = pathname.startsWith("/role");

  const getInitials = () => {
    const first = (user?.firstName || "").trim();
    const last = (user?.lastName || "").trim();
    if (first || last) {
      return ((first[0] || "") + (last[0] || "")).toUpperCase();
    }
    const email = (user?.email || "").trim();
    return email ? email.substring(0, 2).toUpperCase() : "U";
  };

  const avatarUrl = user?.profileImage || null;

  return (
    <header className="nav">
      <div className="nav-inner">
        {/* Brand */}
        <Link
          className="brand nav-link"
          to={!isAuthenticated ? "/login" : "/"}
          style={{ padding: 0, background: "transparent" }}
        >
          TechEra
        </Link>

        {/* NAV LINKS */}
        <div className="links">
          {!isAuthenticated ? (
            <>
              <NavLink
                to="/login"
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                Login
              </NavLink>

              <NavLink
                to="/register"
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                Register
              </NavLink>
            </>
          ) : (
            <>
              {/* Home */}
              <NavLink
                to="/"
                end
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                Home
              </NavLink>

              {/* ADMIN DASHBOARD (RBAC) */}
              {roleMap?.AdminDashboard && (
                <NavLink
                  to="/admin-dashboard"
                  end
                  className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                >
                  Dashboard
                </NavLink>
              )}

              {/* ROLE MANAGEMENT DROPDOWN */}
              {roleMap?.RoleModule && (
                <div
                  className={`dropdown ${roleActive ? "active" : ""}`}
                  ref={roleRef}
                  onMouseEnter={() => setOpenRoles(true)}
                  onMouseLeave={() => setOpenRoles(false)}
                >
                  <button
                    className="nav-link dropdown-toggle"
                    onClick={() => setOpenRoles((o) => !o)}
                  >
                    Roles
                    <span className={`chevron ${openRoles ? "up" : "down"}`} />
                  </button>

                  <div className={`dropdown-menu ${openRoles ? "show" : ""}`}>
                    {roleMap?.AddRole && (
                      <NavLink to="/role/add-role" className="dropdown-item">
                        Add Role
                      </NavLink>
                    )}

                    {roleMap?.ViewRole && (
                      <NavLink to="/role/role-list" className="dropdown-item">
                        Role List
                      </NavLink>
                    )}

                    {roleMap?.AssignRole && (
                      <NavLink to="/role/assign-role" className="dropdown-item">
                        Assign Role
                      </NavLink>
                    )}
                  </div>
                </div>
              )}

              {/* INVENTORY DROPDOWN (RBAC) */}
              {roleMap?.InventoryModule && (
                <div
                  className={`dropdown ${inventoryActive ? "active" : ""}`}
                  ref={inventoryRef}
                  onMouseEnter={() => setOpenInventory(true)}
                  onMouseLeave={() => setOpenInventory(false)}
                >
                  <button
                    className="nav-link dropdown-toggle"
                    aria-haspopup="true"
                    aria-expanded={openInventory}
                    onClick={() => setOpenInventory((o) => !o)}
                  >
                    Inventory
                    <span className={`chevron ${openInventory ? "up" : "down"}`} />
                  </button>

                  <div className={`dropdown-menu ${openInventory ? "show" : ""}`} role="menu">
                    {roleMap?.AddInventory && (
                      <NavLink
                        to="/inventory/add-inventory"
                        className={({ isActive }) =>
                          `dropdown-item ${isActive ? "active" : ""}`
                        }
                      >
                        Add Inventory
                      </NavLink>
                    )}

                    {roleMap?.ViewInventory && (
                      <NavLink
                        to="/inventory/inventory-list"
                        className={({ isActive }) =>
                          `dropdown-item ${isActive ? "active" : ""}`
                        }
                      >
                        Inventory List
                      </NavLink>
                    )}

                    {roleMap?.CreatePurchaseInvoice && (
                      <NavLink
                        to="/inventory/purchase-invoice"
                        className={({ isActive }) =>
                          `dropdown-item ${isActive ? "active" : ""}`
                        }
                      >
                        Purchase Invoice
                      </NavLink>
                    )}

                    {roleMap?.ViewPurchaseInvoices && (
                      <NavLink
                        to="/inventory/purchase-invoices"
                        className={({ isActive }) =>
                          `dropdown-item ${isActive ? "active" : ""}`
                        }
                      >
                        Purchase Invoice List
                      </NavLink>
                    )}

                    {roleMap?.CreateSaleInvoice && (
                      <NavLink
                        to="/inventory/sale-invoice"
                        className={({ isActive }) =>
                          `dropdown-item ${isActive ? "active" : ""}`
                        }
                      >
                        Sale Invoice
                      </NavLink>
                    )}

                    {roleMap?.ViewSaleInvoices && (
                      <NavLink
                        to="/inventory/sale-invoices"
                        className={({ isActive }) =>
                          `dropdown-item ${isActive ? "active" : ""}`
                        }
                      >
                        Sale Invoice List
                      </NavLink>
                    )}
                  </div>
                </div>
              )}

              {/* VENDOR DROPDOWN (RBAC) */}
              {roleMap?.VendorModule && (
                <div
                  className={`dropdown ${vendorActive ? "active" : ""}`}
                  ref={vendorRef}
                  onMouseEnter={() => setOpenVendor(true)}
                  onMouseLeave={() => setOpenVendor(false)}
                >
                  <button
                    className="nav-link dropdown-toggle"
                    aria-haspopup="true"
                    aria-expanded={openVendor}
                    onClick={() => setOpenVendor((o) => !o)}
                  >
                    Vendor
                    <span className={`chevron ${openVendor ? "up" : "down"}`} />
                  </button>

                  <div className={`dropdown-menu ${openVendor ? "show" : ""}`} role="menu">
                    {roleMap?.AddVendor && (
                      <NavLink
                        to="/vendor/add-vendor"
                        className={({ isActive }) =>
                          `dropdown-item ${isActive ? "active" : ""}`
                        }
                      >
                        Add Vendor
                      </NavLink>
                    )}

                    {roleMap?.ViewVendors && (
                      <NavLink
                        to="/vendor/vendor-list"
                        className={({ isActive }) =>
                          `dropdown-item ${isActive ? "active" : ""}`
                        }
                      >
                        Vendor List
                      </NavLink>
                    )}
                  </div>
                </div>
              )}

              {/* ACCOUNT DROPDOWN */}
              <div
                className={`dropdown account ${openAccount ? "open" : ""}`}
                ref={accountRef}
                onMouseEnter={() => setOpenAccount(true)}
                onMouseLeave={() => setOpenAccount(false)}
              >
                <button
                  className="avatar-btn"
                  aria-label="User menu"
                  aria-haspopup="true"
                  aria-expanded={openAccount}
                  onClick={() => setOpenAccount((o) => !o)}
                >
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="user avatar"
                      className="avatar-img"
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <span className="avatar-fallback">{getInitials()}</span>
                  )}
                </button>

                <div className={`dropdown-menu right ${openAccount ? "show" : ""}`} role="menu">
                  <NavLink
                    to="/profile"
                    className={({ isActive }) => `dropdown-item ${isActive ? "active" : ""}`}
                  >
                    Profile
                  </NavLink>

                  <NavLink
                    to="/edit-profile"
                    className={({ isActive }) => `dropdown-item ${isActive ? "active" : ""}`}
                  >
                    Edit Profile
                  </NavLink>

                  <span
                    className="dropdown-item danger logout-text"
                    role="button"
                    onClick={handleLogout}
                  >
                    Logout
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}