import {
  Activity,
  LayoutDashboard,
  Droplet,
  LogOut,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <aside className="w-full lg:w-64 lg:fixed lg:inset-y-0 bg-white border-b lg:border-r border-slate-200 p-5 flex flex-col">

      <div className="flex items-center gap-3 mb-8">
        <div className="bg-teal-600 p-2.5 rounded-xl">
          <Activity className="text-white" size={24} />
        </div>

        <span className="text-2xl font-bold text-teal-700">
          Sweety
        </span>
      </div>

      <nav className="flex lg:flex-col flex-wrap gap-2">

        <a
          href="/dashboard#overview"
          className="flex items-center gap-3 bg-teal-50 text-teal-700 font-medium rounded-xl px-4 py-3"
        >
          <LayoutDashboard size={20} />
          Overview
        </a>

        <a
          href="/dashboard#readings"
          className="flex items-center gap-3 text-slate-600 hover:bg-slate-100 rounded-xl px-4 py-3"
        >
          <Droplet size={20} />
          Readings
        </a>

      </nav>

      <div className="lg:mt-auto mt-8 border-t border-slate-200 pt-5">

        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 shrink-0 bg-teal-100 text-teal-700 rounded-full flex items-center justify-center font-bold">
            {user.name.charAt(0).toUpperCase()}
          </div>

          <div className="min-w-0">
            <p className="font-semibold text-sm truncate">
              {user.name}
            </p>

            <p className="text-xs text-slate-500 truncate">
              {user.email}
            </p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 text-slate-600 hover:text-red-600 w-full px-3 py-2"
        >
          <LogOut size={19} />
          Logout
        </button>

      </div>

    </aside>
  );
};

export default Sidebar;