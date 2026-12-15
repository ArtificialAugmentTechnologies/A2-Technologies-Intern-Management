import { useCallback, useEffect, useState, useLayoutEffect } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  LayoutDashboard,
  UserRound,
  BookOpen,
  Users,
  Bell,
  ChevronDown,
  Menu,
  FolderPlus,
  X,
  LogOut,
  ClipboardCheck,
  ListPlus,
  ArrowUpRight,
  BookOpenCheck,
  FolderKanban,
  FileText,
  Moon,
  Sun,
} from "lucide-react";

import logoVideo from "../assets/A2 logo.mp4";
import axios from "axios";
import BASE_URL, { SUBMISSION_REVIEWED_EVENT } from "./constant";
import { logoutUser } from "./store/userSlice";
import A2Text from "./A2Text";
import { setTheme, useTheme } from "./theme";

interface AdminNotification {
  id: string;
  type: "learning" | "project";
  internName: string;
  title: string;
  detail: string;
  submittedAt: string | null;
  link: string;
}

const NOTIFICATION_REFRESH_MS = 60_000;

const formatWhen = (value: string | null) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

const DashboardLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);

  const dispatch = useDispatch();

  const navigate = useNavigate();

  const user = useSelector((state: any) => state?.user?.user);

  const userName = user?.fullName || user?.name || "Manivass";

  const userRole = user?.role || "intern";

  // The dark colours are in index.css. The login page always stays light.
  const theme = useTheme();

  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    return () => document.documentElement.classList.remove("dark");
  }, [theme]);

  const userEmail = user?.email || "";

  // ADMIN NOTIFICATIONS: interns who handed in learning or project work
  const isAdmin = userRole === "admin";
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [internCount, setInternCount] = useState(0);
  const [notificationError, setNotificationError] = useState(false);

  const loadNotifications = useCallback(async () => {
    if (!isAdmin) return;

    try {
      const res = await axios.get(`${BASE_URL}/getAdminNotifications`, {
        withCredentials: true,
      });
      setNotifications(res.data.notifications);
      setInternCount(res.data.internCount);
      setNotificationError(false);
    } catch (error) {
      console.error("Notifications Error:", error);
      setNotificationError(true);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, NOTIFICATION_REFRESH_MS);
    // Sent by the review pages after work is approved or sent back.
    window.addEventListener(SUBMISSION_REVIEWED_EVENT, loadNotifications);

    return () => {
      clearInterval(timer);
      window.removeEventListener(SUBMISSION_REVIEWED_EVENT, loadNotifications);
    };
  }, [loadNotifications]);

  const initials = userName
    .split(" ")
    .filter(Boolean)
    .map((word: string) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const menuItems = [
    {
      title: "My Profile",
      path: "/profile",
      icon: UserRound,
      roles: ["intern", "employee"],
    },
    {
      title: "Dashboard",
      path: "/admin-dashboard",
      icon: LayoutDashboard,
      roles: ["admin"],
    },
    {
      title: "Manage Interns",
      path: "/manage-interns",
      icon: Users,
      roles: ["admin"],
    },
    {
      title: "Attendance",
      path: "/generate-attendence",
      icon: ClipboardCheck,
      roles: ["admin"],
    },
    {
      title: "Manage Learning",
      path: "/manage-learning",
      icon: BookOpen,
      roles: ["admin", "hr"],
    },
    {
      title: "Manage Projects",
      path: "/manage-project",
      icon: FolderKanban,
      roles: ["admin"],
    },
    {
      title: "Add Task",
      path: "/add-task",
      icon: ListPlus,
      roles: ["admin"],
    },
    {
      title: "Assign Project",
      path: "/assign-project",
      icon: FolderPlus,
      roles: ["admin"],
    },
    {
      title: "Mock Interview",
      path: "/mock-interview",
      icon: BookOpenCheck,
      roles: ["admin"],
    },
    {
      title: "Progress Reports",
      path: "/progress-reports",
      icon: FileText,
      roles: ["admin"],
    },
    {
      title: "Learning",
      path: "/learning",
      icon: BookOpen,
      roles: ["intern", "employee"],
    },
    {
      title: "project",
      path: "/project",
      icon: Users,
      roles: ["intern", "employee"],
    },
    {
      title: "Attendance",
      path: "attendance",
      icon: ClipboardCheck,
      roles: ["intern", "employee"],
    },
    {
      title: "My Report",
      path: "/my-report",
      icon: FileText,
      roles: ["intern", "employee"],
    },
  ];

  const visibleMenuItems = menuItems.filter((item) =>
    item.roles.includes(userRole),
  );

  const handleLogout = async () => {
    setProfileOpen(false);

    try {
      await axios.post(`${BASE_URL}/logout`, {}, { withCredentials: true });
    } catch (error) {
      console.error("Logout Error:", error);
    } finally {
      dispatch(logoutUser());
      navigate("/login", { replace: true });
    }
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-surface text-ink">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#1B1934]/50 backdrop-blur-sm lg:hidden"
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed left-0 top-0 z-50 flex h-screen w-[270px]
          flex-col bg-[#1B1934] text-white
          transition-transform duration-300
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
        `}
      >
        {/* Logo */}
        <div className="flex h-[76px] items-center justify-between border-b border-white/10 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FF5F2E]">
              <video
                autoPlay
                loop
                muted
                playsInline
                className="w-34 h-34 object-contain block"
              >
                <source src={logoVideo} type="video/mp4" />
              </video>
            </div>

            <div className="flex flex-col  w-fit">
              <h1 className="text-white text-xl font-semibold tracking-tight">
                A
                <span className="text-orange-500 text-sm align-super font-bold">
                  2
                </span>
                <span className="ml-1">Technologies</span>
              </h1>
              <p className="text-xs text-start text-[#C9C6D8]">
                Intern Management Portal
              </p>
            </div>
          </div>

          <button
            onClick={closeSidebar}
            className="rounded-lg p-2 text-white/60 hover:bg-white/10 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-4 py-7">
          <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[2px] text-[#C9C6D8]">
            Workspace
          </p>

          <nav className="grid grid-cols-1 gap-1">
            {visibleMenuItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/dashboard"}
                  onClick={closeSidebar}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? "bg-[#FF5F2E] text-white shadow-lg shadow-[#FF5F2E]/20"
                        : "text-white/65 hover:bg-white/10 hover:text-white"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon size={19} strokeWidth={isActive ? 2.5 : 2} />

                      <span>{item.title}</span>

                      {isActive && (
                        <ArrowUpRight size={16} className="ml-auto" />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="border-t border-white/10 p-4">
          <p className="text-center text-[10px] text-[#C9C6D8]">
            <A2Text text="© Created by A2 Technologies" />
          </p>
        </div>
      </aside>

      {/* Main Layout */}
      <div className="min-h-screen lg:ml-[270px]">
        {/* Navbar */}
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-ink/5 bg-surface px-4 shadow-sm sm:px-6 lg:px-8">
          {/* Left */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-ink/10 p-2.5 text-ink transition hover:bg-card lg:hidden"
            >
              <Menu size={21} />
            </button>

            <div>
              <p className="text-sm font-bold text-ink">
                <A2Text text={`Welcome back, ${userName.split(" ")[0]}!`} />
              </p>

              <p className="hidden text-xs text-gray-500 sm:block">
                Here's what's happening in your workspace.
              </p>
            </div>
          </div>

          {/* Right */}
          <div className="flex items-center gap-3">
            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  if (!notificationOpen) loadNotifications();
                  setNotificationOpen(!notificationOpen);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-ink/10 text-ink transition hover:bg-card"
              >
                <Bell size={19} />

                {isAdmin && internCount > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-[#FF5F2E] px-1 text-[10px] font-bold text-white">
                    {internCount > 99 ? "99+" : internCount}
                  </span>
                )}
              </button>

              {notificationOpen && (
                <div className="fixed inset-x-4 top-[84px] z-50 sm:absolute sm:inset-x-auto sm:right-0 sm:top-14 sm:w-[340px] rounded-2xl border border-ink/10 bg-card p-4 shadow-xl">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-ink">Notifications</h3>

                    {isAdmin && internCount > 0 && (
                      <span className="rounded-full bg-orange-50 px-2 py-1 text-[11px] font-bold text-orange-700">
                        {internCount} {internCount === 1 ? "intern" : "interns"}{" "}
                        submitted
                      </span>
                    )}
                  </div>

                  {!isAdmin ? (
                    <div className="mt-4 rounded-xl bg-surface p-3">
                      <p className="text-sm font-semibold text-ink">
                        <A2Text text="Welcome to A2 Technologies" />
                      </p>
                      <p className="mt-1 text-xs leading-5 text-gray-500">
                        Your workspace is ready. Start exploring your learning
                        portal.
                      </p>
                    </div>
                  ) : notifications.length === 0 ? (
                    <p className="mt-4 rounded-xl bg-surface p-3 text-sm text-gray-500">
                      {notificationError
                        ? "Unable to load notifications."
                        : "No new submissions to review."}
                    </p>
                  ) : (
                    <div className="mt-3 max-h-[380px] space-y-2 overflow-y-auto">
                      {notifications.map((item) => {
                        const Icon =
                          item.type === "learning" ? BookOpen : FolderKanban;

                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              setNotificationOpen(false);
                              navigate(item.link);
                            }}
                            className="flex w-full items-start gap-3 rounded-xl border border-orange-200 bg-orange-50 p-3 text-left transition hover:border-[#FF5F2E]"
                          >
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy text-white">
                              <Icon size={15} />
                            </span>

                            <span className="min-w-0 flex-1">
                              <span className="block text-sm text-ink">
                                <b>{item.internName}</b>{" "}
                                submitted{" "}
                                {item.type === "learning"
                                  ? "learning"
                                  : "a project task"}
                              </span>
                              <span className="mt-0.5 block truncate text-xs text-gray-500">
                                {item.title} · {item.detail}
                              </span>
                              <span className="mt-1 flex items-center justify-between gap-2 text-[11px]">
                                <span className="text-gray-500">
                                  {formatWhen(item.submittedAt)}
                                </span>
                                <span className="font-bold text-orange-700">
                                  Needs review
                                </span>
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Profile */}
            <div className="relative">
              <button
                onClick={() => {
                  setProfileOpen(!profileOpen);
                  setNotificationOpen(false);
                }}
                className="flex items-center gap-3 rounded-xl p-1.5 transition hover:bg-card"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy text-sm font-bold text-white">
                  {initials}
                </div>

                <div className="hidden text-left sm:block">
                  <p className="max-w-[130px] truncate text-sm font-bold text-ink">
                    <A2Text text={userName} />
                  </p>

                  <p className="text-[11px] capitalize text-gray-500">
                    {userRole}
                  </p>
                </div>

                <ChevronDown
                  size={16}
                  className="hidden text-gray-500 sm:block"
                />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-14 z-50 w-[230px] overflow-hidden rounded-2xl border border-ink/10 bg-card shadow-xl">
                  <div className="border-b border-ink/10 p-4">
                    <p className="truncate text-sm font-bold text-ink">
                      <A2Text text={userName} />
                    </p>

                    <p className="mt-1 truncate text-xs text-gray-500">
                      {userEmail}
                    </p>
                  </div>

                  <div className="p-2">
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        navigate("/profile");
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ink transition hover:bg-surface"
                    >
                      <UserRound size={17} />
                      My Profile
                    </button>

                    <button
                      onClick={() =>
                        setTheme(theme === "dark" ? "light" : "dark")
                      }
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ink transition hover:bg-surface"
                    >
                      {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
                      {theme === "dark" ? "Light theme" : "Dark theme"}
                    </button>

                    <div className="my-2 border-t border-ink/10" />

                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-500 transition hover:bg-red-50"
                    >
                      <LogOut size={17} />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="min-h-[calc(100vh-76px)] p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
