import { useState } from "react";
import { Link, NavLink, Outlet, useParams } from "react-router-dom";

interface NavbarProps {
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

function Navbar({ setOpen }: NavbarProps) {
  return (
    <nav className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-gray-800 bg-gray-950 px-4 text-white">
      {/* Hamburger mobile */}
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="sm:hidden p-2 rounded hover:bg-neutral-700"
      >
        <svg
          className="w-6 h-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <Link to="/" className="text-lg font-semibold">Meeting Scheduler</Link>

      <div className="w-8 h-8 bg-neutral-600 rounded-full"></div>
    </nav>
  );
}

// --- SIDEBAR ---

interface SidebarProps {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  id: string | undefined;
}

function Sidebar({ open, setOpen, id }: SidebarProps) {
  const menus = [
    { name: "Dashboard", path: `/organizer/${id}/dashboard` },
    { name: "Bookings", path: `/organizer/${id}/booking` },
    { name: "Settings", path: `/organizer/${id}/settings` },
  ];

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-black/40 sm:hidden z-30"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-gray-950 text-white border-r border-gray-800 z-40 transform transition-transform
          ${open ? "translate-x-0" : "-translate-x-full"} sm:translate-x-0`}
      >
        <div className="flex h-14 items-center border-b border-gray-800 px-4 text-lg font-semibold">
          Admin
        </div>

        <ul className="mt-3">
          {menus.map((menu) => (
            <li key={menu.path}>
              <NavLink
                to={menu.path}
                className={({ isActive }) =>
                  `mx-2 mb-1 block rounded-lg px-4 py-2 ${
                    isActive ? "bg-indigo-600 text-white" : "text-gray-300 hover:bg-gray-800"
                  }`
                }
                onClick={() => setOpen(false)}
              >
                {menu.name}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="absolute bottom-0 w-full border-t border-gray-800 p-3">
          <Link to="/admin" className="block rounded-lg px-3 py-2 text-sm text-gray-300 hover:bg-gray-800" onClick={() => setOpen(false)}>
            All organizers
          </Link>
        </div>
      </aside>
    </>
  );
}

// --- LAYOUT ---

function Layout() {
  const { id } = useParams<{ id: string }>();
  const [open, setOpen] = useState<boolean>(false);

  return (
    <div className="flex h-screen bg-gray-950 text-white">
      {/* Sidebar */}
      <Sidebar open={open} setOpen={setOpen} id={id} />

      {/* Main area */}
      <div className="flex-1 flex flex-col sm:ml-64">
        <Navbar setOpen={setOpen} />

        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;
