import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import BackButton from "./BackButton";
import { getDomainName } from "./internOptions";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import BASE_URL from "./constant";
import { logoutUser } from "./store/userSlice";

import {
  Users,
  BriefcaseBusiness,
  CalendarDays,
  CalendarCheck,
  Search,
  ArrowLeft,
  Eye,
  Mail,
  Phone,
  GraduationCap,
  UserRound,
  Code2,
  FileText,
  ClipboardCheck,
  FolderKanban,
  Sparkles,
  ChevronRight,
  CheckCircle2,
  TrendingUp,
  XCircle,
  BookOpen,
  Clock3,
  ExternalLink,
  ListTodo,
  MessageSquare,
  RefreshCw,
} from "lucide-react";

// ==========================================
// TYPES
// ==========================================

type Category = "fulltime" | "45days" | "15days" | "4days";

type TaskStatus = "Completed" | "Pending" | "Rejected";

interface Task {
  title: string;
  status: TaskStatus;
  submittedAt: string | null;
  submissionStatus?: string;
  feedback: string;
}

interface Project {
  title: string;
  description: string;
  technologies: string[];
  githubUrl: string;
  status: string;
  feedback: string;
  tasks: {
    title: string;
    status: TaskStatus;
  }[];
}

interface Intern {
  _id: string;
  name: string;
  internId: string;
  email: string;
  phone: string;
  profilePhoto: string;
  category: Category | null;
  status: string;
  isActive: boolean;
  joiningDate: string;
  college: string;
  degree: string;
  department: string;
  graduationYear: number | null;
  domain: string;
  cgpa: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  internshipStart: string;
  internshipEnd: string;
  duration: string;
  mentor: string;
  skills: string[];
  projects: string[];
  attendance: {
    present: number;
    absent: number;
    percentage: number;
  };
  learning: {
    completed: number;
    total: number;
    percentage: number;
    status: string;
    submittedAll: boolean;
  };
  learningDays: {
    day: number;
    topic: string;
    status: "Completed" | "Pending";
  }[];
  tasks: Task[];
  projectDetails: Project[];
  documents: string[];
}

// ==========================================
// DASHBOARD API TYPES (GET /getDashboardStats)
// ==========================================

type CategoryFilter = "overall" | Category;

interface TaskBreakdown {
  total: number;
  verified?: number;
  completed?: number;
  submitted?: number;
  awaitingReview: number;
  changesRequested: number;
  notSubmitted: number;
}

interface ProjectSummary {
  _id: string;
  projectName: string;
  technologies: string[];
  startDate: string | null;
  endDate: string | null;
  interns: number;
  totalTasks: number;
  completedTasks: number;
  status: string;
  progress: number;
}

interface DashboardStats {
  category: CategoryFilter;
  categories: { id: Category; title: string; count: number }[];
  overview: {
    totalInterns: number;
    activeInterns: number;
    inactiveAccounts: number;
  };
  learning: {
    totalInterns: number;
    enrolled: number;
    notEnrolled: number;
    currentlyLearning: number;
    completed: number;
    submittedWork: number;
    yetToSubmit: number;
    averageProgress: number;
    tasks: TaskBreakdown;
  };
  projects: {
    totalAssigned: number;
    inProgress: number;
    completed: number;
    submitted: number;
    awaitingReview: number;
    pendingSubmission: number;
    tasks: TaskBreakdown;
    list: ProjectSummary[];
  };
  interns: Intern[];
}

const formatDate = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// ==========================================
// CATEGORY CONFIG
// ==========================================

const categories = [
  {
    id: "fulltime" as Category,
    title: "Full Time Interns",
    icon: BriefcaseBusiness,
    color: "text-orange-500",
    bg: "bg-orange-50",
  },
  {
    id: "45days" as Category,
    title: "45 Days Internship",
    icon: CalendarDays,
    color: "text-blue-600",
    bg: "bg-blue-50",
  },
  {
    id: "15days" as Category,
    title: "15 Days Internship",
    icon: CalendarCheck,
    color: "text-emerald-700",
    bg: "bg-emerald-50",
  },
  {
    id: "4days" as Category,
    title: "4 Days Internship",
    icon: Clock3,
    color: "text-[#1B1934]",
    bg: "bg-[#F0EFF4]",
  },
];

// ==========================================
// PROFILE TABS
// ==========================================

const tabs = [
  { id: "overview", label: "Overview", icon: UserRound },
  { id: "education", label: "Education", icon: GraduationCap },
  { id: "internship", label: "Internship", icon: BriefcaseBusiness },
  { id: "documents", label: "Documents", icon: FileText },
  { id: "attendance", label: "Attendance", icon: ClipboardCheck },
];

// ==========================================
// REUSABLE COMPONENTS
// ==========================================

const DetailCard = ({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  icon?: LucideIcon;
}) => (
  <div className="bg-[#F8F7F3] border border-[#E3E1EA] rounded-xl p-4">
    <div className="flex items-center gap-2 mb-2">
      {Icon && <Icon size={15} className="text-orange-500" />}
      <p className="text-xs font-medium text-gray-500">{label}</p>
    </div>
    <p className="text-sm font-bold text-[#1B1934] break-words">
      {value === "" || value == null ? "Not provided" : value}
    </p>
  </div>
);

const ProgressBar = ({
  value,
  color = "bg-orange-500",
}: {
  value: number;
  color?: string;
}) => (
  <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
    <div
      className={`h-full ${color} rounded-full transition-all duration-500`}
      style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
    />
  </div>
);

const StatusBadge = ({ status }: { status: string }) => {
  const styles: Record<string, string> = {
    Completed: "bg-emerald-50 text-emerald-700 border-emerald-100",
    Pending: "bg-amber-50 text-amber-700 border-amber-100",
    Rejected: "bg-red-50 text-red-600 border-red-100",
    "In Progress": "bg-blue-50 text-blue-600 border-blue-100",
    Learning: "bg-blue-50 text-blue-600 border-blue-100",
    Submitted: "bg-[#F0EFF4] text-[#1B1934] border-[#C9C6D8]",
    "Awaiting Review": "bg-[#F0EFF4] text-[#1B1934] border-[#C9C6D8]",
    "Changes Requested": "bg-red-50 text-red-600 border-red-100",
    Active: "bg-emerald-50 text-emerald-700 border-emerald-100",
  };

  return (
    <span
      className={`inline-flex items-center px-3 py-1.5 rounded-lg border text-xs font-bold ${
        styles[status] || "bg-gray-50 text-gray-500 border-gray-100"
      }`}
    >
      {status}
    </span>
  );
};

const StatTile = ({
  label,
  value,
  hint,
  icon: Icon,
  color,
}: {
  label: string;
  value: number;
  hint: string;
  icon: LucideIcon;
  color: string;
}) => (
  <div className="bg-[#F8F7F3] border border-[#E3E1EA] rounded-xl p-4">
    <div className="flex items-center justify-between">
      <p className="text-xs font-bold text-gray-500">{label}</p>
      <Icon size={16} className={color} />
    </div>
    <p className={`text-2xl font-bold mt-3 ${color}`}>{value}</p>
    <p className="text-xs text-gray-400 mt-1">{hint}</p>
  </div>
);

// ==========================================
// COMPONENT
// ==========================================

const AdminDashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [selectedCategory, setSelectedCategory] = useState<Category | null>(
    null,
  );
  const [selectedIntern, setSelectedIntern] = useState<Intern | null>(null);
  const [selectedProgressIntern, setSelectedProgressIntern] =
    useState<Intern | null>(null);

  const [activeTab, setActiveTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [expandedOverviewProgress, setExpandedOverviewProgress] = useState<
    "learning" | "tasks" | null
  >(null);
  const [progressTab, setProgressTab] = useState<
    "learning" | "tasks" | "projects"
  >("learning");

  // ========================================
  // DASHBOARD DATA (live from the database)
  // ========================================

  const [categoryFilter, setCategoryFilter] =
    useState<CategoryFilter>("overall");
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchStats = async () => {
      setLoading(true);
      setError("");

      try {
        const res = await axios.get(`${BASE_URL}/getDashboardStats`, {
          params: { category: categoryFilter },
          withCredentials: true,
        });

        if (!cancelled) setStats(res.data);
      } catch (err) {
        if (cancelled) return;
        // Session expired: go back to login instead of showing an error.
        if (axios.isAxiosError(err) && err.response?.status === 401) {
          dispatch(logoutUser());
          navigate("/login", { replace: true });
          return;
        }
        const message = axios.isAxiosError(err)
          ? err.response?.data?.message || err.message
          : "Unable to load dashboard data.";
        setError(message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchStats();

    return () => {
      cancelled = true;
    };
  }, [categoryFilter, reloadKey, dispatch, navigate]);

  // Detail screens replace the dashboard in place, so start them at the top.
  useEffect(() => {
    if (selectedProgressIntern || selectedIntern || selectedCategory) {
      window.scrollTo({ top: 0 });
    }
  }, [selectedProgressIntern, selectedIntern, selectedCategory]);

  const openCategory = (category: Category) => {
    setCategoryFilter(category);
    setSelectedCategory(category);
    setSearch("");
    setStatusFilter("All");
    setDepartmentFilter("All");
  };

  // ========================================
  // CATEGORY DATA
  // ========================================

  const categoryInterns = useMemo(() => {
    if (!selectedCategory || !stats) return [];
    return stats.interns.filter(
      (intern) => intern.category === selectedCategory,
    );
  }, [selectedCategory, stats]);

  const filteredInterns = useMemo(() => {
    return categoryInterns
      .filter((intern) => {
        const searchMatch = [intern.name, intern.email, intern.internId].some(
          (value) => value.toLowerCase().includes(search.toLowerCase().trim()),
        );

        const statusMatch =
          statusFilter === "All" || intern.status === statusFilter;

        const departmentMatch =
          departmentFilter === "All" || intern.department === departmentFilter;

        return searchMatch && statusMatch && departmentMatch;
      })
      .sort((a, b) =>
        a.name.localeCompare(b.name, "en", { sensitivity: "base" }),
      );
  }, [categoryInterns, search, statusFilter, departmentFilter]);

  // ========================================
  // PROGRESS SUMMARY
  // ========================================

  const taskSummary = (intern: Intern) => {
    const completed = intern.tasks.filter(
      (t) => t.status === "Completed",
    ).length;
    const pending = intern.tasks.filter((t) => t.status === "Pending").length;
    const rejected = intern.tasks.filter((t) => t.status === "Rejected").length;
    const total = intern.tasks.length;
    const percentage = total ? Math.round((completed / total) * 100) : 0;

    return { completed, pending, rejected, total, percentage };
  };

  // ========================================
  // PROFILE DETAILS
  // ========================================

  const renderProfile = () => {
    if (!selectedIntern) return null;

    const intern = selectedIntern;

    const renderGrid = (data: Record<string, string | number>) => (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(data).map(([key, value]) => (
          <DetailCard key={key} label={key} value={value} />
        ))}
      </div>
    );

    switch (activeTab) {
      case "overview": {
        const learningDays = intern.learningDays ?? [];
        const tasks = intern.tasks ?? [];

        const completedDays = learningDays.filter(
          (day) => day.status === "Completed",
        ).length;

        const pendingDays = learningDays.filter(
          (day) => day.status === "Pending",
        ).length;

        const completedTasks = tasks.filter(
          (task) => task.status === "Completed",
        ).length;

        const pendingTasks = tasks.filter(
          (task) => task.status === "Pending",
        ).length;

        const rejectedTasks = tasks.filter(
          (task) => task.status === "Rejected",
        ).length;

        const taskPercentage = tasks.length
          ? Math.round((completedTasks / tasks.length) * 100)
          : 0;

        const learningPercentage = intern.learning.total
          ? Math.round((completedDays / intern.learning.total) * 100)
          : 0;

        const isLearningExpanded = expandedOverviewProgress === "learning";

        const isTaskExpanded = expandedOverviewProgress === "tasks";

        return (
          <div className="space-y-7">
            {/* GENERAL INFORMATION */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-[#1B1934]">
                    General Information
                  </h3>
                  <p className="text-xs text-gray-400 mt-1">
                    Overview of intern information and program details.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                <DetailCard
                  icon={UserRound}
                  label="Intern ID"
                  value={intern.internId}
                />
                <DetailCard
                  icon={Mail}
                  label="Email Address"
                  value={intern.email}
                />
                <DetailCard
                  icon={Phone}
                  label="Phone Number"
                  value={intern.phone}
                />
                <DetailCard
                  icon={BriefcaseBusiness}
                  label="Department"
                  value={intern.department}
                />
                <DetailCard
                  icon={CalendarDays}
                  label="Joining Date"
                  value={formatDate(intern.joiningDate)}
                />
                <DetailCard
                  icon={Clock3}
                  label="Program Duration"
                  value={intern.duration}
                />
              </div>
            </section>

            {/* PROGRESS OVERVIEW */}
            <section>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-lg font-bold text-[#1B1934]">
                    Progress Overview
                  </h3>
                  <p className="text-xs text-gray-400 mt-1">
                    Track learning and task completion.
                  </p>
                </div>

                <span className="text-xs text-gray-400">
                  Click a card to view details
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* LEARNING PROGRESS */}
                <button
                  type="button"
                  onClick={() =>
                    setExpandedOverviewProgress(
                      isLearningExpanded ? null : "learning",
                    )
                  }
                  className={`w-full text-left bg-white border rounded-2xl p-5 transition-all duration-300 hover:shadow-lg ${
                    isLearningExpanded
                      ? "border-blue-300 shadow-md shadow-blue-500/5"
                      : "border-gray-200 hover:border-blue-200"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center">
                        <BookOpen size={21} className="text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-bold text-[#1B1934]">
                          Learning Progress
                        </h4>
                        <p className="text-xs text-gray-400 mt-1">
                          Day-wise learning completion
                        </p>
                      </div>
                    </div>

                    <ChevronRight
                      size={19}
                      className={`text-gray-400 transition-transform ${
                        isLearningExpanded ? "rotate-90" : ""
                      }`}
                    />
                  </div>

                  <div className="flex items-end justify-between mt-6 mb-3">
                    <div>
                      <p className="text-3xl font-bold text-[#1B1934]">
                        {learningPercentage}%
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Overall completion
                      </p>
                    </div>

                    <p className="text-sm font-semibold text-gray-500">
                      {completedDays}/{learningDays.length} Days
                    </p>
                  </div>

                  <ProgressBar value={learningPercentage} color="bg-blue-500" />

                  <div className="flex flex-wrap items-center gap-4 mt-4">
                    <span className="text-xs font-semibold text-emerald-700">
                      <CheckCircle2 size={13} className="inline mr-1" />
                      {completedDays} Completed
                    </span>
                    <span className="text-xs font-semibold text-amber-700">
                      <Clock3 size={13} className="inline mr-1" />
                      {pendingDays} Pending
                    </span>
                    <span className="ml-auto text-xs font-bold text-blue-600">
                      {isLearningExpanded ? "Hide Details" : "View Details"}
                    </span>
                  </div>
                </button>

                {/* TASK PROGRESS */}
                <button
                  type="button"
                  onClick={() =>
                    setExpandedOverviewProgress(isTaskExpanded ? null : "tasks")
                  }
                  className={`w-full text-left bg-white border rounded-2xl p-5 transition-all duration-300 hover:shadow-lg ${
                    isTaskExpanded
                      ? "border-orange-300 shadow-md shadow-orange-500/5"
                      : "border-gray-200 hover:border-orange-200"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-orange-50 flex items-center justify-center">
                        <ClipboardCheck size={21} className="text-[#FF5F2E]" />
                      </div>
                      <div>
                        <h4 className="font-bold text-[#1B1934]">
                          Task Progress
                        </h4>
                        <p className="text-xs text-gray-400 mt-1">
                          Assigned task completion
                        </p>
                      </div>
                    </div>

                    <ChevronRight
                      size={19}
                      className={`text-gray-400 transition-transform ${
                        isTaskExpanded ? "rotate-90" : ""
                      }`}
                    />
                  </div>

                  <div className="flex items-end justify-between mt-6 mb-3">
                    <div>
                      <p className="text-3xl font-bold text-[#1B1934]">
                        {taskPercentage}%
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Overall completion
                      </p>
                    </div>

                    <p className="text-sm font-semibold text-gray-500">
                      {completedTasks}/{tasks.length} Tasks
                    </p>
                  </div>

                  <ProgressBar value={taskPercentage} color="bg-[#FF5F2E]" />

                  <div className="flex flex-wrap items-center gap-4 mt-4">
                    <span className="text-xs font-semibold text-emerald-700">
                      {completedTasks} Completed
                    </span>
                    <span className="text-xs font-semibold text-amber-700">
                      {pendingTasks} Pending
                    </span>
                    <span className="text-xs font-semibold text-red-500">
                      {rejectedTasks} Rejected
                    </span>
                    <span className="ml-auto text-xs font-bold text-[#FF5F2E]">
                      {isTaskExpanded ? "Hide Details" : "View Details"}
                    </span>
                  </div>
                </button>
              </div>
            </section>

            {/* LEARNING DETAILS */}
            {isLearningExpanded && (
              <section className="bg-white border border-blue-100 rounded-2xl overflow-hidden shadow-sm">
                <div className="p-5 sm:p-6 border-b border-gray-100">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center">
                        <BookOpen size={21} className="text-blue-600" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-[#1B1934]">
                          Learning Details
                        </h3>
                        <p className="text-xs text-gray-400 mt-1">
                          Individual day-wise learning status.
                        </p>
                      </div>
                    </div>

                    <span className="bg-blue-50 text-blue-600 px-4 py-2 rounded-lg text-xs font-bold">
                      {completedDays} / {learningDays.length} Completed
                    </span>
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                    <div className="rounded-xl bg-blue-50/70 p-4">
                      <p className="text-xs font-semibold text-blue-600">
                        Total Days
                      </p>
                      <p className="text-2xl font-bold text-[#1B1934] mt-2">
                        {learningDays.length}
                      </p>
                    </div>

                    <div className="rounded-xl bg-emerald-50/70 p-4">
                      <p className="text-xs font-semibold text-emerald-700">
                        Completed Days
                      </p>
                      <p className="text-2xl font-bold text-[#1B1934] mt-2">
                        {completedDays}
                      </p>
                    </div>

                    <div className="rounded-xl bg-amber-50/70 p-4">
                      <p className="text-xs font-semibold text-amber-700">
                        Pending Days
                      </p>
                      <p className="text-2xl font-bold text-[#1B1934] mt-2">
                        {pendingDays}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-bold text-sm text-[#1B1934]">
                      Day-wise Learning Schedule
                    </h4>
                    <span className="text-xs text-gray-400">
                      {learningDays.length} Modules
                    </span>
                  </div>

                  <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                    {learningDays.length ? (
                      learningDays.map((day) => (
                        <div
                          key={day.day}
                          className="flex items-center justify-between gap-3 p-4 rounded-xl border border-gray-100 bg-[#FAFAFC]"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-sm font-bold shrink-0">
                              {String(day.day).padStart(2, "0")}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-sm text-[#1B1934]">
                                Day {day.day}
                              </p>
                              <p className="text-xs text-gray-500 mt-1 break-words">
                                {day.topic}
                              </p>
                            </div>
                          </div>
                          <StatusBadge status={day.status} />
                        </div>
                      ))
                    ) : (
                      <p className="text-center text-gray-400 py-8">
                        No learning details available.
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setProgressTab("learning");
                      setSelectedProgressIntern(intern);
                    }}
                    className="mt-5 w-full py-3 rounded-xl bg-blue-50 text-blue-600 font-bold text-sm hover:bg-blue-100 transition"
                  >
                    View Full Learning Details
                    <ArrowLeft size={15} className="inline ml-2 rotate-180" />
                  </button>
                </div>
              </section>
            )}

            {/* TASK DETAILS */}
            {isTaskExpanded && (
              <section className="bg-white border border-orange-100 rounded-2xl overflow-hidden shadow-sm">
                <div className="p-5 sm:p-6 border-b border-gray-100">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-orange-50 flex items-center justify-center">
                        <ClipboardCheck size={21} className="text-[#FF5F2E]" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-[#1B1934]">
                          Task Details
                        </h3>
                        <p className="text-xs text-gray-400 mt-1">
                          Assigned tasks, submissions and admin reviews.
                        </p>
                      </div>
                    </div>

                    <span className="bg-orange-50 text-[#FF5F2E] px-4 py-2 rounded-lg text-xs font-bold">
                      {tasks.length} Tasks
                    </span>
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-6">
                    <div className="bg-[#F8F7F3] rounded-xl p-4">
                      <p className="text-xs text-gray-500">Total Tasks</p>
                      <p className="text-2xl font-bold text-[#1B1934] mt-2">
                        {tasks.length}
                      </p>
                    </div>
                    <div className="bg-emerald-50 rounded-xl p-4">
                      <p className="text-xs text-emerald-700">Completed</p>
                      <p className="text-2xl font-bold text-[#1B1934] mt-2">
                        {completedTasks}
                      </p>
                    </div>
                    <div className="bg-amber-50 rounded-xl p-4">
                      <p className="text-xs text-amber-700">Pending</p>
                      <p className="text-2xl font-bold text-[#1B1934] mt-2">
                        {pendingTasks}
                      </p>
                    </div>
                    <div className="bg-red-50 rounded-xl p-4">
                      <p className="text-xs text-red-600">Rejected</p>
                      <p className="text-2xl font-bold text-[#1B1934] mt-2">
                        {rejectedTasks}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 max-h-[450px] overflow-y-auto pr-1">
                    {tasks.length ? (
                      tasks.map((task, index) => (
                        <div
                          key={`${task.title}-${index}`}
                          className="p-4 rounded-xl border border-gray-100 bg-[#FAFAFC]"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#FF5F2E] flex items-center justify-center shrink-0">
                                <ListTodo size={19} />
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-sm text-[#1B1934]">
                                  {task.title}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                  {task.submittedAt
                                  ? `Submitted: ${formatDate(task.submittedAt)}`
                                  : "Not submitted yet"}
                                </p>
                              </div>
                            </div>
                            <StatusBadge status={task.status} />
                          </div>

                          <div className="mt-4 ml-0 sm:ml-[52px] p-3 rounded-lg bg-white border border-gray-100">
                            <div className="flex items-center gap-2 mb-1">
                              <MessageSquare
                                size={14}
                                className="text-[#FF5F2E]"
                              />
                              <span className="text-xs font-bold text-[#1B1934]">
                                Admin Feedback
                              </span>
                            </div>
                            <p className="text-xs text-gray-600 leading-relaxed">
                              {task.feedback || "No feedback available yet."}
                            </p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-center text-gray-400 py-8">
                        No tasks assigned yet.
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setProgressTab("tasks");
                      setSelectedProgressIntern(intern);
                    }}
                    className="mt-5 w-full py-3 rounded-xl bg-orange-50 text-[#FF5F2E] font-bold text-sm hover:bg-orange-100 transition"
                  >
                    View Full Task Details
                    <ArrowLeft size={15} className="inline ml-2 rotate-180" />
                  </button>
                </div>
              </section>
            )}

            {/* ATTENDANCE QUICK SUMMARY */}
            <section>
              <h3 className="text-lg font-bold text-[#1B1934] mb-4">
                Attendance Summary
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <DetailCard
                  icon={CheckCircle2}
                  label="Present Days"
                  value={intern.attendance.present}
                />
                <DetailCard
                  icon={XCircle}
                  label="Absent Days"
                  value={intern.attendance.absent}
                />
                <DetailCard
                  icon={TrendingUp}
                  label="Attendance Percentage"
                  value={`${intern.attendance.percentage}%`}
                />
              </div>
            </section>
          </div>
        );
      }

      case "personal":
        return renderGrid({
          "Full Name": intern.name,
          Email: intern.email,
          Phone: intern.phone,
          "Date of Birth": formatDate(intern.dateOfBirth),
          Gender: intern.gender,
          Address: intern.address,
        });

      case "education":
        return renderGrid({
          College: intern.college,
          Degree: intern.degree,
          Department: intern.department,
          "Passed Out Year": intern.graduationYear ?? "",
          CGPA: intern.cgpa,
          "Student ID": intern.internId,
        });

      case "internship":
        return renderGrid({
          "Internship Type":
            categories.find((c) => c.id === intern.category)?.title ||
            "Not provided",
          Domain: getDomainName(intern.domain),
          Duration: intern.duration,
          "Joining Date": formatDate(intern.joiningDate),
          "Start Date": formatDate(intern.internshipStart),
          "End Date": formatDate(intern.internshipEnd),
          Mentor: intern.mentor,
          Status: intern.status,
        });

      case "skills":
        return (
          <div className="flex flex-wrap gap-3">
            {intern.skills.map((skill) => (
              <div
                key={skill}
                className="flex items-center gap-2 bg-[#F8F7F3] border border-gray-100 px-4 py-3 rounded-xl"
              >
                <Code2 size={17} className="text-orange-500" />
                <span className="text-sm font-semibold text-[#1B1934]">
                  {skill}
                </span>
              </div>
            ))}
          </div>
        );

      case "documents":
        return (
          <div className="space-y-3">
            {intern.documents.length === 0 && (
              <p className="text-sm text-gray-400 p-4 rounded-xl border border-gray-100 bg-[#F8F7F3]">
                No documents uploaded yet.
              </p>
            )}
            {intern.documents.map((doc, index) => (
              <div
                key={`${doc}-${index}`}
                className="flex items-center justify-between p-4 rounded-xl border border-gray-100 bg-[#F8F7F3]"
              >
                <div className="flex items-center gap-3">
                  <FileText className="text-orange-500" />
                  <p className="text-sm font-bold text-[#1B1934]">{doc}</p>
                </div>
                <span className="text-xs text-emerald-700 font-bold">
                  Uploaded
                </span>
              </div>
            ))}
          </div>
        );

      case "attendance":
        return (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <DetailCard
                label="Present Days"
                value={intern.attendance.present}
                icon={CheckCircle2}
              />
              <DetailCard
                label="Absent Days"
                value={intern.attendance.absent}
                icon={XCircle}
              />
              <DetailCard
                label="Attendance Percentage"
                value={`${intern.attendance.percentage}%`}
                icon={TrendingUp}
              />
            </div>
            <div className="bg-[#F8F7F3] p-5 rounded-xl">
              <p className="font-bold text-[#1B1934] mb-3">
                Attendance Overview
              </p>
              <ProgressBar
                value={intern.attendance.percentage}
                color="bg-emerald-500"
              />
            </div>
          </div>
        );

      case "projects":
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {intern.projectDetails.map((project) => (
              <div
                key={project.title}
                className="p-5 border border-gray-200 rounded-xl"
              >
                <FolderKanban className="text-orange-500 mb-3" />
                <p className="font-bold text-[#1B1934]">{project.title}</p>
                <p className="text-xs text-gray-500 mt-2">
                  {project.description}
                </p>
                <div className="mt-4">
                  <StatusBadge status={project.status} />
                </div>
              </div>
            ))}
          </div>
        );

      default:
        return null;
    }
  };

  // ========================================
  // INTERN HEADER
  // ========================================

  const InternHeader = ({ intern }: { intern: Intern }) => (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-7">
      <div className="flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="w-20 h-20 shrink-0 rounded-2xl bg-orange-100 flex items-center justify-center text-3xl font-bold text-orange-600">
          {intern.name.charAt(0)}
        </div>

        <div className="flex-1">
          <h1 className="text-2xl font-bold text-[#1B1934]">{intern.name}</h1>
          <p className="text-sm text-gray-500 mt-1">{intern.internId}</p>
          <div className="flex flex-wrap gap-4 mt-3">
            <span className="flex items-center gap-2 text-xs text-gray-500">
              <Mail size={14} /> {intern.email}
            </span>
            <span className="flex items-center gap-2 text-xs text-gray-500">
              <Phone size={14} /> {intern.phone}
            </span>
          </div>
        </div>

        <span className="bg-emerald-50 text-emerald-700 px-4 py-2 rounded-lg text-xs font-bold">
          {intern.status}
        </span>
      </div>
    </div>
  );

  // ========================================
  // PROGRESS DETAILS SCREEN
  // ========================================

  if (selectedProgressIntern) {
    const intern = selectedProgressIntern;
    const summary = taskSummary(intern);

    return (
      <div className="min-h-screen bg-[#F6F3EC]">
        <div className="max-w-[1450px] mx-auto space-y-6">
          <BackButton
            label="Back to Dashboard"
            onClick={() => {
              setSelectedProgressIntern(null);
              setProgressTab("learning");
            }}
          />

          <InternHeader intern={intern} />

          {/* PROGRESS SUMMARY */}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-gray-200 rounded-2xl p-5">
              <div className="flex justify-between">
                <BookOpen className="text-orange-500" />
                <span className="text-orange-500 font-bold text-xl">
                  {intern.learning.percentage}%
                </span>
              </div>
              <p className="text-sm font-bold text-[#1B1934] mt-4">
                Learning Progress
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {intern.learning.completed}/{intern.learning.total} days
                completed
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-5">
              <div className="flex justify-between">
                <ListTodo className="text-blue-600" />
                <span className="text-blue-600 font-bold text-xl">
                  {summary.percentage}%
                </span>
              </div>
              <p className="text-sm font-bold text-[#1B1934] mt-4">
                Task Progress
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {summary.completed}/{summary.total} tasks completed
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-5">
              <div className="flex justify-between">
                <FolderKanban className="text-[#1B1934]" />
                <span className="text-[#1B1934] font-bold text-xl">
                  {intern.projectDetails.length}
                </span>
              </div>
              <p className="text-sm font-bold text-[#1B1934] mt-4">
                Assigned Projects
              </p>
              <p className="text-xs text-gray-400 mt-1">Total projects</p>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-5">
              <div className="flex justify-between">
                <CalendarCheck className="text-emerald-700" />
                <span className="text-emerald-700 font-bold text-xl">
                  {intern.attendance.percentage}%
                </span>
              </div>
              <p className="text-sm font-bold text-[#1B1934] mt-4">
                Attendance
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {intern.attendance.present} present days
              </p>
            </div>
          </div>

          {/* PROGRESS TABS */}

          <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
            <div className="flex gap-2 p-3 border-b border-gray-100 overflow-x-auto">
              {[
                { id: "learning", label: "Learning Details", icon: BookOpen },
                { id: "tasks", label: "Task Details", icon: ListTodo },
                {
                  id: "projects",
                  label: "Project Details",
                  icon: FolderKanban,
                },
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setProgressTab(tab.id as typeof progressTab)}
                    className={`flex items-center gap-2 px-4 py-3 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                      progressTab === tab.id
                        ? "bg-[#1B1934] text-white"
                        : "text-gray-500 hover:bg-orange-50 hover:text-orange-500"
                    }`}
                  >
                    <Icon size={15} />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="p-5 sm:p-7">
              {progressTab === "learning" && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-[#1B1934]">
                        Learning Progress
                      </h2>
                      <p className="text-sm text-gray-400 mt-1">
                        Day-wise learning completion status.
                      </p>
                    </div>
                    <div className="text-2xl font-bold text-orange-500">
                      {intern.learning.percentage}%
                    </div>
                  </div>

                  <ProgressBar value={intern.learning.percentage} />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <DetailCard
                      label="Total Days"
                      value={intern.learning.total}
                      icon={CalendarDays}
                    />
                    <DetailCard
                      label="Completed Days"
                      value={intern.learning.completed}
                      icon={CheckCircle2}
                    />
                    <DetailCard
                      label="Pending Days"
                      value={intern.learning.total - intern.learning.completed}
                      icon={Clock3}
                    />
                  </div>

                  <div className="space-y-3">
                    {intern.learningDays.map((day) => (
                      <div
                        key={day.day}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-gray-100 bg-[#F8F7F3]"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 shrink-0 bg-[#1B1934] text-white rounded-xl flex items-center justify-center text-sm font-bold">
                            {String(day.day).padStart(2, "0")}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-[#1B1934]">
                              Day {day.day}
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                              {day.topic}
                            </p>
                          </div>
                        </div>
                        <StatusBadge status={day.status} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {progressTab === "tasks" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-bold text-[#1B1934]">
                      Task Progress
                    </h2>
                    <p className="text-sm text-gray-400 mt-1">
                      Assigned task submissions and admin reviews.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <DetailCard
                      label="Total Tasks"
                      value={summary.total}
                      icon={ListTodo}
                    />
                    <DetailCard
                      label="Completed"
                      value={summary.completed}
                      icon={CheckCircle2}
                    />
                    <DetailCard
                      label="Pending"
                      value={summary.pending}
                      icon={Clock3}
                    />
                    <DetailCard
                      label="Rejected"
                      value={summary.rejected}
                      icon={XCircle}
                    />
                  </div>

                  <div className="space-y-3">
                    {intern.tasks.map((task, index) => (
                      <div
                        key={`${task.title}-${index}`}
                        className="border border-gray-100 rounded-xl p-5 bg-[#F8F7F3]"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
                              <ClipboardCheck
                                className="text-blue-600"
                                size={19}
                              />
                            </div>
                            <div>
                              <p className="font-bold text-sm text-[#1B1934]">
                                {task.title}
                              </p>
                              <p className="text-xs text-gray-400 mt-1">
                                {task.submittedAt
                                  ? `Submitted: ${formatDate(task.submittedAt)}`
                                  : "Not submitted yet"}
                              </p>
                            </div>
                          </div>
                          <StatusBadge status={task.status} />
                        </div>

                        <div className="mt-4 bg-white border border-gray-100 rounded-lg p-3">
                          <div className="flex items-center gap-2 text-xs font-bold text-[#1B1934] mb-1">
                            <MessageSquare
                              size={14}
                              className="text-orange-500"
                            />
                            Admin Feedback
                          </div>
                          <p className="text-xs text-gray-500">
                            {task.feedback}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {progressTab === "projects" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-bold text-[#1B1934]">
                      Project Details
                    </h2>
                    <p className="text-sm text-gray-400 mt-1">
                      Projects, technologies, submissions and review feedback.
                    </p>
                  </div>

                  {intern.projectDetails.map((project, index) => {
                    const completed = project.tasks.filter(
                      (task) => task.status === "Completed",
                    ).length;
                    const percentage = project.tasks.length
                      ? Math.round((completed / project.tasks.length) * 100)
                      : 0;

                    return (
                      <div
                        key={`${project.title}-${index}`}
                        className="border border-gray-200 rounded-2xl overflow-hidden"
                      >
                        <div className="p-5 sm:p-6 bg-[#F8F7F3]">
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2 mb-2">
                                <FolderKanban
                                  className="text-orange-500"
                                  size={19}
                                />
                                <span className="text-xs text-gray-400 font-bold">
                                  PROJECT {index + 1}
                                </span>
                              </div>
                              <h3 className="text-lg font-bold text-[#1B1934]">
                                {project.title}
                              </h3>
                              <p className="text-sm text-gray-500 mt-2">
                                {project.description}
                              </p>
                            </div>
                            <StatusBadge status={project.status} />
                          </div>

                          <div className="flex flex-wrap gap-2 mt-4">
                            {project.technologies.map((tech) => (
                              <span
                                key={tech}
                                className="px-3 py-1.5 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-gray-600"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>

                          <div className="mt-5">
                            <div className="flex justify-between text-xs font-bold mb-2">
                              <span className="text-[#1B1934]">
                                Project Completion
                              </span>
                              <span className="text-orange-500">
                                {percentage}%
                              </span>
                            </div>
                            <ProgressBar value={percentage} />
                          </div>

                          <a
                            href={project.githubUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 mt-5 text-sm font-bold text-blue-600 hover:text-orange-500"
                          >
                            <Code2 size={17} />
                            View GitHub Repository
                            <ExternalLink size={13} />
                          </a>
                        </div>

                        <div className="p-5 sm:p-6 space-y-4">
                          <h4 className="font-bold text-[#1B1934] text-sm">
                            Project Tasks
                          </h4>

                          {project.tasks.map((task, taskIndex) => (
                            <div
                              key={`${task.title}-${taskIndex}`}
                              className="flex items-center justify-between gap-3 border-b border-gray-100 pb-3 last:border-0"
                            >
                              <div className="flex items-center gap-3">
                                {task.status === "Completed" ? (
                                  <CheckCircle2
                                    className="text-emerald-500"
                                    size={18}
                                  />
                                ) : (
                                  <Clock3
                                    className="text-amber-500"
                                    size={18}
                                  />
                                )}
                                <p className="text-sm font-medium text-gray-700">
                                  {task.title}
                                </p>
                              </div>
                              <StatusBadge status={task.status} />
                            </div>
                          ))}

                          <div className="bg-orange-50 border border-orange-100 rounded-xl p-4">
                            <p className="flex items-center gap-2 text-xs font-bold text-[#1B1934] mb-2">
                              <MessageSquare
                                size={14}
                                className="text-orange-500"
                              />
                              Admin Feedback
                            </p>
                            <p className="text-sm text-gray-600">
                              {project.feedback}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <p className="text-center text-xs text-gray-400 pb-4">
            A2 Technologies · Intern Progress Management
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // PROFILE SCREEN
  // ==========================================

  if (selectedIntern) {
    const intern = selectedIntern;

    return (
      <div className="min-h-screen bg-[#F6F3EC]">
        <div className="max-w-[1450px] mx-auto space-y-6">
          <BackButton
            label="Back to Intern List"
            onClick={() => {
              setSelectedIntern(null);
              setActiveTab("overview");
            }}
          />

          <InternHeader intern={intern} />

          <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
            <div className="flex gap-2 p-3 border-b border-gray-100 overflow-x-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-4 py-3 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                      activeTab === tab.id
                        ? "bg-[#1B1934] text-white"
                        : "text-gray-500 hover:bg-orange-50 hover:text-orange-500"
                    }`}
                  >
                    <Icon size={15} />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="p-5 sm:p-7">
              <h2 className="text-lg font-bold text-[#1B1934] mb-6">
                {tabs.find((tab) => tab.id === activeTab)?.label}
              </h2>
              {renderProfile()}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // INTERN LIST SCREEN
  // ==========================================

  if (selectedCategory) {
    const category = categories.find((item) => item.id === selectedCategory)!;

    return (
      <div className="min-h-screen bg-[#F6F3EC]">
        <div className="max-w-[1450px] mx-auto space-y-6">
          <BackButton
            label="Back to Dashboard"
            onClick={() => {
              setSelectedCategory(null);
              setSearch("");
              setStatusFilter("All");
              setDepartmentFilter("All");
            }}
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-orange-500 text-xs font-bold uppercase tracking-widest mb-2">
                <Sparkles size={14} />
                A2 Technologies
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#1B1934]">
                {category.title}
              </h1>
              <p className="text-sm text-gray-500 mt-2">
                Manage and view all members in this category.
              </p>
            </div>
            <div className="bg-white border border-orange-100 text-orange-600 px-5 py-3 rounded-xl font-bold text-sm">
              {filteredInterns.length} Members
            </div>
          </div>

          <div className="relative">
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email or Intern ID..."
              className="w-full bg-white border border-gray-200 rounded-xl py-3.5 pl-11 pr-4 text-sm outline-none focus:border-orange-400"
            />
          </div>

          <div className="bg-white border border-[#C9C6D8] rounded-2xl overflow-hidden shadow-sm">
            <div className="flex items-center justify-between p-5 sm:p-6 border-b border-gray-100">
              <div>
                <h2 className="text-lg font-bold text-[#1B1934]">
                  Intern Directory
                </h2>
                <p className="text-sm text-gray-400 mt-1">
                  Manage your organization's member records.
                </p>
              </div>
              <span className="bg-[#F6F3EC] text-[#1B1934] px-4 py-2 rounded-lg text-xs font-bold">
                {filteredInterns.length} Records
              </span>
            </div>

            {filteredInterns.length === 0 ? (
              <div className="p-16 text-center">
                <Users size={40} className="mx-auto text-gray-300" />
                <h3 className="font-bold text-[#1B1934] mt-4">
                  No Members Found
                </h3>
                <p className="text-sm text-gray-500 mt-2">
                  Try searching with another keyword.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[950px] text-left">
                  <thead>
                    <tr className="bg-[#F6F3EC] border-y border-[#E3E1EA]">
                      {[
                        "#",
                        "Intern ID",
                        "Name",
                        "Domain",
                        "College",
                        "Joining Date",
                        "Status",
                      ].map((heading) => (
                        <th
                          key={heading}
                          className="px-6 py-5 text-sm font-bold text-[#1B1934]"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredInterns.map((intern, index) => (
                      <tr
                        key={intern._id}
                        onClick={() => {
                          setSelectedIntern(intern);
                          setActiveTab("overview");
                        }}
                        className="group cursor-pointer border-b border-gray-100 hover:bg-[#FAF9F6] transition"
                      >
                        <td className="px-6 py-5 text-sm text-gray-500">
                          {index + 1}
                        </td>
                        <td className="px-6 py-5 text-sm font-semibold text-gray-600">
                          {intern.internId}
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 shrink-0 rounded-xl bg-[#1B1934] text-white flex items-center justify-center font-bold">
                              {intern.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              {/* A real button, so the keyboard can open it;
                                  the click bubbles up to the row. */}
                              <button
                                type="button"
                                className="cursor-pointer text-left text-sm font-bold text-[#1B1934] group-hover:text-[#E94F22] group-hover:underline"
                              >
                                {intern.name}
                              </button>
                              <p className="text-xs text-gray-400 mt-1">
                                {intern.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-5 text-sm">
                          {intern.domain ? (
                            <span
                              title={getDomainName(intern.domain)}
                              className="inline-flex rounded-lg bg-[#1B1934] px-2.5 py-1 text-xs font-bold text-white"
                            >
                              {intern.domain}
                            </span>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className="px-6 py-5 text-sm text-gray-500 max-w-[230px]">
                          {intern.college}
                        </td>
                        <td className="px-6 py-5 text-sm text-gray-500 whitespace-nowrap">
                          {formatDate(intern.joiningDate)}
                        </td>
                        <td className="px-6 py-5">
                          <StatusBadge status={intern.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <p className="text-center text-xs text-gray-400 pb-4">
            A2 Technologies · Admin Management Portal
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // MAIN DASHBOARD
  // ==========================================

  const filterLabel =
    categoryFilter === "overall"
      ? "All four internship types"
      : categories.find((item) => item.id === categoryFilter)?.title ?? "";

  const learning = stats?.learning;
  const projects = stats?.projects;

  return (
    <div className="min-h-screen bg-[#F6F3EC]">
      <div className="max-w-[1450px] mx-auto space-y-8">
        {error && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-red-50 border border-red-100 text-red-600 rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <XCircle size={20} />
              <p className="text-sm font-bold">{error}</p>
            </div>
            <button
              onClick={() => setReloadKey((key) => key + 1)}
              className="bg-white border border-red-200 px-4 py-2 rounded-lg text-xs font-bold hover:bg-red-100 transition"
            >
              Retry
            </button>
          </div>
        )}

        {!stats && loading && (
          <div className="bg-white border border-[#C9C6D8] rounded-2xl p-16 text-center text-sm font-semibold text-gray-400">
            Loading dashboard data...
          </div>
        )}

        {stats && learning && projects && (
          <div
            className={`space-y-8 transition-opacity ${loading ? "opacity-60" : ""}`}
          >
            {/* CATEGORY CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {categories.map((category) => {
                const Icon = category.icon;
                const count =
                  stats.categories.find((item) => item.id === category.id)
                    ?.count ?? 0;
                const isSelected = categoryFilter === category.id;

                return (
                  <button
                    key={category.id}
                    onClick={() => openCategory(category.id)}
                    className={`group bg-white text-left border rounded-2xl p-4 hover:border-orange-300 hover:shadow-lg hover:shadow-orange-500/5 transition-all duration-300 ${
                      isSelected ? "border-orange-400" : "border-[#C9C6D8]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-11 h-11 shrink-0 rounded-xl ${category.bg} flex items-center justify-center`}
                      >
                        <Icon size={21} className={category.color} />
                      </div>
                      <h3 className="min-w-0 flex-1 text-sm font-bold text-[#1B1934] 2xl:text-base">
                        {category.title}
                      </h3>
                      <p className="text-3xl font-bold text-[#1B1934]">
                        {count.toString().padStart(2, "0")}
                      </p>
                    </div>
                    <span className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B1934] px-4 py-2.5 text-sm font-bold text-white transition group-hover:bg-[#FF5F2E]">
                      <Eye size={16} />
                      View Members
                      <ChevronRight
                        size={16}
                        className="transition group-hover:translate-x-1"
                      />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* CATEGORY FILTER */}
            <div className="flex items-center justify-end gap-2">
              <label className="flex items-center gap-3">
                <span className="hidden sm:inline text-sm font-bold text-[#1B1934]">
                  Filter by
                </span>
                <select
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as CategoryFilter)
                  }
                  className="bg-white border border-[#C9C6D8] rounded-xl px-4 py-3 text-sm font-bold text-[#1B1934] outline-none focus:border-orange-400 min-w-[220px] cursor-pointer"
                >
                  <option value="overall">Overall</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.title}
                    </option>
                  ))}
                </select>
              </label>
              <button
                onClick={() => setReloadKey((key) => key + 1)}
                disabled={loading}
                title="Refresh"
                aria-label="Refresh dashboard"
                className="h-[46px] w-[46px] flex items-center justify-center bg-white border border-[#C9C6D8] rounded-xl text-[#1B1934] hover:text-orange-500 hover:border-orange-300 transition disabled:opacity-50"
              >
                <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
              </button>
            </div>

            {/* TOTAL INTERN OVERVIEW */}
            <div className="bg-[#1B1934] rounded-2xl p-6 sm:p-7 text-white">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 rounded-xl bg-orange-500/15 flex items-center justify-center shrink-0">
                    <Users size={26} className="text-orange-400" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-orange-400">
                      Total Intern Overview
                    </p>
                    <p className="text-4xl font-bold mt-1">
                      {stats.overview.totalInterns.toString().padStart(2, "0")}
                    </p>
                    <p className="text-sm text-[#C9C6D8] mt-1">{filterLabel}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 lg:min-w-[560px]">
                  {[
                    { label: "Active", value: stats.overview.activeInterns },
                    {
                      label: "Inactive Accounts",
                      value: stats.overview.inactiveAccounts,
                    },
                    { label: "Learning Enrolled", value: learning.enrolled },
                    {
                      label: "On Projects",
                      value: stats.interns.filter(
                        (intern) => intern.projectDetails.length > 0,
                      ).length,
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="bg-white/10 border border-white/20 rounded-xl p-4"
                    >
                      <p className="text-2xl font-bold">{item.value}</p>
                      <p className="text-sm text-[#C9C6D8] mt-1">{item.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* LEARNING TRACKING */}
            <section className="bg-white border border-[#C9C6D8] rounded-2xl overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 sm:p-6 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center">
                    <BookOpen size={19} className="text-orange-500" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#1B1934]">
                      Learning Progress
                    </h2>
                    <p className="text-sm text-gray-400 mt-0.5">
                      {filterLabel} · {learning.totalInterns} interns
                    </p>
                  </div>
                </div>
                <div className="sm:w-64">
                  <div className="flex justify-between text-xs font-bold mb-2">
                    <span className="text-gray-500">Average progress</span>
                    <span className="text-orange-500">
                      {learning.averageProgress}%
                    </span>
                  </div>
                  <ProgressBar value={learning.averageProgress} />
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
                  <StatTile
                    label="Enrolled"
                    value={learning.enrolled}
                    hint={`of ${learning.totalInterns} interns`}
                    icon={Users}
                    color="text-[#1B1934]"
                  />
                  <StatTile
                    label="Currently Learning"
                    value={learning.currentlyLearning}
                    hint="In progress"
                    icon={TrendingUp}
                    color="text-blue-600"
                  />
                  <StatTile
                    label="Completed Learning"
                    value={learning.completed}
                    hint="All days verified"
                    icon={CheckCircle2}
                    color="text-emerald-700"
                  />
                  <StatTile
                    label="Submitted Work"
                    value={learning.submittedWork}
                    hint="All work submitted"
                    icon={ClipboardCheck}
                    color="text-[#1B1934]"
                  />
                  <StatTile
                    label="Yet to Submit"
                    value={learning.yetToSubmit}
                    hint="Pending submissions"
                    icon={Clock3}
                    color="text-amber-700"
                  />
                  <StatTile
                    label="Not Enrolled"
                    value={learning.notEnrolled}
                    hint="No learning assigned"
                    icon={XCircle}
                    color="text-gray-500"
                  />
                </div>

                <p className="text-xs text-gray-400">
                  Learning days: {learning.tasks.total} assigned ·{" "}
                  {learning.tasks.verified ?? 0} verified ·{" "}
                  {learning.tasks.awaitingReview} awaiting review ·{" "}
                  {learning.tasks.changesRequested} changes requested ·{" "}
                  {learning.tasks.notSubmitted} not submitted
                </p>

                {stats.interns.some((intern) => intern.learning.total > 0) && (
                  <div className="overflow-x-auto border border-gray-100 rounded-xl">
                    <table className="w-full min-w-[720px] text-left">
                      <thead>
                        <tr className="bg-[#F6F3EC]">
                          {["Intern", "Status", "Progress", "Submission"].map(
                            (heading) => (
                              <th
                                key={heading}
                                className="px-5 py-3.5 text-xs font-bold text-[#1B1934]"
                              >
                                {heading}
                              </th>
                            ),
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {stats.interns
                          .filter((intern) => intern.learning.total > 0)
                          .map((intern) => (
                            <tr
                              key={intern._id}
                              onClick={() => {
                                setSelectedProgressIntern(intern);
                                setProgressTab("learning");
                              }}
                              title={`View ${intern.name}'s progress`}
                              className="group cursor-pointer border-t border-gray-100 hover:bg-[#FAF9F6]"
                            >
                              <td className="px-5 py-3.5">
                                {/* Real button so the row also works by keyboard;
                                    its click bubbles up to the row. */}
                                <button
                                  type="button"
                                  className="cursor-pointer text-sm font-bold text-[#1B1934] group-hover:text-[#E94F22] group-hover:underline"
                                >
                                  {intern.name}
                                </button>
                                <p className="text-xs text-gray-400">
                                  {intern.internId}
                                </p>
                              </td>
                              <td className="px-5 py-3.5">
                                <StatusBadge status={intern.learning.status} />
                              </td>
                              <td className="px-5 py-3.5 w-56">
                                <div className="flex items-center gap-3">
                                  <ProgressBar
                                    value={intern.learning.percentage}
                                  />
                                  <span className="text-xs font-bold text-gray-500 whitespace-nowrap">
                                    {intern.learning.completed}/
                                    {intern.learning.total}
                                  </span>
                                </div>
                              </td>
                              <td className="px-5 py-3.5 text-xs font-bold">
                                {intern.learning.submittedAll ? (
                                  <span className="text-emerald-700">
                                    Submitted
                                  </span>
                                ) : (
                                  <span className="text-amber-700">
                                    Yet to submit
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>

            {/* PROJECT TRACKING */}
            <section className="bg-white border border-[#C9C6D8] rounded-2xl overflow-hidden">
              <div className="flex items-center gap-3 p-5 sm:p-6 border-b border-gray-100">
                <div className="w-10 h-10 rounded-xl bg-[#F0EFF4] flex items-center justify-center">
                  <FolderKanban size={19} className="text-[#1B1934]" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#1B1934]">
                    Project Tracking
                  </h2>
                  <p className="text-sm text-gray-400 mt-0.5">
                    {filterLabel} · {projects.tasks.total} project tasks
                  </p>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
                  <StatTile
                    label="Total Assigned"
                    value={projects.totalAssigned}
                    hint="Projects"
                    icon={FolderKanban}
                    color="text-[#1B1934]"
                  />
                  <StatTile
                    label="In Progress"
                    value={projects.inProgress}
                    hint="Not yet completed"
                    icon={TrendingUp}
                    color="text-blue-600"
                  />
                  <StatTile
                    label="Completed"
                    value={projects.completed}
                    hint="All tasks approved"
                    icon={CheckCircle2}
                    color="text-emerald-700"
                  />
                  <StatTile
                    label="Submitted"
                    value={projects.submitted}
                    hint="All tasks submitted"
                    icon={ClipboardCheck}
                    color="text-[#1B1934]"
                  />
                  <StatTile
                    label="Pending Submission"
                    value={projects.pendingSubmission}
                    hint="Tasks still open"
                    icon={Clock3}
                    color="text-amber-700"
                  />
                </div>

                {projects.list.length === 0 ? (
                  <div className="p-10 text-center border border-dashed border-gray-200 rounded-xl">
                    <FolderKanban size={32} className="mx-auto text-gray-300" />
                    <p className="text-sm font-bold text-[#1B1934] mt-3">
                      No projects assigned
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      No interns in this category have a project yet.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-gray-100 rounded-xl">
                    <table className="w-full min-w-[820px] text-left">
                      <thead>
                        <tr className="bg-[#F6F3EC]">
                          {[
                            "Project",
                            "Interns",
                            "Timeline",
                            "Tasks",
                            "Progress",
                            "Status",
                          ].map((heading) => (
                            <th
                              key={heading}
                              className="px-5 py-3.5 text-xs font-bold text-[#1B1934]"
                            >
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {projects.list.map((project) => (
                          <tr
                            key={project._id}
                            className="border-t border-gray-100 hover:bg-[#FAF9F6]"
                          >
                            <td className="px-5 py-3.5">
                              <p className="text-sm font-bold text-[#1B1934]">
                                {project.projectName}
                              </p>
                              <p className="text-xs text-gray-400 mt-0.5">
                                {project.technologies.join(", ") || "—"}
                              </p>
                            </td>
                            <td className="px-5 py-3.5 text-sm text-gray-500">
                              {project.interns}
                            </td>
                            <td className="px-5 py-3.5 text-xs text-gray-500 whitespace-nowrap">
                              {formatDate(project.startDate) || "—"} –{" "}
                              {formatDate(project.endDate) || "—"}
                            </td>
                            <td className="px-5 py-3.5 text-sm text-gray-500">
                              {project.completedTasks}/{project.totalTasks}
                            </td>
                            <td className="px-5 py-3.5 w-48">
                              <div className="flex items-center gap-3">
                                <ProgressBar
                                  value={project.progress}
                                  color="bg-[#1B1934]"
                                />
                                <span className="text-xs font-bold text-gray-500">
                                  {project.progress}%
                                </span>
                              </div>
                            </td>
                            <td className="px-5 py-3.5">
                              <StatusBadge status={project.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        <p className="text-center text-xs text-gray-400 pb-3">
          A2 Technologies · Admin Management Portal
        </p>
      </div>
    </div>
  );
};

export default AdminDashboard;
