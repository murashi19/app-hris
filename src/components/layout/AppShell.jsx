import { useState } from "react";
import {
  Bell,
  Building2,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  Gauge,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { NavLink, Outlet } from "react-router-dom";
import { toggleSidebar } from "../../app/uiSlice";
import { useAuth } from "../../features/auth/AuthProvider";
import { cx } from "../../lib/format";

const navigation = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", to: "/dashboard", icon: Gauge }],
  },
  {
    label: "People",
    items: [
      {
        label: "Employees",
        to: "/employees",
        icon: Users,
        permission: "employee.read",
      },
      {
        label: "Organization",
        to: "/organization",
        icon: Building2,
        any: ["department.read", "position.read"],
      },
    ],
  },
  {
    label: "Workforce",
    items: [
      {
        label: "Attendance",
        to: "/attendance",
        icon: ClipboardCheck,
        any: [
          "attendance.self.read",
          "attendance.team.read",
          "attendance.all.read",
        ],
      },
      {
        label: "Leave",
        to: "/leave",
        icon: CalendarDays,
        any: ["leave.self.read", "leave.team.read", "leave.all.read"],
      },
    ],
  },
  {
    label: "System",
    items: [
      {
        label: "Administration",
        to: "/admin",
        icon: ShieldCheck,
        permission: "role.manage",
      },
    ],
  },
];

export function AppShell() {
  const dispatch = useDispatch();
  const sidebarCollapsed = useSelector((state) => state.ui.sidebarCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const { user, logout, hasPermission } = useAuth();
  const canShow = (item) =>
    (!item.permission && !item.any) ||
    (item.permission && hasPermission(item.permission)) ||
    item.any?.some(hasPermission);
  const renderSidebar = (isMobile = false) => {
    const collapsed = sidebarCollapsed && !isMobile;

    return (
      <>
        <div
          className={cx(
            "flex h-16 items-center gap-3 border-b border-neutral-800",
            collapsed ? "justify-center px-3" : "px-5",
          )}
        >
          <span className="rounded-lg bg-primary-600 p-2">
            <Building2 className="size-4" />
          </span>
          {!collapsed && <span className="font-semibold">HRIS</span>}
          {isMobile && (
            <button
              className="ml-auto"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
            >
              <X className="size-5" />
            </button>
          )}
        </div>
        <nav className="flex-1 overflow-y-auto p-3">
          {navigation.map((section) => {
            const items = section.items.filter(canShow);
            return items.length ? (
              <div key={section.label} className="mb-5">
                {collapsed ? (
                  <div className="mx-2 mb-2 border-t border-neutral-800" />
                ) : (
                  <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                    {section.label}
                  </p>
                )}
                <div className="space-y-1">
                  {items.map(({ label, to, icon: Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      title={collapsed ? label : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        cx(
                          "flex items-center rounded-lg py-2.5 text-sm transition",
                          collapsed ? "justify-center px-2" : "gap-3 px-3",
                          isActive
                            ? "bg-primary-600 text-white"
                            : "text-neutral-300 hover:bg-neutral-800 hover:text-white",
                        )
                      }
                    >
                      <Icon className="size-4 shrink-0" />
                      {!collapsed && label}
                    </NavLink>
                  ))}
                </div>
              </div>
            ) : null;
          })}
        </nav>
      </>
    );
  };
  return (
    <div className="min-h-screen bg-neutral-50">
      <aside
        className={cx(
          "fixed inset-y-0 left-0 z-40 hidden flex-col bg-neutral-950 text-white transition-[width] duration-200 lg:flex",
          sidebarCollapsed ? "w-20" : "w-64",
        )}
      >
        {renderSidebar()}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
            aria-label="Close overlay"
          />
          <aside className="relative flex h-full w-72 flex-col bg-neutral-950 text-white">
            {renderSidebar(true)}
          </aside>
        </div>
      )}
      <div
        className={cx(
          "transition-[padding] duration-200",
          sidebarCollapsed ? "lg:pl-20" : "lg:pl-64",
        )}
      >
        <header className="sticky top-0 z-30 flex h-16 items-center border-b bg-white/95 px-4 backdrop-blur sm:px-6">
          <button
            className="mr-3 rounded-lg p-2 hover:bg-neutral-100 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu className="size-5" />
          </button>
          <button
            className="hidden rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 lg:inline-flex"
            onClick={() => dispatch(toggleSidebar())}
            aria-label={
              sidebarCollapsed ? "Expand navigation" : "Collapse navigation"
            }
            title={sidebarCollapsed ? "Expand navigation" : "Collapse navigation"}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="size-5" />
            ) : (
              <PanelLeftClose className="size-5" />
            )}
          </button>
          <div className="ml-auto flex items-center gap-2">
            <NavLink
              to="/notifications"
              className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100"
              aria-label="Notifications"
            >
              <Bell className="size-5" />
            </NavLink>
            <div className="relative">
              <button
                onClick={() => setProfileOpen((open) => !open)}
                className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-neutral-100"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-primary-100 font-semibold text-primary-700">
                  {user.displayName?.[0]?.toUpperCase()}
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block text-sm font-medium">
                    {user.displayName}
                  </span>
                  <span className="block text-xs text-neutral-500">
                    {user.roles?.join(", ")}
                  </span>
                </span>
                <ChevronDown className="size-4 text-neutral-400" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-lg border bg-white p-1 shadow-lg">
                  <button
                    onClick={logout}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="size-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
