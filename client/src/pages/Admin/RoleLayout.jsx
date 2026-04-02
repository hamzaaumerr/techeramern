import { Outlet } from "react-router-dom";

export default function RoleLayout() {
  return (
    <div>
      {/* <h2>Role Panel</h2> */}
      <Outlet />
    </div>
  );
}