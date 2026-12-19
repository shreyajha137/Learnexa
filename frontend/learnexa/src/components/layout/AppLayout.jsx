import React, { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const navigation = [
  { name: "Dashboard", path: "/dashboard", icon: "🏠" },
  { name: "Documents", path: "/documents", icon: "📚" },
  { name: "Flashcards", path: "/flashcards", icon: "🗂️" },
  { name: "Quizzes", path: "/quizzes", icon: "📝" },
  { name: "Profile", path: "/profile", icon: "👤" },
];

const AppLayout = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const sidebar = (
    <>
      <div className="px-6 py-5 border-b border-gray-200">
        <Link to="/dashboard" className="text-2xl font-bold text-indigo-600">
          Learnexa
        </Link>
        <p className="text-xs text-gray-500 mt-1">AI Learning Assistant</p>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-2">
        {navigation.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                isActive
                  ? "bg-indigo-50 text-indigo-600 font-semibold"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              }`
            }
          >
            <span>{item.icon}</span>
            <span>{item.name}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-gray-200">
        {user && (
          <div className="mb-3 px-3">
            <p className="text-sm font-semibold text-gray-900 truncate">
              {user.username}
            </p>
            <p className="text-xs text-gray-500 truncate">{user.email}</p>
          </div>
        )}

        <button
          onClick={handleLogout}
          className="w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition text-left"
        >
          🚪 Logout
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-gray-50 md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 bg-white border-r border-gray-200 flex-col sticky top-0 h-screen">
        {sidebar}
      </aside>

      {/* Mobile top bar */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between bg-white border-b border-gray-200 px-4 py-3">
        <Link to="/dashboard" className="text-xl font-bold text-indigo-600">
          Learnexa
        </Link>
        <button
          aria-label="Open menu"
          onClick={() => setMenuOpen(true)}
          className="p-2 rounded-lg hover:bg-gray-100 text-xl leading-none"
        >
          ☰
        </button>
      </header>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="relative w-64 bg-white flex flex-col h-full shadow-xl">
            {sidebar}
          </aside>
        </div>
      )}

      <main className="flex-1 min-w-0">
        <Outlet />
      </main>
    </div>
  );
};

export default AppLayout;
