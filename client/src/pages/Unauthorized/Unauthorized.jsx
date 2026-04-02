import "./Unauthorized.css";

export default function Unauthorized() {
  return (
    <div className="unauthorized-page">
      <div className="unauthorized-card">
        <h1>Access Denied</h1>
        <p>You do not have permission to access this page.</p>
      </div>
    </div>
  );
}