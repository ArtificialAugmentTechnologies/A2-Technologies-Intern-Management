import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import {
  FolderKanban,
  Code2,
  CalendarDays,
  ArrowRight,
  CheckCircle2,
  Clock3,
  ExternalLink,
  GitBranch,
  Link2,
  Send,
  ClipboardList,
  MessageSquare,
  RefreshCw,
  AlertCircle,
  History,
  Pencil,
  X,
  FileText,
  Check,
  Loader2,
  Inbox,
} from "lucide-react";
import BackButton from "../BackButton";
import BASE_URL from "../constant";
import { useNavigate } from "react-router";

// ======================================================
// TYPES
// ======================================================

type SubmissionStatus = "Submitted" | "Changes Requested" | "Completed";
type TaskStatus = SubmissionStatus | "Pending";

type SubmissionAttempt = {
  attempt: number;
  repoUrl: string;
  submittedAt: string;
  status: SubmissionStatus;
  feedback?: string;
  score?: number;
  reviewedAt?: string;
};

type ProjectTask = {
  _id: string;
  title: string;
  description: string;
  assignedTo?: string;
  status: TaskStatus;
  inProgress?: boolean;
  repositoryUrl?: string;
  submittedAt?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  adminFeedback?: string;
  score?: number;
  submissionHistory?: SubmissionAttempt[];
  requirements?: string[];
};

type Project = {
  _id: string;
  projectName: string;
  description: string;
  startDate: string;
  endDate: string;
  technologies: string[];
  tasks: ProjectTask[];
  status: string;
  createdAt?: string;
  createdBy?: {
    fullName?: string;
    email?: string;
  };
};

type SubmissionPayload = {
  projectId: string;
  taskId: string;
  repositoryUrl: string;
};

// ======================================================
// HELPERS
// ======================================================

const formatDate = (date?: string) => {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (date?: string) => {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const isValidGithubUrl = (url: string) => {
  try {
    const parsed = new URL(url);
    const parts = parsed.pathname.split("/").filter(Boolean);

    return (
      ["github.com", "www.github.com"].includes(parsed.hostname) &&
      parts.length >= 2
    );
  } catch {
    return false;
  }
};

const getTaskStatus = (task: ProjectTask): TaskStatus => {
  return task.status || "Pending";
};

const getTaskFeedback = (task: ProjectTask) => {
  if (task.adminFeedback) return task.adminFeedback;

  const history = task.submissionHistory || [];

  return history.length ? history[history.length - 1]?.feedback || "" : "";
};

const getTaskAttempts = (task: ProjectTask): SubmissionAttempt[] => {
  return task.submissionHistory || [];
};

// ======================================================
// STATUS BADGE
// ======================================================

function StatusBadge({ status }: { status: TaskStatus | "In Progress" }) {
  const styles: Record<TaskStatus | "In Progress", string> = {
    Pending: "bg-gray-100 text-gray-600",
    "In Progress": "bg-amber-50 text-amber-700",
    Submitted: "bg-blue-50 text-blue-700",
    "Changes Requested": "bg-orange-50 text-orange-700",
    Completed: "bg-emerald-50 text-emerald-700",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${styles[status]}`}
    >
      {status === "Completed" && <CheckCircle2 size={13} />}
      {status === "Submitted" && <Clock3 size={13} />}
      {status === "Changes Requested" && <AlertCircle size={13} />}
      {(status === "Pending" || status === "In Progress") && (
        <Clock3 size={13} />
      )}
      {status}
    </span>
  );
}

// ======================================================
// SUMMARY CARD
// ======================================================

function SummaryCard({
  icon,
  label,
  value,
  color,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  color: "orange" | "green" | "blue";
}) {
  const colors = {
    orange: "bg-[#FFF0E9] text-[#FF5F2E]",
    green: "bg-emerald-50 text-emerald-600",
    blue: "bg-blue-50 text-blue-600",
  };

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[#EAE9E5] bg-white p-5">
      <div
        className={`flex h-12 w-12 items-center justify-center rounded-xl ${colors[color]}`}
      >
        {icon}
      </div>

      <div>
        <p className="text-sm text-[#5F5C72]">{label}</p>
        <h2 className="text-2xl font-bold text-[#1B1934]">{value}</h2>
      </div>
    </div>
  );
}

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function MyProjects() {
  const user = useSelector((store: any) => store?.user?.user);

  const navigate = useNavigate();

  useEffect(() => {
    if (user === null) {
      navigate("/login", { replace: true });
    }
  }, [user, navigate]);

  const internId = user?._id || user?.user?._id || user?.userId || user?.id;

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null,
  );

  const [expandedTask, setExpandedTask] = useState<string | null>(null);

  const [repoInputs, setRepoInputs] = useState<Record<string, string>>({});
  const [editingTasks, setEditingTasks] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [submittingTasks, setSubmittingTasks] = useState<
    Record<string, boolean>
  >({});

  // ======================================================
  // FETCH PROJECTS
  // ======================================================

  const fetchMyProjects = useCallback(async () => {
    if (!internId) {
      setLoading(false);
      setFetchError("Unable to identify your account. Please login again.");
      return;
    }

    try {
      setLoading(true);
      setFetchError("");

      const response = await axios.get(
        `${BASE_URL}/getMyProjects/${internId}`,
        {
          withCredentials: true,
        },
      );

      if (response.data?.success) {
        setProjects(response.data.projects || []);
      } else {
        setProjects([]);
        setFetchError(
          response.data?.message || "Unable to fetch assigned projects.",
        );
      }
    } catch (error: any) {
      console.error("FETCH MY PROJECTS ERROR:", error);

      setFetchError(
        error.response?.data?.message ||
          "Unable to fetch your projects. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [internId]);

  useEffect(() => {
    fetchMyProjects();
  }, [fetchMyProjects]);

  // ======================================================
  // HELPERS
  // ======================================================

  const selectedProject = projects.find(
    (project) => project._id === selectedProjectId,
  );

  const setInProgress = async (taskId: string, inProgress: boolean) => {
    try {
      await axios.put(
        `${BASE_URL}/updateProjectTaskProgress`,
        { taskId, inProgress },
        { withCredentials: true },
      );
      setProjects((previous) =>
        previous.map((project) => ({
          ...project,
          tasks: project.tasks.map((task) =>
            task._id === taskId ? { ...task, inProgress } : task,
          ),
        })),
      );
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || "Unable to update the task.",
      );
    }
  };

  const getTaskKey = (projectId: string, taskId: string) =>
    `${projectId}-${taskId}`;

  // ======================================================
  // SUMMARY
  // ======================================================

  const allTasks = useMemo(
    () => projects.flatMap((project) => project.tasks || []),
    [projects],
  );

  const totalCompleted = allTasks.filter(
    (task) => getTaskStatus(task) === "Completed",
  ).length;

  const totalSubmitted = allTasks.filter(
    (task) => getTaskStatus(task) === "Submitted",
  ).length;

  const totalChangesRequested = allTasks.filter(
    (task) => getTaskStatus(task) === "Changes Requested",
  ).length;

  const completedTasks =
    selectedProject?.tasks.filter((task) => getTaskStatus(task) === "Completed")
      .length ?? 0;

  const totalTasks = selectedProject?.tasks.length ?? 0;

  const projectProgress = totalTasks
    ? Math.round((completedTasks / totalTasks) * 100)
    : 0;

  // ======================================================
  // SUBMIT / RESUBMIT TASK
  // ======================================================

  const submitTask = async (project: Project, task: ProjectTask) => {
    console.log(project._id + "-" + task._id);

    const key = getTaskKey(project._id, task._id);

    const repoUrl = (repoInputs[key] || "").trim();

    const status = getTaskStatus(task);
    const isEditing = editingTasks[key] || false;

    if (!repoUrl) {
      setErrors((prev) => ({
        ...prev,
        [key]: "Please enter your GitHub repository URL.",
      }));
      return;
    }

    if (!isValidGithubUrl(repoUrl)) {
      setErrors((prev) => ({
        ...prev,
        [key]: "Enter a valid GitHub repository URL.",
      }));
      return;
    }

    if (status === "Completed") {
      setErrors((prev) => ({
        ...prev,
        [key]: "This task is already approved.",
      }));
      return;
    }

    if (status === "Submitted") {
      setErrors((prev) => ({
        ...prev,
        [key]: "Your submission is waiting for Admin review.",
      }));
      return;
    }

    if (status === "Changes Requested" && !isEditing) {
      setErrors((prev) => ({
        ...prev,
        [key]: "Click Edit & Resubmit before updating your submission.",
      }));
      return;
    }

    try {
      setSubmittingTasks((prev) => ({
        ...prev,
        [key]: true,
      }));

      setErrors((prev) => ({
        ...prev,
        [key]: "",
      }));

      setMessages((prev) => ({
        ...prev,
        [key]: "",
      }));

      const payload: SubmissionPayload = {
        projectId: project._id,
        taskId: task._id,
        repositoryUrl: repoUrl,
      };

      // This endpoint must match your backend submission route.
      const response = await axios.put(
        `${BASE_URL}/submitProjectTask`,
        payload,
        {
          withCredentials: true,
        },
      );

      if (response.data?.success) {
        setMessages((prev) => ({
          ...prev,
          [key]:
            response.data.message ||
            "Your task has been submitted successfully.",
        }));

        setRepoInputs((prev) => ({
          ...prev,
          [key]: "",
        }));

        setEditingTasks((prev) => ({
          ...prev,
          [key]: false,
        }));

        await fetchMyProjects();
      } else {
        setErrors((prev) => ({
          ...prev,
          [key]: response.data?.message || "Submission failed.",
        }));
      }
    } catch (error: any) {
      console.error("SUBMIT PROJECT TASK ERROR:", error);

      setErrors((prev) => ({
        ...prev,
        [key]:
          error.response?.data?.message ||
          "Unable to submit your task. Please try again.",
      }));
    } finally {
      setSubmittingTasks((prev) => ({
        ...prev,
        [key]: false,
      }));
    }
  };

  // ======================================================
  // EDIT SUBMISSION
  // ======================================================

  const startEditing = (projectId: string, taskId: string, repoUrl: string) => {
    const key = getTaskKey(projectId, taskId);

    setRepoInputs((prev) => ({
      ...prev,
      [key]: repoUrl,
    }));

    setEditingTasks((prev) => ({
      ...prev,
      [key]: true,
    }));

    setErrors((prev) => ({
      ...prev,
      [key]: "",
    }));

    setMessages((prev) => ({
      ...prev,
      [key]: "",
    }));
  };

  const cancelEditing = (projectId: string, taskId: string) => {
    const key = getTaskKey(projectId, taskId);

    setEditingTasks((prev) => ({
      ...prev,
      [key]: false,
    }));

    setRepoInputs((prev) => ({
      ...prev,
      [key]: "",
    }));

    setErrors((prev) => ({
      ...prev,
      [key]: "",
    }));
  };

  // ======================================================
  // LOADING
  // ======================================================

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <Loader2 className="animate-spin text-[#FF5F2E]" size={38} />
        <p className="text-sm font-medium text-[#5F5C72]">
          Loading your assigned projects...
        </p>
      </div>
    );
  }

  // ======================================================
  // ERROR
  // ======================================================

  if (fetchError && projects.length === 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-5 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
          <AlertCircle size={30} />
        </div>

        <h2 className="text-xl font-bold text-[#1B1934]">
          Unable to Load Projects
        </h2>

        <p className="mt-2 max-w-md text-sm text-[#5F5C72]">{fetchError}</p>

        <button
          onClick={fetchMyProjects}
          className="mt-5 flex items-center gap-2 rounded-xl bg-[#1B1934] px-5 py-3 text-sm font-semibold text-white hover:bg-[#FF5F2E]"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  // ======================================================
  // EMPTY STATE
  // ======================================================

  if (projects.length === 0) {
    return (
      <div className="min-h-[70vh]">
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold text-[#FF5F2E]">
            Intern Workspace
          </p>

          <h1 className="text-3xl font-extrabold text-[#1B1934] sm:text-4xl">
            My Projects
          </h1>

          <p className="mt-2 text-sm text-[#5F5C72]">
            Manage your assigned projects and submit completed tasks.
          </p>
        </div>

        <div className="flex min-h-[350px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#DEDAD1] bg-white px-5 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFF0E9] text-[#FF5F2E]">
            <Inbox size={32} />
          </div>

          <h2 className="text-xl font-bold text-[#1B1934]">
            No Projects Assigned Yet
          </h2>

          <p className="mt-2 max-w-md text-sm leading-6 text-[#5F5C72]">
            Your assigned projects will appear here once your administrator
            assigns a project to you.
          </p>

          <button
            onClick={fetchMyProjects}
            className="mt-5 flex items-center gap-2 rounded-xl border border-[#EAE9E5] px-4 py-2.5 text-sm font-semibold text-[#5F5C72] hover:border-[#FF5F2E] hover:text-[#FF5F2E]"
          >
            <RefreshCw size={15} />
            Refresh Projects
          </button>
        </div>
      </div>
    );
  }

  // ======================================================
  // RENDER
  // ======================================================

  return (
    <div className="min-h-screen bg-[#F7F3EB]">
      {!selectedProject ? (
        <>
          {/* PAGE HEADER */}

          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 text-sm font-semibold text-[#FF5F2E]">
                Intern Workspace
              </p>

              <h1 className="text-3xl font-extrabold text-[#1B1934] sm:text-4xl">
                My Projects
              </h1>

              <p className="mt-2 text-sm text-[#5F5C72]">
                Manage your assigned projects and submit completed tasks.
              </p>
            </div>

            <button
              onClick={fetchMyProjects}
              className="flex items-center justify-center gap-2 rounded-xl border border-[#EAE9E5] bg-white px-4 py-2.5 text-xs font-semibold text-[#5F5C72] hover:border-[#FF5F2E] hover:text-[#FF5F2E]"
            >
              <RefreshCw size={14} />
              Refresh Projects
            </button>
          </div>

          {/* SUMMARY CARDS */}

          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              icon={<FolderKanban size={22} />}
              label="Assigned Projects"
              value={projects.length}
              color="orange"
            />

            <SummaryCard
              icon={<CheckCircle2 size={22} />}
              label="Approved Tasks"
              value={totalCompleted}
              color="green"
            />

            <SummaryCard
              icon={<Clock3 size={22} />}
              label="Under Review"
              value={totalSubmitted}
              color="blue"
            />

            <SummaryCard
              icon={<AlertCircle size={22} />}
              label="Changes Requested"
              value={totalChangesRequested}
              color="orange"
            />
          </div>

          {/* PROJECT CARDS */}

          <div className="space-y-4">
            {projects.map((project) => {
              const completed = project.tasks.filter(
                (task) => getTaskStatus(task) === "Completed",
              ).length;

              const total = project.tasks.length;

              const progress = total
                ? Math.round((completed / total) * 100)
                : 0;

              const changesCount = project.tasks.filter(
                (task) => getTaskStatus(task) === "Changes Requested",
              ).length;

              return (
                <div
                  key={project._id}
                  className="rounded-2xl border border-[#EAE9E5] bg-white p-5 shadow-sm transition hover:shadow-md sm:p-6"
                >
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#FFF0E9] text-[#FF5F2E]">
                      <Code2 size={30} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap gap-2">
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                          {project.status || "Assigned"}
                        </span>

                        {changesCount > 0 && (
                          <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                            {changesCount} Revision Required
                          </span>
                        )}
                      </div>

                      <h2 className="text-lg font-bold text-[#1B1934]">
                        {project.projectName}
                      </h2>

                      <p className="mt-1 text-sm leading-6 text-[#5F5C72]">
                        {project.description}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {(project.technologies || []).map((tech) => (
                          <span
                            key={tech}
                            className="rounded-lg border border-[#EAE9E5] bg-[#FCFBF9] px-2.5 py-1 text-xs text-[#5F5C72]"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>

                      <div className="mt-4 flex flex-wrap gap-4 text-xs text-[#5F5C72]">
                        <span className="flex items-center gap-1.5">
                          <CalendarDays size={14} />
                          {formatDate(project.startDate)} -{" "}
                          {formatDate(project.endDate)}
                        </span>

                        <span className="flex items-center gap-1.5">
                          <ClipboardList size={14} />
                          {completed}/{total} Tasks Approved
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col gap-3 lg:w-40">
                      <div>
                        <div className="mb-2 flex justify-between text-xs">
                          <span className="text-[#5F5C72]">Progress</span>
                          <span className="font-bold text-[#1B1934]">
                            {progress}%
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-[#EAE9E5]">
                          <div
                            className="h-full rounded-full bg-[#FF5F2E] transition-all"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          setSelectedProjectId(project._id);
                          setExpandedTask(project.tasks[0]?._id || null);
                        }}
                        className="flex items-center justify-center gap-2 rounded-xl bg-[#1B1934] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#FF5F2E]"
                      >
                        View Project
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <>
          {/* BACK BUTTON */}

          <div className="mb-6">
            <BackButton
              label="Back to My Projects"
              onClick={() => {
                setSelectedProjectId(null);
                setExpandedTask(null);
                setErrors({});
                setMessages({});
              }}
            />
          </div>

          {/* PROJECT HEADER */}

          <div className="mb-6 rounded-2xl border border-[#EAE9E5] bg-white p-6 shadow-sm sm:p-7">
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
              <div>
                <span className="mb-3 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  Assigned Project
                </span>

                <h1 className="text-2xl font-extrabold text-[#1B1934] sm:text-3xl">
                  {selectedProject.projectName}
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#5F5C72]">
                  {selectedProject.description}
                </p>

                <div className="mt-4 flex flex-wrap gap-4 text-xs text-[#5F5C72]">
                  <span className="flex items-center gap-2">
                    <CalendarDays size={15} className="text-[#FF5F2E]" />
                    {formatDate(selectedProject.startDate)} -{" "}
                    {formatDate(selectedProject.endDate)}
                  </span>

                  <span className="flex items-center gap-2">
                    <ClipboardList size={15} className="text-[#FF5F2E]" />
                    {totalTasks} Tasks
                  </span>
                </div>
              </div>

              <div className="flex h-28 w-28 shrink-0 flex-col items-center justify-center self-start rounded-2xl bg-[#FFF0E9] lg:self-center">
                <span className="text-3xl font-extrabold text-[#FF5F2E]">
                  {projectProgress}%
                </span>

                <span className="mt-1 text-xs text-[#5F5C72]">Approved</span>
              </div>
            </div>

            {/* PROJECT PROGRESS */}

            <div className="mt-6">
              <div className="mb-2 flex justify-between text-xs">
                <span className="font-medium text-[#5F5C72]">
                  Overall Project Progress
                </span>

                <span className="font-bold text-[#1B1934]">
                  {completedTasks} of {totalTasks} tasks approved
                </span>
              </div>

              <div className="h-2.5 overflow-hidden rounded-full bg-[#EAE9E5]">
                <div
                  className="h-full rounded-full bg-[#FF5F2E] transition-all duration-500"
                  style={{ width: `${projectProgress}%` }}
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {(selectedProject.technologies || []).map((tech) => (
                <span
                  key={tech}
                  className="rounded-lg border border-[#EAE9E5] bg-[#FCFBF9] px-3 py-1.5 text-xs font-medium text-[#5F5C72]"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          {/* TASK LIST */}

          <div>
            <div className="mb-5">
              <h2 className="text-xl font-bold text-[#1B1934]">
                Project Tasks
              </h2>

              <p className="mt-1 text-sm text-[#5F5C72]">
                Complete your tasks and submit the GitHub repository for Admin
                verification.
              </p>
            </div>

            <div className="space-y-4">
              {selectedProject.tasks.map((task) => {
                const key = getTaskKey(selectedProject._id, task._id);

                const status = getTaskStatus(task);
                const badge =
                  status === "Pending" && task.inProgress
                    ? "In Progress"
                    : status;

                const isExpanded = expandedTask === task._id;
                const isEditing = editingTasks[key] || false;
                const canEdit = status === "Changes Requested";

                const showSubmissionForm =
                  status === "Pending" || (canEdit && isEditing);

                const adminFeedback = getTaskFeedback(task);
                const attempts = getTaskAttempts(task);
                const repoUrl = task.repositoryUrl || "";

                return (
                  <div
                    key={task._id}
                    className="overflow-hidden rounded-2xl border border-[#EAE9E5] bg-white shadow-sm"
                  >
                    {/* TASK HEADER */}

                    <button
                      onClick={() =>
                        setExpandedTask(isExpanded ? null : task._id)
                      }
                      className="flex w-full items-center gap-4 p-5 text-left sm:p-6"
                    >
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                          status === "Completed"
                            ? "bg-emerald-50 text-emerald-600"
                            : status === "Changes Requested"
                              ? "bg-orange-50 text-orange-600"
                              : status === "Submitted"
                                ? "bg-blue-50 text-blue-600"
                                : "bg-[#FFF0E9] text-[#FF5F2E]"
                        }`}
                      >
                        {status === "Completed" ? (
                          <CheckCircle2 size={22} />
                        ) : status === "Changes Requested" ? (
                          <AlertCircle size={22} />
                        ) : status === "Submitted" ? (
                          <Clock3 size={22} />
                        ) : (
                          <ClipboardList size={22} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#FF5F2E]">
                          TASK {selectedProject.tasks.indexOf(task) + 1}
                        </p>

                        <h3 className="mt-1 font-bold text-[#1B1934]">
                          {task.title}
                        </h3>

                        <p className="mt-1 text-xs text-[#5F5C72]">
                          {status === "Completed"
                            ? "Approved by Admin"
                            : status === "Submitted"
                              ? "Waiting for Admin review"
                              : status === "Changes Requested"
                                ? "Admin requested changes"
                                : task.inProgress
                                  ? "You are working on this task"
                                  : "Task pending"}
                        </p>
                      </div>

                      <div className="hidden sm:block">
                        <StatusBadge status={badge} />
                      </div>

                      <ArrowRight
                        size={18}
                        className={`shrink-0 text-[#5F5C72] transition ${
                          isExpanded ? "rotate-90" : ""
                        }`}
                      />
                    </button>

                    {/* TASK CONTENT */}

                    {isExpanded && (
                      <div className="border-t border-[#F0EFEC] bg-[#FCFBF9] p-5 sm:p-6">
                        <h4 className="mb-2 text-sm font-bold text-[#1B1934]">
                          Task Description
                        </h4>

                        <p className="text-sm leading-6 text-[#5F5C72]">
                          {task.description || "No description provided."}
                        </p>

                        {/* REQUIREMENTS */}

                        {!!task.requirements?.length && (
                          <div className="mt-5 rounded-xl border border-[#EAE9E5] bg-white p-4">
                            <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#1B1934]">
                              <ClipboardList
                                size={17}
                                className="text-[#FF5F2E]"
                              />
                              Task Requirements
                            </h4>

                            <div className="grid gap-2 sm:grid-cols-2">
                              {task.requirements.map((requirement, index) => (
                                <div
                                  key={index}
                                  className="flex items-start gap-2 text-sm text-[#5F5C72]"
                                >
                                  <Check
                                    size={15}
                                    className="mt-0.5 shrink-0 text-emerald-600"
                                  />
                                  {requirement}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="mt-4 sm:hidden">
                          <StatusBadge status={badge} />
                        </div>

                        {status === "Pending" && (
                          <button
                            type="button"
                            onClick={() =>
                              setInProgress(task._id, !task.inProgress)
                            }
                            className="mt-4 rounded-xl bg-[#1B1934] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#FF5F2E]"
                          >
                            {task.inProgress
                              ? "Mark as Not Started"
                              : "Start Task"}
                          </button>
                        )}

                        {/* ADMIN FEEDBACK */}

                        {canEdit && (
                          <div className="mt-5 overflow-hidden rounded-2xl border border-orange-200 bg-orange-50">
                            <div className="flex items-center gap-3 border-b border-orange-200 px-4 py-4 sm:px-5">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                                <MessageSquare size={20} />
                              </div>

                              <div className="min-w-0 flex-1">
                                <h4 className="font-bold text-orange-900">
                                  Changes Requested by Admin
                                </h4>

                                <p className="mt-1 text-xs text-orange-700">
                                  Please review the comments and update your
                                  submission.
                                </p>
                              </div>

                              <StatusBadge status="Changes Requested" />
                            </div>

                            <div className="p-4 sm:p-5">
                              <div className="rounded-xl border border-orange-200 bg-white p-4">
                                <div className="mb-3 flex items-center gap-2">
                                  <FileText
                                    size={17}
                                    className="text-orange-600"
                                  />
                                  <p className="text-xs font-bold uppercase tracking-wide text-orange-700">
                                    Admin Review Comments
                                  </p>
                                </div>

                                <p className="whitespace-pre-wrap text-sm leading-7 text-[#5F5C72]">
                                  {adminFeedback ||
                                    "Admin requested changes. Please contact your supervisor for details."}
                                </p>
                              </div>

                              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                                <div className="text-xs text-orange-700">
                                  {task.score !== undefined &&
                                    task.score !== null && (
                                      <span className="font-semibold">
                                        Previous Score: {task.score}/20
                                      </span>
                                    )}

                                  {task.reviewedAt && (
                                    <p className="mt-1">
                                      Reviewed on:{" "}
                                      {formatDateTime(task.reviewedAt)}
                                    </p>
                                  )}
                                </div>

                                {!isEditing && (
                                  <button
                                    onClick={() =>
                                      startEditing(
                                        selectedProject._id,
                                        task._id,
                                        repoUrl,
                                      )
                                    }
                                    className="flex items-center justify-center gap-2 rounded-xl bg-[#FF5F2E] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#E94F22]"
                                  >
                                    <Pencil size={16} />
                                    Edit & Resubmit
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* LATEST SUBMISSION */}

                        {repoUrl && (
                          <div className="mt-5 rounded-xl border border-[#EAE9E5] bg-white p-4 sm:p-5">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                              <h4 className="flex items-center gap-2 text-sm font-bold text-[#1B1934]">
                                <Code2 size={18} className="text-[#FF5F2E]" />
                                Latest Submission
                              </h4>

                              <StatusBadge status={status} />
                            </div>

                            <p className="mt-3 text-xs text-[#5F5C72]">
                              Submitted on: {formatDateTime(task.submittedAt)}
                            </p>

                            <a
                              href={repoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-3 inline-flex items-center gap-2 break-all text-sm font-medium text-[#FF5F2E] underline"
                            >
                              {repoUrl}
                              <ExternalLink size={14} />
                            </a>
                          </div>
                        )}

                        {/* SUBMISSION HISTORY */}

                        {attempts.length > 0 && (
                          <div className="mt-5 rounded-xl border border-[#EAE9E5] bg-white p-4 sm:p-5">
                            <h4 className="flex items-center gap-2 text-sm font-bold text-[#1B1934]">
                              <History size={18} className="text-[#FF5F2E]" />
                              Submission History
                            </h4>

                            <div className="mt-4 space-y-3">
                              {[...attempts].reverse().map((attempt) => (
                                <div
                                  key={attempt.attempt}
                                  className="rounded-xl border border-[#F0EFEC] bg-[#FCFBF9] p-3"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-sm font-bold text-[#1B1934]">
                                      Attempt {attempt.attempt}
                                    </p>

                                    <StatusBadge status={attempt.status} />
                                  </div>

                                  <a
                                    href={attempt.repoUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="mt-2 block break-all text-xs text-[#FF5F2E] underline"
                                  >
                                    {attempt.repoUrl}
                                  </a>

                                  <p className="mt-2 text-xs text-[#5F5C72]">
                                    Submitted:{" "}
                                    {formatDateTime(attempt.submittedAt)}
                                  </p>

                                  {attempt.reviewedAt && (
                                    <p className="mt-1 text-xs text-[#5F5C72]">
                                      Reviewed:{" "}
                                      {formatDateTime(attempt.reviewedAt)}
                                    </p>
                                  )}

                                  {attempt.score !== undefined &&
                                    attempt.score !== null && (
                                      <p className="mt-2 text-xs font-semibold text-[#1B1934]">
                                        Score: {attempt.score}/20
                                      </p>
                                    )}

                                  {attempt.feedback && (
                                    <div className="mt-3 rounded-lg bg-orange-50 p-3">
                                      <p className="text-xs font-semibold text-orange-800">
                                        Admin Feedback
                                      </p>

                                      <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-orange-700">
                                        {attempt.feedback}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* COMPLETED */}

                        {status === "Completed" && (
                          <div className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                              <CheckCircle2 size={19} />
                              Task Approved & Completed
                            </div>

                            <p className="mt-2 text-xs leading-5 text-emerald-700">
                              Admin has approved your submission. This task
                              contributes to your project progress.
                            </p>
                          </div>
                        )}

                        {/* WAITING FOR ADMIN */}

                        {status === "Submitted" && (
                          <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4">
                            <div className="flex items-center gap-2 text-sm font-semibold text-blue-700">
                              <Clock3 size={19} />
                              Waiting for Admin Review
                            </div>

                            <p className="mt-2 text-xs leading-5 text-blue-700">
                              Your repository has been submitted successfully.
                              You can resubmit after Admin requests changes.
                            </p>
                          </div>
                        )}

                        {/* SUBMISSION FORM */}

                        {showSubmissionForm && (
                          <div className="mt-5 rounded-xl border border-[#EAE9E5] bg-white p-4 sm:p-5">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                              <label className="flex items-center gap-2 text-sm font-bold text-[#1B1934]">
                                <GitBranch
                                  size={18}
                                  className="text-[#FF5F2E]"
                                />
                                GitHub Repository URL
                              </label>

                              {canEdit && isEditing && (
                                <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                                  Editing Submission
                                </span>
                              )}
                            </div>

                            <div className="relative">
                              <Link2
                                size={17}
                                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#5F5C72]"
                              />

                              <input
                                type="url"
                                value={repoInputs[key] ?? ""}
                                onChange={(e) => {
                                  setRepoInputs((prev) => ({
                                    ...prev,
                                    [key]: e.target.value,
                                  }));

                                  setErrors((prev) => ({
                                    ...prev,
                                    [key]: "",
                                  }));

                                  setMessages((prev) => ({
                                    ...prev,
                                    [key]: "",
                                  }));
                                }}
                                placeholder="https://github.com/username/repository"
                                className="w-full rounded-xl border border-[#EAE9E5] bg-[#FCFBF9] py-3 pl-10 pr-4 text-sm text-[#1B1934] outline-none transition focus:border-[#FF5F2E]"
                              />
                            </div>

                            {errors[key] && (
                              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-500">
                                <AlertCircle size={14} />
                                {errors[key]}
                              </p>
                            )}

                            {messages[key] && (
                              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                                <CheckCircle2 size={14} />
                                {messages[key]}
                              </p>
                            )}

                            <p className="mt-2 text-xs text-[#5F5C72]">
                              {canEdit
                                ? "Update your repository URL after completing the requested changes."
                                : "Submit your GitHub repository link after completing this task."}
                            </p>

                            <div className="mt-5 flex flex-wrap gap-3">
                              <button
                                disabled={submittingTasks[key]}
                                onClick={() => {
                                  submitTask(selectedProject, task);
                                }}
                                className="flex items-center justify-center gap-2 rounded-xl bg-[#FF5F2E] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#E94F22] disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {submittingTasks[key] ? (
                                  <Loader2 size={16} className="animate-spin" />
                                ) : canEdit ? (
                                  <RefreshCw size={16} />
                                ) : (
                                  <Send size={16} />
                                )}

                                {submittingTasks[key]
                                  ? "Submitting..."
                                  : canEdit
                                    ? "Resubmit for Review"
                                    : "Submit for Review"}
                              </button>

                              {canEdit && isEditing && (
                                <button
                                  onClick={() =>
                                    cancelEditing(selectedProject._id, task._id)
                                  }
                                  className="flex items-center justify-center gap-2 rounded-xl border border-[#EAE9E5] px-5 py-3 text-sm font-semibold text-[#5F5C72] transition hover:bg-gray-50"
                                >
                                  <X size={16} />
                                  Cancel
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* PROJECT COMPLETION */}

            {completedTasks === totalTasks && totalTasks > 0 && (
              <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50 p-6 text-center">
                <CheckCircle2
                  size={36}
                  className="mx-auto mb-3 text-emerald-600"
                />

                <h3 className="text-lg font-bold text-emerald-800">
                  Project Tasks Approved!
                </h3>

                <p className="mt-2 text-sm text-emerald-700">
                  Admin has approved all your assigned tasks.
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
