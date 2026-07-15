import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-brand font-display text-sm font-bold text-white">
            IT
          </span>
          <span className="font-display text-lg font-semibold tracking-tight">
            Intern Task Tracker
          </span>
        </Link>

        {user && (
          <div className="flex items-center gap-5">
            <NotificationBell />
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight">{user.name}</p>
              <p className="font-mono text-xs uppercase tracking-wide text-ink/50">
                {user.role}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="focus-ring rounded-md border border-border px-3 py-1.5 text-sm font-medium text-ink/70 transition hover:border-danger hover:text-danger"
            >
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
