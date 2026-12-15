import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import {
  Search,
  RefreshCw,
  ExternalLink,
  CalendarDays,
  Clock3,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Eye,
  X,
  Mail,
  Hash,
  FileText,
  Loader2,
  GraduationCap,
  ChevronRight,
  ClipboardList,
  MessageSquare,
  Code2,
  Filter,
  CalendarCheck,
  CircleCheck,
  ShieldCheck,
  LockKeyhole,
} from "lucide-react";
import { useSelector } from "react-redux";
import type { RootState } from "../store/store";
import { useNavigate, useSearchParams } from "react-router";
import { SUBMISSION_REVIEWED_EVENT } from "../constant";
import ProfilePhoto from "../ProfilePhoto";

// ==========================================
// CONFIG
// ==========================================

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:7777";

const API_URL = `${BASE_URL}/getLearningSubmissionsForAdmin`;
const REVIEW_URL = `${BASE_URL}/reviewLearningSubmission`;

// ==========================================
// TYPES
// ==========================================

type Intern = {
  _id: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  role?: string;
  internId?: string;
  profilePhoto?: string;
};

type Attempt = {
  repositoryUrl: string;
  status: string;
  adminFeedback?: string;
  submittedAt?: string | null;
  reviewedAt?: string | null;
};

type Submission = {
  submissionId: string;
  assignmentId: string;
  assignmentName: string;
  assignmentType: string;
  assignmentStartDate?: string;
  assignmentEndDate?: string;
  totalDays?: number;

  taskId: string;
  taskNumber: number;
  taskTitle: string;
  taskDescription?: string;
  duration?: string;

  intern: Intern;

  repositoryUrl: string;
  status: string;
  adminFeedback?: string;
  score: number | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewedBy?: string | null;
  attempts: Attempt[];
};

type Summary = {
  totalSubmissions: number;
  pending: number;
  changesRequested: number;
  verified: number;
};

type StatusFilter = "All" | "Submitted" | "Changes Requested" | "Verified";

const EMPTY_SUMMARY: Summary = {
  totalSubmissions: 0,
  pending: 0,
  changesRequested: 0,
  verified: 0,
};

// ==========================================
// HELPERS
// ==========================================

const formatDate = (date?: string | null) => {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (date?: string | null) => {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getInternName = (intern?: Intern) => {
  if (!intern) return "Unknown Intern";

  if (intern.name?.trim()) return intern.name;

  const fullName = `${intern.firstName || ""} ${intern.lastName || ""}`.trim();

  return fullName || "Unknown Intern";
};

const getStatusStyle = (status: string) => {
  switch (status) {
    case "Submitted":
      return "bg-orange-50 text-orange-700 border-orange-200";

    case "Verified":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";

    case "Changes Requested":
      return "bg-rose-50 text-rose-700 border-rose-200";

    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
};

const getErrorMessage = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;

    if (status === 401) {
      return "Your session has expired. Please login again.";
    }

    if (status === 403) {
      return (
        error.response?.data?.message ||
        "Admin access only. Your account does not have permission."
      );
    }

    if (!error.response) {
      return "Unable to connect to the server. Please check your backend connection.";
    }

    return (
      error.response?.data?.message ||
      error.message ||
      "Unable to load submissions."
    );
  }

  if (error instanceof Error) return error.message;

  return "Something went wrong. Please try again.";
};

// ==========================================
// STAT CARD
// ==========================================

type StatCardProps = {
  title: string;
  value: number;
  description: string;
  icon: React.ElementType;
  iconStyle: string;
};

const StatCard = ({
  title,
  value,
  description,
  icon: Icon,
  iconStyle,
}: StatCardProps) => (
  <div className="group rounded-2xl border border-[#EAE7E0] bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-medium text-slate-500">{title}</p>

        <h3 className="mt-3 text-3xl font-bold tracking-tight text-[#1B1934]">
          {value}
        </h3>

        <p className="mt-2 text-xs text-slate-400">{description}</p>
      </div>

      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}
      >
        <Icon size={22} />
      </div>
    </div>
  </div>
);

// ==========================================
// STATUS BADGE
// ==========================================

const StatusBadge = ({ status }: { status: string }) => {
  const Icon =
    status === "Verified"
      ? CheckCircle2
      : status === "Changes Requested"
        ? RotateCcw
        : Clock3;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold ${getStatusStyle(
        status,
      )}`}
    >
      <Icon size={13} />
      {status}
    </span>
  );
};

// ==========================================
// MAIN COMPONENT
// ==========================================

const AdminLearningSubmissions = () => {
  const user = useSelector((state: RootState) => state?.user?.user);

  const navigate = useNavigate();

  useEffect(() => {
    if (user === null) {
      navigate("/login", { replace: true });
    }
  }, [user, navigate]);

  const userRole = String(user?.role || "")
    .trim()
    .toLowerCase();

  const isAdmin = userRole === "admin";

  const userLoaded = Boolean(user?._id || user?.email);

  // ----------------------------------------
  // STATES
  // ----------------------------------------

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [summary, setSummary] = useState<Summary>(EMPTY_SUMMARY);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");

  const [selectedSubmission, setSelectedSubmission] =
    useState<Submission | null>(null);

  const [reviewFeedback, setReviewFeedback] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);

  // ========================================
  // FETCH SUBMISSIONS
  // ========================================

  const fetchSubmissions = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await axios.get(API_URL, {
        withCredentials: true,
      });

      const data = response.data;

      if (!data?.success) {
        throw new Error(
          data?.message || "Failed to fetch learning submissions.",
        );
      }

      const rows: Submission[] = Array.isArray(data.submissions)
        ? data.submissions
        : [];

      setSubmissions(rows);

      setSummary({
        totalSubmissions:
          data.summary?.totalSubmissions ??
          data.totalSubmissions ??
          rows.length,

        pending:
          data.summary?.pending ??
          rows.filter((item) => item.status === "Submitted").length,

        changesRequested:
          data.summary?.changesRequested ??
          rows.filter((item) => item.status === "Changes Requested").length,

        verified:
          data.summary?.verified ??
          rows.filter((item) => item.status === "Verified").length,
      });

      // Update selected submission if modal is open
      setSelectedSubmission((previous) => {
        if (!previous) return null;

        return (
          rows.find((item) => item.submissionId === previous.submissionId) ||
          previous
        );
      });

      console.log("Admin submissions loaded:", rows.length);
    } catch (err) {
      console.error("Fetch Learning Submissions Error:", err);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // ========================================
  // ADMIN ACCESS + INITIAL FETCH
  // ========================================

  useEffect(() => {
    if (!userLoaded) {
      return;
    }

    if (!isAdmin) {
      setLoading(false);
      setSubmissions([]);
      setSummary(EMPTY_SUMMARY);
      setError("Admin access only. Please login with an admin account.");
      return;
    }

    fetchSubmissions();
  }, [userLoaded, isAdmin, fetchSubmissions]);

  // ========================================
  // OPEN FROM NOTIFICATION (/manage-learning?submission=<id>)
  // ========================================

  const [searchParams, setSearchParams] = useSearchParams();
  const linkedId = searchParams.get("submission");
  const refetchedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!linkedId || loading || refreshing || !isAdmin) return;

    const linked = submissions.find((item) => item.submissionId === linkedId);

    // The list may be older than the notification: reload it once.
    if (!linked && refetchedFor.current !== linkedId) {
      refetchedFor.current = linkedId;
      fetchSubmissions(true);
      return;
    }

    if (linked) {
      setSelectedSubmission(linked);
      setReviewFeedback("");
    }

    refetchedFor.current = null;
    setSearchParams({}, { replace: true });
  }, [
    linkedId,
    loading,
    refreshing,
    isAdmin,
    submissions,
    fetchSubmissions,
    setSearchParams,
  ]);

  // ========================================
  // FILTER SUBMISSIONS
  // ========================================

  const filteredSubmissions = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return submissions.filter((item) => {
      const internName = getInternName(item.intern).toLowerCase();

      const matchesSearch =
        !searchValue ||
        internName.includes(searchValue) ||
        (item.intern?.email || "").toLowerCase().includes(searchValue) ||
        (item.intern?.internId || "").toLowerCase().includes(searchValue) ||
        (item.assignmentName || "").toLowerCase().includes(searchValue) ||
        (item.taskTitle || "").toLowerCase().includes(searchValue) ||
        String(item.taskNumber).includes(searchValue);

      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [submissions, search, statusFilter]);

  // ========================================
  // CLOSE MODAL
  // ========================================

  const closeModal = () => {
    if (reviewLoading) return;

    setSelectedSubmission(null);
    setReviewFeedback("");
  };

  // ========================================
  // REVIEW SUBMISSION
  // ========================================

  const handleReview = async (action: "Verified" | "Changes Requested") => {
    if (!selectedSubmission || reviewLoading) return;

    if (action === "Changes Requested" && !reviewFeedback.trim()) {
      toast.error("Please enter feedback before requesting changes.");
      return;
    }

    const confirmMessage =
      action === "Verified"
        ? "Are you sure you want to verify this submission?"
        : "Are you sure you want to request changes from this intern?";

    if (!window.confirm(confirmMessage)) return;

    try {
      setReviewLoading(true);

      const response = await axios.post(
        REVIEW_URL,
        {
          assignmentId: selectedSubmission.assignmentId,
          taskNumber: selectedSubmission.taskNumber,
          internId: selectedSubmission.intern._id,
          action,
          adminFeedback:
            action === "Changes Requested" ? reviewFeedback.trim() : "",
        },
        {
          withCredentials: true,
        },
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to review submission.",
        );
      }

      setReviewFeedback("");
      window.dispatchEvent(new Event(SUBMISSION_REVIEWED_EVENT));

      await fetchSubmissions(true);

      setSelectedSubmission(null);

      toast.success(
        action === "Verified"
          ? "Submission verified successfully!"
          : "Changes requested successfully!",
      );
    } catch (err) {
      console.error("Submission Review Error:", err);
      toast.error(getErrorMessage(err));
    } finally {
      setReviewLoading(false);
    }
  };

  // ========================================
  // LOADING SCREEN
  // ========================================

  if (loading) {
    return (
      <div className="flex min-h-[65vh] flex-col items-center justify-center gap-4 bg-[#F6F3EC]">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-sm">
          <Loader2 size={32} className="animate-spin text-[#FF5F2E]" />
        </div>

        <div className="text-center">
          <p className="font-semibold text-[#1B1934]">
            Loading learning submissions
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Please wait while we fetch the latest records.
          </p>
        </div>
      </div>
    );
  }

  // ========================================
  // ACCESS DENIED
  // ========================================

  if (!userLoaded || !isAdmin) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#F6F3EC] px-4">
        <div className="w-full max-w-md rounded-3xl border border-[#EAE7E0] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <LockKeyhole size={30} />
          </div>

          <h2 className="mt-5 text-xl font-bold text-[#1B1934]">
            {!userLoaded ? "Login Required" : "Admin Access Only"}
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            {!userLoaded
              ? "Please login to access learning submissions."
              : "This page is available only for authorized admin accounts."}
          </p>

          <div className="mt-5 rounded-xl bg-[#FAF9F6] p-3 text-left">
            <p className="text-xs text-slate-400">Current account role</p>
            <p className="mt-1 font-semibold text-[#1B1934]">
              {user?.role || "Not available"}
            </p>
          </div>

          {error && <p className="mt-4 text-sm text-rose-600">{error}</p>}
        </div>
      </div>
    );
  }

  // ========================================
  // MAIN UI
  // ========================================

  return (
    <div className="min-h-screen bg-[#F6F3EC] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1500px] space-y-7">
        {/* HEADER */}

        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#FF5F2E]">
              <GraduationCap size={19} />
              Learning Management
              <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
                <ShieldCheck size={12} />
                ADMIN
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[#1B1934] sm:text-3xl">
              Submitted Learning Tasks
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">
              Review daily learning submissions, inspect GitHub repositories and
              track intern progress.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchSubmissions(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-[#1B1934] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2E2B4A] disabled:cursor-not-allowed disabled:opacity-60 md:self-center"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {/* ERROR */}

        {error && (
          <div className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-start gap-3">
              <AlertCircle
                size={20}
                className="mt-0.5 shrink-0 text-rose-600"
              />

              <div>
                <p className="font-semibold text-rose-800">
                  Unable to load submissions
                </p>
                <p className="mt-1 text-sm text-rose-700">{error}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => fetchSubmissions()}
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700"
            >
              Try Again
            </button>
          </div>
        )}

        {/* STATISTICS */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Submissions"
            value={summary.totalSubmissions}
            icon={ClipboardList}
            iconStyle="bg-[#F0EFF4] text-[#1B1934]"
            description="All submitted learning tasks"
          />

          <StatCard
            title="Pending Review"
            value={summary.pending}
            icon={Clock3}
            iconStyle="bg-orange-100 text-[#FF5F2E]"
            description="Waiting for admin verification"
          />

          <StatCard
            title="Changes Requested"
            value={summary.changesRequested}
            icon={RotateCcw}
            iconStyle="bg-rose-100 text-rose-600"
            description="Returned to interns for updates"
          />

          <StatCard
            title="Verified"
            value={summary.verified}
            icon={CheckCircle2}
            iconStyle="bg-emerald-100 text-emerald-600"
            description="Successfully verified tasks"
          />
        </div>

        {/* SUBMISSIONS TABLE */}

        <div className="overflow-hidden rounded-2xl border border-[#EAE7E0] bg-white shadow-sm">
          {/* TABLE HEADER */}

          <div className="border-b border-[#F0EEE9] p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-[#1B1934]">
                    All Submissions
                  </h2>

                  <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-bold text-[#FF5F2E]">
                    {filteredSubmissions.length}
                  </span>
                </div>

                <p className="mt-1 text-xs text-slate-500">
                  Monitor and inspect intern daily submissions.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                {/* SEARCH */}

                <div className="relative">
                  <Search
                    size={17}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search intern, task..."
                    className="w-full rounded-xl border border-[#E8E5DE] bg-[#FAF9F6] py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#FF5F2E] focus:ring-2 focus:ring-orange-100 sm:w-64"
                  />

                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1B1934]"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>

                {/* STATUS FILTER */}

                <div className="relative">
                  <Filter
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <select
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(e.target.value as StatusFilter)
                    }
                    className="w-full appearance-none rounded-xl border border-[#E8E5DE] bg-[#FAF9F6] py-3 pl-9 pr-9 text-sm font-medium text-[#1B1934] outline-none focus:border-[#FF5F2E] sm:w-48"
                  >
                    <option value="All">All Status</option>
                    <option value="Submitted">Pending Review</option>
                    <option value="Changes Requested">Changes Requested</option>
                    <option value="Verified">Verified</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* EMPTY STATE */}

          {filteredSubmissions.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-5 py-20 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F6F3EC] text-slate-400">
                <FileText size={30} />
              </div>

              <h3 className="text-base font-bold text-[#1B1934]">
                {submissions.length === 0
                  ? "No submissions yet"
                  : "No matching submissions"}
              </h3>

              <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
                {submissions.length === 0
                  ? "Intern submissions will appear here when they submit their daily learning tasks."
                  : "Try changing your search keyword or status filter."}
              </p>

              {(search || statusFilter !== "All") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("All");
                  }}
                  className="mt-4 rounded-lg bg-[#1B1934] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#FF5F2E]"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left">
                <thead className="bg-[#FAF9F6]">
                  <tr className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-4">Intern</th>
                    <th className="px-6 py-4">Assignment</th>
                    <th className="px-6 py-4">Learning Task</th>
                    <th className="px-6 py-4">Submitted Date</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0EEE9]">
                  {filteredSubmissions.map((item) => (
                    <tr
                      key={`${item.submissionId}-${item.taskId}-${item.intern?._id}`}
                      className="transition hover:bg-[#FFFCF8]"
                    >
                      {/* INTERN */}

                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <ProfilePhoto
                            src={item.intern?.profilePhoto}
                            alt={getInternName(item.intern)}
                            className="h-10 w-10 rounded-full object-cover"
                            fallback={
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1B1934] text-sm font-bold text-white">
                                {getInternName(item.intern)
                                  .charAt(0)
                                  .toUpperCase()}
                              </div>
                            }
                          />

                          <div>
                            <p className="text-sm font-bold text-[#1B1934]">
                              {getInternName(item.intern)}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              {item.intern?.email || "No email"}
                            </p>

                            {item.intern?.internId && (
                              <p className="mt-1 text-[11px] font-semibold text-[#FF5F2E]">
                                {item.intern.internId}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* ASSIGNMENT */}

                      <td className="px-6 py-5">
                        <p className="max-w-[200px] truncate text-sm font-semibold text-[#1B1934]">
                          {item.assignmentName || "Untitled Assignment"}
                        </p>

                        <span className="mt-2 inline-flex rounded-md bg-[#F0EFF4] px-2 py-1 text-[10px] font-bold text-[#1B1934]">
                          {item.assignmentType || "Daily"}
                        </span>
                      </td>

                      {/* TASK */}

                      <td className="px-6 py-5">
                        <div className="flex items-center gap-2">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-[#FF5F2E]">
                            <BookOpen size={16} />
                          </div>

                          <div>
                            <p className="text-sm font-semibold text-[#1B1934]">
                              Day {String(item.taskNumber).padStart(2, "0")}
                            </p>

                            <p className="mt-1 max-w-[180px] truncate text-xs text-slate-500">
                              {item.taskTitle || "Untitled Task"}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* SUBMITTED DATE */}

                      <td className="px-6 py-5">
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <CalendarDays size={15} className="text-slate-400" />
                          {formatDate(item.submittedAt)}
                        </div>
                      </td>

                      {/* STATUS */}

                      <td className="px-6 py-5">
                        <StatusBadge status={item.status} />
                      </td>

                      {/* ACTION */}

                      <td className="px-6 py-5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSubmission(item);
                            setReviewFeedback("");
                          }}
                          className="inline-flex items-center gap-2 rounded-lg bg-[#1B1934] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#FF5F2E]"
                        >
                          <Eye size={14} />
                          Review
                          <ChevronRight size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* FOOTER */}

          <div className="flex flex-col justify-between gap-2 border-t border-[#F0EEE9] bg-[#FAF9F6] px-6 py-4 sm:flex-row sm:items-center">
            <p className="text-xs text-slate-500">
              Showing{" "}
              <span className="font-semibold text-[#1B1934]">
                {filteredSubmissions.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-[#1B1934]">
                {submissions.length}
              </span>{" "}
              submissions
            </p>

            <p className="text-xs font-medium text-slate-400">
              A2 Technologies · Learning Management
            </p>
          </div>
        </div>
      </div>

      {/* =====================================
          SUBMISSION DETAIL MODAL
      ====================================== */}

      {selectedSubmission && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B1934]/60 p-3 backdrop-blur-sm sm:p-6"
          onClick={closeModal}
        >
          <div
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-[#F6F3EC] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* MODAL HEADER */}

            <div className="sticky top-0 z-10 flex items-center justify-between bg-[#1B1934] px-5 py-5 text-white sm:px-6">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#FF5F2E]">
                  <ClipboardList size={15} />
                  Submission Details
                </div>

                <h2 className="mt-1 text-xl font-bold">Learning Task Review</h2>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={reviewLoading}
                aria-label="Close submission details"
                className="rounded-xl bg-white/10 p-2 transition hover:bg-white/20 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-4 sm:p-6">
              {/* INTERN PROFILE */}

              <div className="rounded-2xl border border-[#EAE7E0] bg-white p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <ProfilePhoto
                    src={selectedSubmission.intern?.profilePhoto}
                    alt={getInternName(selectedSubmission.intern)}
                    className="h-14 w-14 rounded-2xl object-cover"
                    fallback={
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#1B1934] text-xl font-bold text-white">
                        {getInternName(selectedSubmission.intern)
                          .charAt(0)
                          .toUpperCase()}
                      </div>
                    }
                  />

                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-bold text-[#1B1934]">
                      {getInternName(selectedSubmission.intern)}
                    </h3>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
                      <span className="flex items-center gap-1.5">
                        <Mail size={13} />
                        {selectedSubmission.intern?.email || "No email"}
                      </span>

                      <span className="flex items-center gap-1.5">
                        <Hash size={13} />
                        {selectedSubmission.intern?.internId ||
                          "Intern ID unavailable"}
                      </span>
                    </div>
                  </div>

                  <StatusBadge status={selectedSubmission.status} />
                </div>
              </div>

              {/* ASSIGNMENT INFORMATION */}

              <div className="rounded-2xl border border-[#EAE7E0] bg-white p-5">
                <div className="mb-4 flex items-center gap-2">
                  <BookOpen size={18} className="text-[#FF5F2E]" />
                  <h3 className="font-bold text-[#1B1934]">
                    Assignment Information
                  </h3>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-slate-400">Assignment Name</p>
                    <p className="mt-1 text-sm font-semibold text-[#1B1934]">
                      {selectedSubmission.assignmentName || "Not available"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Assignment Type</p>
                    <p className="mt-1 text-sm font-semibold text-[#1B1934]">
                      {selectedSubmission.assignmentType || "Not available"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Start Date</p>
                    <p className="mt-1 text-sm font-semibold text-[#1B1934]">
                      {formatDate(selectedSubmission.assignmentStartDate)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">End Date</p>
                    <p className="mt-1 text-sm font-semibold text-[#1B1934]">
                      {formatDate(selectedSubmission.assignmentEndDate)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Total Days</p>
                    <p className="mt-1 text-sm font-semibold text-[#1B1934]">
                      {selectedSubmission.totalDays ?? "Not available"}
                    </p>
                  </div>
                </div>
              </div>

              {/* TASK INFORMATION */}

              <div className="rounded-2xl border border-[#EAE7E0] bg-white p-5">
                <div className="mb-4 flex items-center gap-2">
                  <ClipboardList size={18} className="text-[#FF5F2E]" />
                  <h3 className="font-bold text-[#1B1934]">Submitted Task</h3>
                </div>

                <div className="rounded-xl bg-[#F6F3EC] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-lg bg-[#1B1934] px-3 py-1.5 text-xs font-bold text-white">
                      DAY{" "}
                      {String(selectedSubmission.taskNumber).padStart(2, "0")}
                    </span>

                    <span className="text-xs font-medium text-slate-500">
                      {selectedSubmission.duration || "Duration not specified"}
                    </span>
                  </div>

                  <h4 className="mt-4 text-base font-bold text-[#1B1934]">
                    {selectedSubmission.taskTitle}
                  </h4>

                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                    {selectedSubmission.taskDescription ||
                      "No task description available."}
                  </p>
                </div>
              </div>

              {/* GITHUB REPOSITORY */}

              <div className="rounded-2xl border border-[#EAE7E0] bg-white p-5">
                <div className="mb-4 flex items-center gap-2">
                  <Code2 size={19} className="text-[#1B1934]" />
                  <h3 className="font-bold text-[#1B1934]">
                    GitHub Repository
                  </h3>
                </div>

                <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#EAE7E0] bg-[#FAF9F6] p-4 sm:flex-row sm:items-center">
                  <p className="break-all text-sm font-medium text-[#1B1934]">
                    {selectedSubmission.repositoryUrl}
                  </p>

                  <a
                    href={selectedSubmission.repositoryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#FF5F2E] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#E94F22]"
                  >
                    Open GitHub
                    <ExternalLink size={14} />
                  </a>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-[#FAF9F6] p-3">
                    <p className="flex items-center gap-1.5 text-xs text-slate-400">
                      <CalendarCheck size={13} />
                      Submitted On
                    </p>
                    <p className="mt-2 text-sm font-semibold text-[#1B1934]">
                      {formatDateTime(selectedSubmission.submittedAt)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#FAF9F6] p-3">
                    <p className="flex items-center gap-1.5 text-xs text-slate-400">
                      <Clock3 size={13} />
                      Last Reviewed
                    </p>
                    <p className="mt-2 text-sm font-semibold text-[#1B1934]">
                      {formatDateTime(selectedSubmission.reviewedAt)}
                    </p>
                  </div>
                </div>
              </div>

              {/* ADMIN FEEDBACK */}

              {(selectedSubmission.adminFeedback ||
                selectedSubmission.score !== null) && (
                <div className="rounded-2xl border border-[#EAE7E0] bg-white p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <MessageSquare size={18} className="text-[#FF5F2E]" />
                    <h3 className="font-bold text-[#1B1934]">Admin Review</h3>
                  </div>

                  {selectedSubmission.adminFeedback && (
                    <p className="whitespace-pre-wrap rounded-xl bg-orange-50 p-4 text-sm leading-relaxed text-slate-700">
                      {selectedSubmission.adminFeedback}
                    </p>
                  )}

                  {selectedSubmission.score !== null && (
                    <p className="mt-3 flex items-center gap-2 text-sm font-bold text-[#1B1934]">
                      <CircleCheck size={16} className="text-emerald-600" />
                      Score: {selectedSubmission.score}
                    </p>
                  )}
                </div>
              )}

              {/* PREVIOUS ATTEMPTS */}

              <div className="rounded-2xl border border-[#EAE7E0] bg-white p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <RotateCcw size={18} className="text-[#FF5F2E]" />
                    <h3 className="font-bold text-[#1B1934]">
                      Previous Attempts
                    </h3>
                  </div>

                  <span className="rounded-full bg-[#F6F3EC] px-3 py-1 text-xs font-bold text-slate-600">
                    {selectedSubmission.attempts?.length || 0} attempts
                  </span>
                </div>

                {selectedSubmission.attempts?.length ? (
                  <div className="space-y-3">
                    {selectedSubmission.attempts.map((attempt, index) => (
                      <div
                        key={`${attempt.submittedAt || index}-${index}`}
                        className="rounded-xl border border-[#F0EEE9] bg-[#FAF9F6] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-bold text-[#1B1934]">
                            Attempt {index + 1}
                          </p>
                          <StatusBadge status={attempt.status} />
                        </div>

                        <a
                          href={attempt.repositoryUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 flex items-start gap-2 break-all text-xs font-medium text-[#FF5F2E] hover:underline"
                        >
                          <Code2 size={14} className="mt-0.5 shrink-0" />
                          {attempt.repositoryUrl}
                          <ExternalLink size={12} className="mt-0.5 shrink-0" />
                        </a>

                        <p className="mt-2 text-xs text-slate-400">
                          Submitted: {formatDateTime(attempt.submittedAt)}
                        </p>

                        {attempt.adminFeedback && (
                          <p className="mt-3 whitespace-pre-wrap rounded-lg bg-rose-50 p-3 text-xs leading-relaxed text-rose-700">
                            {attempt.adminFeedback}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">
                    No previous attempts. This is the first submission.
                  </p>
                )}
              </div>

              {/* ADMIN VERIFICATION */}

              <div className="rounded-2xl border border-[#EAE7E0] bg-white p-5">
                <div className="mb-4 flex items-center gap-2">
                  <ClipboardList size={19} className="text-[#FF5F2E]" />
                  <h3 className="font-bold text-[#1B1934]">
                    Submission Verification
                  </h3>
                </div>

                {selectedSubmission.status === "Verified" ? (
                  <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <CheckCircle2
                      size={22}
                      className="shrink-0 text-emerald-600"
                    />
                    <div>
                      <p className="font-bold text-emerald-800">
                        Submission Accepted
                      </p>
                      <p className="mt-1 text-sm text-emerald-700">
                        This learning task has been successfully verified.
                      </p>
                    </div>
                  </div>
                ) : selectedSubmission.status === "Changes Requested" ? (
                  <div className="flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4">
                    <RotateCcw size={22} className="shrink-0 text-orange-600" />
                    <div>
                      <p className="font-bold text-orange-800">
                        Waiting for Intern Resubmission
                      </p>
                      <p className="mt-1 text-sm text-orange-700">
                        Changes have already been requested. The intern must
                        update the repository and submit it again before you can
                        review it.
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-[#1B1934]">
                        Admin Feedback
                        <span className="ml-1 text-rose-500">*</span>
                      </label>

                      <textarea
                        value={reviewFeedback}
                        onChange={(e) => setReviewFeedback(e.target.value)}
                        placeholder="Explain what needs to be improved. Required when requesting changes..."
                        rows={4}
                        disabled={reviewLoading}
                        className="w-full resize-none rounded-xl border border-[#E8E5DE] bg-[#FAF9F6] p-4 text-sm text-[#1B1934] outline-none transition placeholder:text-slate-400 focus:border-[#FF5F2E] focus:ring-2 focus:ring-orange-100 disabled:opacity-60"
                      />

                      <p className="mt-2 text-xs text-slate-400">
                        Feedback is compulsory when requesting changes. It is
                        optional when accepting.
                      </p>
                    </div>

                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => handleReview("Verified")}
                        disabled={reviewLoading}
                        className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {reviewLoading ? (
                          <Loader2 size={18} className="animate-spin" />
                        ) : (
                          <CheckCircle2 size={18} />
                        )}
                        Accept Submission
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReview("Changes Requested")}
                        disabled={reviewLoading || !reviewFeedback.trim()}
                        className="flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {reviewLoading ? (
                          <Loader2 size={18} className="animate-spin" />
                        ) : (
                          <RotateCcw size={18} />
                        )}
                        Request Changes
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* MODAL FOOTER */}

              <div className="flex justify-end border-t border-[#EAE7E0] pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={reviewLoading}
                  className="rounded-xl bg-[#1B1934] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#2E2B4A] disabled:opacity-50"
                >
                  Close Details
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminLearningSubmissions;
