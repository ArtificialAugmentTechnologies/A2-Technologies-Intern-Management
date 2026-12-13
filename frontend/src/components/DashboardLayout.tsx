import { useState } from "react";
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
  Settings,
  HelpCircle,
  ClipboardCheck,
  ListPlus,
  GraduationCap,
  ArrowUpRight,
  BookOpenCheck,
  FolderKanban,
} from "lucide-react";

import logoVideo from "../assets/A2 logo.mp4";
import axios from "axios";
import BASE_URL from "./constant";
import { logoutUser } from "./store/userSlice";

const DashboardLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);

  const dispatch = useDispatch();

  const navigate = useNavigate();

  const user = useSelector((state: any) => state?.user?.user);

  const userName = user?.fullName || user?.name || "Manivass";

  const userRole = user?.role || "intern";

  const userEmail = user?.email || "";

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
    <div className="min-h-screen bg-[#F6F3EC] text-[#1B1934]">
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
              <p className="text-xs text-start text-slate-400">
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
          <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[2px] text-white/40">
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

        {/* Sidebar Bottom Card */}
        <div className="p-4">
          <div className="relative overflow-hidden rounded-2xl bg-white/10 p-4">
            <div className="absolute -right-5 -top-5 h-20 w-20 rounded-full bg-[#FF5F2E]/20 blur-xl" />

            <div className="relative">
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF5F2E]">
                <GraduationCap size={19} />
              </div>

              <p className="text-sm font-semibold text-white">Keep Growing!</p>

              <p className="mt-1 text-xs leading-5 text-white/50">
                Learn, build and achieve your career goals.
              </p>
            </div>
          </div>

          <p className="mt-5 text-center text-[10px] text-white/30">
            © 2026 A2 Technologies
          </p>
        </div>
      </aside>

      {/* Main Layout */}
      <div className="min-h-screen lg:ml-[270px]">
        {/* Navbar */}
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-[#1B1934]/5 bg-white px-4 shadow-sm sm:px-6 lg:px-8">
          {/* Left */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-[#1B1934]/10 p-2.5 text-[#1B1934] transition hover:bg-[#F6F3EC] lg:hidden"
            >
              <Menu size={21} />
            </button>

            <div>
              <p className="text-sm font-bold text-[#1B1934]">
                Welcome back, {userName.split(" ")[0]}!
              </p>

              <p className="hidden text-xs text-[#8D899D] sm:block">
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
                  setNotificationOpen(!notificationOpen);
                  setProfileOpen(false);
                }}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#1B1934]/10 text-[#1B1934] transition hover:bg-[#F6F3EC]"
              >
                <Bell size={19} />

                <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-[#FF5F2E]" />
              </button>

              {notificationOpen && (
                <div className="absolute right-0 top-14 z-50 w-[290px] rounded-2xl border border-[#1B1934]/10 bg-white p-4 shadow-xl">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-[#1B1934]">Notifications</h3>

                    <span className="rounded-full bg-[#FF5F2E]/10 px-2 py-1 text-[10px] font-semibold text-[#FF5F2E]">
                      New
                    </span>
                  </div>

                  <div className="mt-4 rounded-xl bg-[#F6F3EC] p-3">
                    <p className="text-sm font-semibold text-[#1B1934]">
                      Welcome to A2 Technologies
                    </p>
                    <p className="mt-1 text-xs leading-5 text-[#8D899D]">
                      Your workspace is ready. Start exploring your learning
                      portal.
                    </p>
                  </div>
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
                className="flex items-center gap-3 rounded-xl p-1.5 transition hover:bg-[#F6F3EC]"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B1934] text-sm font-bold text-white">
                  {initials}
                </div>

                <div className="hidden text-left sm:block">
                  <p className="max-w-[130px] truncate text-sm font-bold text-[#1B1934]">
                    {userName}
                  </p>

                  <p className="text-[11px] capitalize text-[#8D899D]">
                    {userRole}
                  </p>
                </div>

                <ChevronDown
                  size={16}
                  className="hidden text-[#8D899D] sm:block"
                />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-14 z-50 w-[230px] overflow-hidden rounded-2xl border border-[#1B1934]/10 bg-white shadow-xl">
                  <div className="border-b border-[#1B1934]/10 p-4">
                    <p className="truncate text-sm font-bold text-[#1B1934]">
                      {userName}
                    </p>

                    <p className="mt-1 truncate text-xs text-[#8D899D]">
                      {userEmail}
                    </p>
                  </div>

                  <div className="p-2">
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        navigate("/profile");
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[#1B1934] transition hover:bg-[#F6F3EC]"
                    >
                      <UserRound size={17} />
                      My Profile
                    </button>

                    <div className="my-2 border-t border-[#1B1934]/10" />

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
