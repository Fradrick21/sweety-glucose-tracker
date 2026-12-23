import { Activity, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50">

      <header className="bg-white border-b border-slate-200 p-5 flex items-center justify-between">

        <div className="flex items-center gap-2 text-teal-700">
          <Activity size={28} />
          <span className="text-2xl font-bold">
            Sweety
          </span>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-slate-600 hover:text-red-600"
        >
          <LogOut size={18} />
          Logout
        </button>

      </header>

      <main className="max-w-6xl mx-auto p-6">

        <h1 className="text-3xl font-bold">
          Welcome, {user.name}!
        </h1>

        <p className="text-slate-500 mt-2">
          Manage and monitor your daily glucose readings.
        </p>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 mt-8">
          <p className="text-teal-700 font-semibold">
            Authentication successful.
          </p>

          <p className="text-slate-500 mt-2">
            Logged in as {user.email}
          </p>
        </div>

      </main>
    </div>
  );
};

export default Dashboard;