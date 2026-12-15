import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import {
  Search,
  ExternalLink,
  CheckCircle2,
  Clock3,
  X,
  FolderKanban,
  MessageSquare,
  RefreshCw,
  ClipboardCheck,
  Code2,
  Star,
  ChevronRight,
  ShieldCheck,
  CircleCheck,
  Circle,
  Sparkles,
  Target,
  CalendarDays,
  Award,
  TrendingUp,
  AlertCircle,
} from "lucide-react";
import BackButton from "../BackButton";
import BASE_URL, { SUBMISSION_REVIEWED_EVENT } from "../constant";
import { useSelector } from "react-redux";
import type { RootState } from "../store/store";
import { useNavigate, useSearchParams } from "react-router";

// ======================================================
// TYPES
// ======================================================

type Status = "Submitted" | "Completed" | "Changes Requested";

type Criterion = {
  id: string;
  title: string;
  description: string;
};

type Submission = {
  id: string;
  projectId: string;
  taskId: string;
  internName: string;
  internId: string;
  email: string;
  initials: string;
  projectName: string;
  taskTitle: string;
  description: string;
  requirements: string[];
  repoUrl: string;
  submittedAt: string;
  status: Status;
  feedback?: string;
  score?: number;
  reviewedAt?: string;
};

type BackendSubmission = {
  projectId?: string;
  projectName?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  technologies?: string[];
  projectType?: string;
  taskId?: string;
  taskTitle?: string;
  taskDescription?: string;
  taskStatus?: Status;
  repositoryUrl?: string;
  submittedAt?: string;

  assignedIntern?: {
    _id?: string;
    fullName?: string;
    name?: string;
    email?: string;
    personalDetails?: {
      internId?: string;
    };
  } | null;

  submissionHistory?: {
    attempt?: number;
    repositoryUrl?: string;
    submittedAt?: string;
    reviewedAt?: string;
    feedback?: string;
    status?: Status;
    score?: number;
  }[];

  adminFeedback?: string;
  score?: number;
  reviewedAt?: string;
};

type Scores = Record<string, Record<string, number>>;
type Checks = Record<string, boolean[]>;

// ======================================================
// CONSTANTS
// ======================================================

const criteriaTemplate: Criterion[] = [
  {
    id: "functionality",
    title: "Functionality",
    description: "Does the implementation work as expected?",
  },
  {
    id: "code",
    title: "Code Quality",
    description: "Is the code clean, readable and maintainable?",
  },
  {
    id: "ui",
    title: "UI / UX",
    description: "Is the interface responsive and user-friendly?",
  },
  {
    id: "practice",
    title: "Best Practices",
    description: "Are proper development practices followed?",
  },
  {
    id: "documentation",
    title: "Documentation",
    description: "Is the README and project setup documented?",
  },
];

const DEFAULT_REQUIREMENTS = [
  "Implementation completed as expected",
  "Code quality and readability verified",
  "Responsive design checked",
  "Required functionality tested",
  "Documentation reviewed",
];

const EMPTY_SCORES = {
  functionality: 0,
  code: 0,
  ui: 0,
  practice: 0,
  documentation: 0,
};

const EMPTY_CHECKS = [false, false, false, false, false];

// ======================================================
// HELPERS
// ======================================================

const formatDate = (value?: string) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getInternName = (intern?: BackendSubmission["assignedIntern"]) => {
  return intern?.fullName || intern?.name || "Unknown Intern";
};

const getInitials = (name: string) => {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "IN"
  );
};

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function AdminProjectSubmissions() {
  // --------------------------------------------------
  // STATES
  // --------------------------------------------------

  const user = useSelector((state: RootState) => state?.user?.user);

  const navigate = useNavigate();

  useEffect(() => {
    if (user === null) {
      navigate("/login", { replace: true });
    }
  }, [user, navigate]);

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [scores, setScores] = useState<Scores>({});
  const [checks, setChecks] = useState<Checks>({});

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"queue" | "history">("queue");

  const [search, setSearch] = useState("");
  const [feedback, setFeedback] = useState("");
  const [notice, setNotice] = useState("");

  const [loading, setLoading] = useState(true);
  const [reviewing, setReviewing] = useState(false);

  // --------------------------------------------------
  // FETCH SUBMISSIONS
  // --------------------------------------------------

  const fetchSubmissions = async () => {
    try {
      setLoading(true);

      const response = await axios.get(
        `${BASE_URL}/getAllSubmittedProjectTasks`,
        {
          withCredentials: true,
        },
      );

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to fetch submissions.",
        );
      }

      const backendData: BackendSubmission[] = response.data.submissions || [];

      const formatted: Submission[] = backendData
        .filter((item) => item.projectId && item.taskId && item.repositoryUrl)
        .map((item) => {
          const internName = getInternName(item.assignedIntern);

          return {
            id: `${item.projectId}_${item.taskId}`,
            projectId: item.projectId!,
            taskId: item.taskId!,

            internName,

            internId:
              item.assignedIntern?.personalDetails?.internId ||
              item.assignedIntern?._id ||
              "N/A",

            email: item.assignedIntern?.email || "",
            initials: getInitials(internName),

            projectName: item.projectName || "Untitled Project",
            taskTitle: item.taskTitle || "Untitled Task",
            description: item.taskDescription || "",

            requirements: [...DEFAULT_REQUIREMENTS],

            repoUrl: item.repositoryUrl || "",
            submittedAt: formatDate(item.submittedAt),

            status: item.taskStatus || "Submitted",
            feedback: item.adminFeedback || "",
            score: item.score,
            reviewedAt: formatDate(item.reviewedAt),
          };
        });

      setSubmissions(formatted);

      // Preserve existing evaluation values during refresh.
      setScores((previous) => {
        const updated = { ...previous };

        formatted.forEach((item) => {
          if (!updated[item.id]) {
            updated[item.id] = { ...EMPTY_SCORES };
          }
        });

        return updated;
      });

      setChecks((previous) => {
        const updated = { ...previous };

        formatted.forEach((item) => {
          if (!updated[item.id]) {
            updated[item.id] = [...EMPTY_CHECKS];
          }
        });

        return updated;
      });
    } catch (error) {
      console.error("FETCH PROJECT SUBMISSIONS ERROR:", error);

      const message = axios.isAxiosError(error)
        ? error.response?.data?.message || error.message
        : error instanceof Error
          ? error.message
          : "Unable to fetch submissions.";

      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubmissions();
  }, [user]);

  // --------------------------------------------------
  // OPEN FROM NOTIFICATION (/manage-project?submission=<projectId_taskId>)
  // --------------------------------------------------

  const [searchParams, setSearchParams] = useSearchParams();
  const linkedId = searchParams.get("submission");
  const refetchedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!linkedId || loading) return;

    const linked = submissions.find((item) => item.id === linkedId);

    // The list may be older than the notification: reload it once.
    if (!linked && refetchedFor.current !== linkedId) {
      refetchedFor.current = linkedId;
      fetchSubmissions();
      return;
    }

    if (linked) {
      setSelectedId(linked.id);
      setActiveTab(linked.status === "Completed" ? "history" : "queue");
      setNotice("");
      setFeedback("");
    }

    refetchedFor.current = null;
    setSearchParams({}, { replace: true });
  }, [linkedId, loading, submissions, setSearchParams]);

  // --------------------------------------------------
  // DERIVED DATA
  // --------------------------------------------------

  const selected = submissions.find((item) => item.id === selectedId);

  const pending = submissions.filter((item) => item.status === "Submitted");

  const approved = submissions.filter((item) => item.status === "Completed");

  const changes = submissions.filter(
    (item) => item.status === "Changes Requested",
  );

  const filtered = useMemo(() => {
    const value = search.toLowerCase().trim();

    return submissions.filter((item) => {
      const matchesSearch =
        item.internName.toLowerCase().includes(value) ||
        item.projectName.toLowerCase().includes(value) ||
        item.taskTitle.toLowerCase().includes(value) ||
        item.internId.toLowerCase().includes(value);

      const matchesTab =
        activeTab === "queue"
          ? item.status === "Submitted" || item.status === "Changes Requested"
          : item.status === "Completed";

      return matchesSearch && matchesTab;
    });
  }, [submissions, search, activeTab]);

  // --------------------------------------------------
  // SELECTED EVALUATION DATA
  // --------------------------------------------------

  const currentScores = selected
    ? scores[selected.id] || { ...EMPTY_SCORES }
    : { ...EMPTY_SCORES };

  const currentChecks = selected
    ? checks[selected.id] || [...EMPTY_CHECKS]
    : [...EMPTY_CHECKS];

  const totalScore = Object.values(currentScores).reduce(
    (sum, score) => sum + score,
    0,
  );

  const completedChecks = currentChecks.filter(Boolean).length;

  const allChecksCompleted =
    currentChecks.length === 5 && currentChecks.every(Boolean);

  const allScoresGiven =
    Object.keys(currentScores).length === 5 &&
    Object.values(currentScores).every((score) => score >= 1 && score <= 5);

  // --------------------------------------------------
  // UPDATE SCORE
  // --------------------------------------------------

  const updateScore = (criterionId: string, score: number) => {
    if (!selected) return;

    setScores((previous) => ({
      ...previous,
      [selected.id]: {
        ...(previous[selected.id] || { ...EMPTY_SCORES }),
        [criterionId]: score,
      },
    }));

    setNotice("");
  };

  // --------------------------------------------------
  // TOGGLE REQUIREMENT
  // --------------------------------------------------

  const toggleRequirement = (index: number) => {
    if (!selected) return;

    setChecks((previous) => ({
      ...previous,
      [selected.id]: (previous[selected.id] || [...EMPTY_CHECKS]).map(
        (value, i) => (i === index ? !value : value),
      ),
    }));

    setNotice("");
  };

  // --------------------------------------------------
  // REVIEW API
  // --------------------------------------------------

  const submitReview = async (action: "Completed" | "Changes Requested") => {
    if (!selected || reviewing) return;

    // Approval validation happens only on button click.
    if (action === "Completed") {
      if (!allChecksCompleted) {
        setNotice("Complete all 5 verification checks before approving.");
        return;
      }

      if (!allScoresGiven) {
        setNotice("Provide scores for all 5 evaluation criteria.");
        return;
      }
    }

    if (action === "Changes Requested" && !feedback.trim()) {
      setNotice("Please enter feedback before requesting changes.");
      return;
    }

    try {
      setReviewing(true);
      setNotice("");

      // Convert UI score /25 into backend score /10.
      const backendScore = Math.round((totalScore / 25) * 10);

      const payload = {
        projectId: selected.projectId,
        taskId: selected.taskId,
        action,
        feedback: feedback.trim(),
        score: action === "Completed" ? backendScore : 0,
      };

      console.log("PROJECT REVIEW PAYLOAD:", payload);

      const response = await axios.put(
        `${BASE_URL}/reviewProjectTask`,
        payload,
        {
          withCredentials: true,
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      console.log("PROJECT REVIEW RESPONSE:", response.data);

      if (!response.data?.success) {
        throw new Error(response.data?.message || "Review operation failed.");
      }

      toast.success(response.data.message || "Project reviewed successfully!");
      window.dispatchEvent(new Event(SUBMISSION_REVIEWED_EVENT));

      setSelectedId(null);
      setFeedback("");
      setNotice("");

      await fetchSubmissions();
    } catch (error) {
      console.error("PROJECT REVIEW ERROR:", error);

      let message = "Unable to submit project review.";

      if (axios.isAxiosError(error)) {
        message =
          error.response?.data?.message ||
          error.response?.data?.error ||
          error.message;
      } else if (error instanceof Error) {
        message = error.message;
      }

      toast.error(message);
      setNotice(message);
    } finally {
      setReviewing(false);
    }
  };

  // --------------------------------------------------
  // OPEN REVIEW
  // --------------------------------------------------

  const openReview = (id: string) => {
    const submission = submissions.find((item) => item.id === id);

    if (!submission) return;

    setSelectedId(id);
    setNotice("");
    setFeedback("");
  };

  // --------------------------------------------------
  // STATUS STYLE
  // --------------------------------------------------

  const getStatus = (status: Status) => {
    if (status === "Submitted") {
      return "bg-orange-50 text-orange-700 border-orange-200";
    }

    if (status === "Completed") {
      return "bg-green-50 text-green-700 border-green-200";
    }

    return "bg-red-50 text-red-700 border-red-200";
  };

  // ======================================================
  // UI
  // ======================================================

  return (
    <div className="min-h-screen bg-[#F7F3EB] sm:p-6">
      <div className="mx-auto max-w-[1500px] space-y-6">
        {/* HEADER */}

        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#FF5F2E]">
              <Code2 size={17} />
              A2 TECHNOLOGIES / ENGINEERING
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[#1B1934] sm:text-3xl">
              Technical Review Center
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Evaluate intern work, review code quality and track project
              submissions.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start rounded-xl border border-[#EAE9E5] bg-white px-4 py-3">
            <ShieldCheck className="text-[#FF5F2E]" size={20} />
            <div>
              <p className="text-sm font-bold text-[#1B1934]">
                Admin Workspace
              </p>
              <p className="text-xs text-gray-400">Technical Evaluation</p>
            </div>
          </div>
        </div>

        {/* NOTICE */}

        {notice && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#EAE9E5] bg-white px-4 py-3 text-sm text-[#1B1934]">
            <span className="flex items-center gap-2">
              <AlertCircle size={17} className="shrink-0 text-[#FF5F2E]" />
              {notice}
            </span>

            <button
              type="button"
              onClick={() => setNotice("")}
              className="shrink-0"
            >
              <X size={17} className="text-gray-400" />
            </button>
          </div>
        )}

        {/* STATISTICS */}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            title="Total Submissions"
            value={submissions.length}
            icon={<FolderKanban size={20} />}
            bg="bg-[#F0EFF5]"
            color="text-[#1B1934]"
            description="Across all projects"
          />

          <StatCard
            title="Awaiting Review"
            value={pending.length}
            icon={<Clock3 size={20} />}
            bg="bg-orange-50"
            color="text-orange-600"
            description="Need your attention"
          />

          <StatCard
            title="Approved"
            value={approved.length}
            icon={<Award size={20} />}
            bg="bg-green-50"
            color="text-green-600"
            description="Successfully reviewed"
          />

          <StatCard
            title="Improvements"
            value={changes.length}
            icon={<RefreshCw size={20} />}
            bg="bg-red-50"
            color="text-red-600"
            description="Changes requested"
          />
        </div>

        {selected ? (
          // ==================================================
          // REVIEW WORKSPACE
          // ==================================================

          <div className="space-y-5">
            <BackButton
              label="Back to Submissions"
              onClick={() => {
                setSelectedId(null);
                setNotice("");
                setFeedback("");
              }}
            />

            {/* REVIEW HEADER */}

            <div className="rounded-2xl border border-[#EAE9E5] bg-white p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1B1934] text-lg font-bold text-white">
                    {selected.initials}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-bold text-[#1B1934]">
                        {selected.internName}
                      </h2>

                      <span
                        className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatus(selected.status)}`}
                      >
                        {selected.status === "Submitted"
                          ? "Awaiting Review"
                          : selected.status}
                      </span>
                    </div>

                    <p className="mt-1 text-sm text-gray-500">
                      {selected.internId} • {selected.email}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <div className="rounded-xl bg-[#F7F3EB] px-4 py-3">
                    <p className="text-xs text-gray-400">Project</p>
                    <p className="mt-1 text-sm font-bold text-[#1B1934]">
                      {selected.projectName}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F7F3EB] px-4 py-3">
                    <p className="text-xs text-gray-400">Task</p>
                    <p className="mt-1 text-sm font-bold text-[#1B1934]">
                      {selected.taskTitle}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_390px]">
              {/* LEFT */}

              <div className="space-y-5">
                {/* TASK OVERVIEW */}

                <section className="rounded-2xl border border-[#EAE9E5] bg-white p-5 sm:p-6">
                  <div className="flex items-center gap-2">
                    <Target size={19} className="text-[#FF5F2E]" />
                    <h3 className="font-bold text-[#1B1934]">Task Overview</h3>
                  </div>

                  <h2 className="mt-4 text-xl font-bold text-[#1B1934]">
                    {selected.taskTitle}
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    {selected.description || "No task description provided."}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-4 border-t border-[#EAE9E5] pt-4 text-xs text-gray-500">
                    <span className="flex items-center gap-2">
                      <FolderKanban size={15} />
                      {selected.projectName}
                    </span>

                    <span className="flex items-center gap-2">
                      <CalendarDays size={15} />
                      {selected.submittedAt}
                    </span>
                  </div>
                </section>

                {/* REPOSITORY */}

                <section className="rounded-2xl border border-[#EAE9E5] bg-white p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0EFF5] text-[#1B1934]">
                        <Code2 size={23} />
                      </div>

                      <div>
                        <h3 className="font-bold text-[#1B1934]">
                          Source Code Repository
                        </h3>
                        <p className="text-xs text-gray-400">
                          Intern submitted GitHub project
                        </p>
                      </div>
                    </div>

                    <a
                      href={selected.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B1934] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#2E2B4A]"
                    >
                      Inspect Repository
                      <ExternalLink size={15} />
                    </a>
                  </div>

                  <div className="mt-4 break-all rounded-xl border border-[#EAE9E5] bg-[#FAFAF9] p-3 text-sm text-gray-500">
                    {selected.repoUrl}
                  </div>
                </section>

                {/* REQUIREMENTS */}

                <section className="rounded-2xl border border-[#EAE9E5] bg-white p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex items-center gap-2">
                        <ClipboardCheck size={19} className="text-[#FF5F2E]" />
                        <h3 className="font-bold text-[#1B1934]">
                          Task Verification
                        </h3>
                      </div>

                      <p className="mt-1 text-xs text-gray-400">
                        Verify each requirement after inspecting the submission.
                      </p>
                    </div>

                    <span className="rounded-lg bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700">
                      {completedChecks}/{selected.requirements.length} Verified
                    </span>
                  </div>

                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-[#FF5F2E] transition-all"
                      style={{
                        width: `${
                          (completedChecks / selected.requirements.length) * 100
                        }%`,
                      }}
                    />
                  </div>

                  <div className="mt-5 space-y-3">
                    {selected.requirements.map((requirement, index) => {
                      const checked = currentChecks[index] || false;

                      return (
                        <button
                          key={index}
                          type="button"
                          onClick={() => toggleRequirement(index)}
                          className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                            checked
                              ? "border-green-200 bg-green-50/60"
                              : "border-[#EAE9E5] hover:border-orange-200"
                          }`}
                        >
                          {checked ? (
                            <CircleCheck
                              size={20}
                              className="shrink-0 text-green-600"
                            />
                          ) : (
                            <Circle
                              size={20}
                              className="shrink-0 text-gray-300"
                            />
                          )}

                          <span
                            className={`text-sm ${
                              checked
                                ? "font-medium text-green-800"
                                : "text-gray-600"
                            }`}
                          >
                            {requirement}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* TECHNICAL SCORE */}

                <section className="rounded-2xl border border-[#EAE9E5] bg-white p-5 sm:p-6">
                  <div className="flex items-center gap-2">
                    <Star size={19} className="text-[#FF5F2E]" />
                    <h3 className="font-bold text-[#1B1934]">
                      Technical Evaluation
                    </h3>
                  </div>

                  <p className="mt-1 text-xs text-gray-400">
                    Rate the submission based on these technical criteria.
                  </p>

                  <div className="mt-5 space-y-5">
                    {criteriaTemplate.map((criterion) => {
                      const score = currentScores[criterion.id] || 0;

                      return (
                        <div
                          key={criterion.id}
                          className="border-b border-[#F0EFEC] pb-5 last:border-0 last:pb-0"
                        >
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div>
                              <p className="text-sm font-bold text-[#1B1934]">
                                {criterion.title}
                              </p>

                              <p className="mt-1 text-xs text-gray-400">
                                {criterion.description}
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5">
                              {[1, 2, 3, 4, 5].map((value) => (
                                <button
                                  key={value}
                                  type="button"
                                  onClick={() =>
                                    updateScore(criterion.id, value)
                                  }
                                  className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold transition ${
                                    score >= value
                                      ? "bg-[#FF5F2E] text-white"
                                      : "border border-[#EAE9E5] text-gray-400 hover:border-[#FF5F2E]"
                                  }`}
                                >
                                  {value}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-6 flex items-center justify-between rounded-xl bg-[#F7F3EB] p-4">
                    <div>
                      <p className="text-sm font-bold text-[#1B1934]">
                        Overall Technical Score
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        Out of 25 points
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-3xl font-bold text-[#FF5F2E]">
                        {totalScore}
                        <span className="text-base text-gray-400">/25</span>
                      </p>
                    </div>
                  </div>
                </section>
              </div>

              {/* RIGHT */}

              <aside className="space-y-5">
                {/* SUMMARY */}

                <section className="rounded-2xl border border-[#EAE9E5] bg-white p-5">
                  <div className="flex items-center gap-2">
                    <Sparkles size={19} className="text-[#FF5F2E]" />
                    <h3 className="font-bold text-[#1B1934]">Review Summary</h3>
                  </div>

                  <div className="mt-5 rounded-2xl bg-[#1B1934] p-5 text-white">
                    <p className="text-xs font-medium text-white/60">
                      Technical Score
                    </p>

                    <div className="mt-2 flex items-end gap-2">
                      <span className="text-4xl font-bold">{totalScore}</span>
                      <span className="pb-1 text-sm text-white/50">
                        / 25 points
                      </span>
                    </div>

                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/15">
                      <div
                        className="h-full rounded-full bg-[#FF5F2E] transition-all"
                        style={{
                          width: `${(totalScore / 25) * 100}%`,
                        }}
                      />
                    </div>

                    <p className="mt-3 text-xs text-white/60">
                      {allScoresGiven
                        ? `${Math.round(
                            (totalScore / 25) * 100,
                          )}% evaluation score`
                        : "Complete all five criteria to calculate final score."}
                    </p>
                  </div>

                  <div className="mt-4 space-y-3">
                    <SummaryRow
                      label="Requirements verified"
                      value={`${completedChecks}/${selected.requirements.length}`}
                    />

                    <SummaryRow
                      label="Evaluation criteria"
                      value={`${
                        Object.values(currentScores).filter(
                          (score) => score > 0,
                        ).length
                      }/5`}
                    />

                    <SummaryRow
                      label="Submission status"
                      value={selected.status}
                    />
                  </div>
                </section>

                {/* FEEDBACK */}

                <section className="rounded-2xl border border-[#EAE9E5] bg-white p-5">
                  <div className="flex items-center gap-2">
                    <MessageSquare size={19} className="text-[#FF5F2E]" />
                    <h3 className="font-bold text-[#1B1934]">
                      Reviewer Feedback
                    </h3>
                  </div>

                  <p className="mt-1 text-xs text-gray-400">
                    Share technical observations with the intern.
                  </p>

                  <textarea
                    value={feedback}
                    onChange={(event) => setFeedback(event.target.value)}
                    rows={5}
                    placeholder="Mention strengths, issues and improvements..."
                    className="mt-4 w-full resize-none rounded-xl border border-[#EAE9E5] bg-[#FAFAF9] p-3 text-sm outline-none transition focus:border-[#FF5F2E]"
                  />

                  {selected.feedback && (
                    <div className="mt-3 rounded-xl bg-orange-50 p-3">
                      <p className="text-xs font-bold text-orange-700">
                        Previous feedback
                      </p>

                      <p className="mt-1 text-sm text-orange-800">
                        {selected.feedback}
                      </p>
                    </div>
                  )}
                </section>

                {/* FINAL DECISION */}

                <section className="rounded-2xl border border-[#EAE9E5] bg-white p-5">
                  <h3 className="font-bold text-[#1B1934]">Final Decision</h3>

                  <p className="mt-1 text-xs leading-5 text-gray-400">
                    Complete your evaluation before making a decision.
                  </p>

                  <div className="mt-4 space-y-3">
                    <button
                      type="button"
                      onClick={() => submitReview("Completed")}
                      disabled={reviewing || selected.status === "Completed"}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3.5 text-sm font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {reviewing ? (
                        <>
                          <RefreshCw size={17} className="animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={18} />
                          Approve Submission
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => submitReview("Changes Requested")}
                      disabled={reviewing || selected.status === "Completed"}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-bold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <RefreshCw size={17} />
                      Request Improvements
                    </button>
                  </div>

                  {selected.status === "Completed" && (
                    <p className="mt-3 text-center text-xs font-medium text-green-600">
                      This submission is already approved
                      {selected.score != null
                        ? ` (score ${selected.score}/10)`
                        : ""}
                      .
                    </p>
                  )}
                </section>
              </aside>
            </div>
          </div>
        ) : (
          // ==================================================
          // SUBMISSION QUEUE
          // ==================================================

          <>
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_310px]">
              {/* QUEUE */}

              <section className="overflow-hidden rounded-2xl border border-[#EAE9E5] bg-white">
                <div className="border-b border-[#EAE9E5] p-5">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="text-lg font-bold text-[#1B1934]">
                        Review Workspace
                      </h2>

                      <p className="mt-1 text-xs text-gray-400">
                        Select a submission to start technical evaluation.
                      </p>
                    </div>

                    <div className="flex w-full gap-2 sm:max-w-xs">
                      <div className="relative flex-1">
                        <Search
                          size={17}
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />

                        <input
                          value={search}
                          onChange={(event) => setSearch(event.target.value)}
                          placeholder="Search submissions..."
                          className="w-full rounded-xl border border-[#EAE9E5] bg-[#FAFAF9] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#FF5F2E]"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={fetchSubmissions}
                        disabled={loading}
                        title="Refresh submissions"
                        className="rounded-xl border border-[#EAE9E5] bg-white px-3 text-gray-500 transition hover:text-[#FF5F2E] disabled:opacity-50"
                      >
                        <RefreshCw
                          size={17}
                          className={loading ? "animate-spin" : ""}
                        />
                      </button>
                    </div>
                  </div>

                  <div className="mt-5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab("queue")}
                      className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${
                        activeTab === "queue"
                          ? "bg-[#1B1934] text-white"
                          : "bg-[#F7F3EB] text-gray-500"
                      }`}
                    >
                      Review Queue ({pending.length + changes.length})
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("history")}
                      className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${
                        activeTab === "history"
                          ? "bg-[#1B1934] text-white"
                          : "bg-[#F7F3EB] text-gray-500"
                      }`}
                    >
                      Review History ({approved.length})
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-[#F0EFEC]">
                  {loading ? (
                    <div className="flex flex-col items-center justify-center py-16">
                      <RefreshCw
                        size={28}
                        className="animate-spin text-[#FF5F2E]"
                      />
                      <p className="mt-3 text-sm text-gray-500">
                        Loading submitted tasks...
                      </p>
                    </div>
                  ) : filtered.length === 0 ? (
                    <div className="py-16 text-center">
                      <ClipboardCheck
                        size={32}
                        className="mx-auto text-gray-300"
                      />

                      <p className="mt-3 font-semibold text-[#1B1934]">
                        Nothing to review
                      </p>

                      <p className="mt-1 text-sm text-gray-400">
                        No submissions match your current filter.
                      </p>
                    </div>
                  ) : (
                    filtered.map((item) => (
                      <div
                        key={item.id}
                        className="p-5 transition hover:bg-[#FAFAF9]"
                      >
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                          <div className="flex min-w-0 gap-3">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F0EFF5] text-sm font-bold text-[#1B1934]">
                              {item.initials}
                            </div>

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-bold text-[#1B1934]">
                                  {item.internName}
                                </h3>

                                <span
                                  className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${getStatus(item.status)}`}
                                >
                                  {item.status === "Submitted"
                                    ? "PENDING REVIEW"
                                    : item.status.toUpperCase()}
                                </span>
                              </div>

                              <p className="mt-1 text-xs text-gray-400">
                                {item.internId}
                              </p>

                              <p className="mt-2 truncate text-sm font-semibold text-[#1B1934]">
                                {item.taskTitle}
                              </p>

                              <p className="mt-1 text-xs text-gray-500">
                                {item.projectName}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                            <p className="text-xs text-gray-400">
                              {item.submittedAt}
                            </p>

                            {item.status === "Completed" ? (
                              <span className="flex items-center gap-1 text-sm font-bold text-green-600">
                                <Award size={16} />
                                {item.score ?? 0}/10
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openReview(item.id)}
                                className="flex items-center gap-2 rounded-lg bg-[#1B1934] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2E2B4A]"
                              >
                                Start Review
                                <ChevronRight size={16} />
                              </button>
                            )}
                          </div>
                        </div>

                        {item.status === "Changes Requested" &&
                          item.feedback && (
                            <div className="mt-4 rounded-xl border border-red-100 bg-red-50 p-3">
                              <p className="text-xs font-bold text-red-700">
                                Previous review feedback
                              </p>

                              <p className="mt-1 text-sm text-red-700">
                                {item.feedback}
                              </p>
                            </div>
                          )}
                      </div>
                    ))
                  )}
                </div>

                <div className="border-t border-[#EAE9E5] px-5 py-4">
                  <p className="text-xs text-gray-400">
                    Showing {filtered.length} submissions
                  </p>
                </div>
              </section>

              {/* RIGHT SIDE */}

              <aside className="space-y-5">
                <section className="rounded-2xl border border-[#EAE9E5] bg-white p-5">
                  <div className="flex items-center gap-2">
                    <TrendingUp size={19} className="text-[#FF5F2E]" />
                    <h3 className="font-bold text-[#1B1934]">
                      Review Overview
                    </h3>
                  </div>

                  <div className="mt-5 space-y-4">
                    <OverviewRow
                      label="Awaiting review"
                      value={pending.length}
                      color="bg-orange-500"
                    />

                    <OverviewRow
                      label="Approved"
                      value={approved.length}
                      color="bg-green-500"
                    />

                    <OverviewRow
                      label="Improvements requested"
                      value={changes.length}
                      color="bg-red-500"
                    />
                  </div>
                </section>

                <section className="rounded-2xl border border-[#EAE9E5] bg-white p-5">
                  <div className="flex items-center gap-2">
                    <Sparkles size={19} className="text-[#FF5F2E]" />
                    <h3 className="font-bold text-[#1B1934]">
                      Review Guidelines
                    </h3>
                  </div>

                  <div className="mt-4 space-y-4">
                    <Guideline
                      icon={<Code2 size={17} />}
                      title="Inspect the code"
                      text="Open the repository and review the actual implementation."
                    />

                    <Guideline
                      icon={<ClipboardCheck size={17} />}
                      title="Verify requirements"
                      text="Check each task requirement before approval."
                    />

                    <Guideline
                      icon={<Star size={17} />}
                      title="Evaluate quality"
                      text="Score functionality, code quality and best practices."
                    />

                    <Guideline
                      icon={<MessageSquare size={17} />}
                      title="Give feedback"
                      text="Share clear and actionable improvement suggestions."
                    />
                  </div>
                </section>
              </aside>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ======================================================
// REUSABLE COMPONENTS
// ======================================================

function StatCard({
  title,
  value,
  icon,
  bg,
  color,
  description,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  bg: string;
  color: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-[#EAE9E5] bg-white p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-gray-500 sm:text-sm">
            {title}
          </p>

          <h3 className="mt-2 text-2xl font-bold text-[#1B1934] sm:text-3xl">
            {value}
          </h3>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${bg} ${color}`}
        >
          {icon}
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-400">{description}</p>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-gray-500">{label}</span>
      <span className="text-xs font-bold text-[#1B1934]">{value}</span>
    </div>
  );
}

function OverviewRow({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs text-gray-500">{label}</span>
        <span className="text-sm font-bold text-[#1B1934]">{value}</span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-gray-100">
        <div
          className={`h-full rounded-full ${color}`}
          style={{
            width: `${Math.min(value * 20, 100)}%`,
          }}
        />
      </div>
    </div>
  );
}

function Guideline({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="flex gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F7F3EB] text-[#FF5F2E]">
        {icon}
      </div>

      <div>
        <p className="text-sm font-semibold text-[#1B1934]">{title}</p>

        <p className="mt-1 text-xs leading-5 text-gray-400">{text}</p>
      </div>
    </div>
  );
}
