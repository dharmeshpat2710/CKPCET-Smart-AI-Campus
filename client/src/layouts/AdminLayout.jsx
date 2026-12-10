import DashboardLayout from "./DashboardLayout";
import adminMenu from "../data/adminMenu";

function AdminLayout() {
  let displayName = "Prof. S. R. Joshi";
  try {
    const storedUser = JSON.parse(localStorage.getItem("user") || "null");
    if (storedUser?.name) displayName = storedUser.name;
  } catch (e) {}

  return (
    <DashboardLayout
      title="CKPCET"
      userName={displayName}
      menu={adminMenu}
      role="admin"
    />
  );
}

export default AdminLayout;