import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import {
  BookOpen,
  CalendarDays,
  Clock3,
  CheckCircle2,
  Circle,
  ChevronDown,
  ChevronUp,
  FileText,
  ExternalLink,
  Target,
  Layers,
  ListChecks,
  Loader2,
  AlertCircle,
  Send,
  GraduationCap,
  RefreshCw,
  ClipboardCheck,
  Award,
  X,
  Code2,
  ShieldCheck,
} from "lucide-react";
import { useSelector } from "react-redux";
import type { RootState } from "../store/store";
import { useNavigate } from "react-router";

const BASE_URL = "http://localhost:7777";

type DayStatus = "Completed" | "Pending" | "Upcoming";

type SubmissionStatus =
  | "Not Submitted"
  | "Submitted"
  | "Changes Requested"
  | "Verified";

type Resource = {
  _id?: string;
  title: string;
  fileName?: string;
  originalName?: string;
  fileUrl: string;
  fileType?: string;
  fileSize?: number;
  publicId?: string;
};

type SubmissionAttempt = {
  _id?: string;
  repositoryUrl: string;
  submittedAt?: string;
};

type TaskSubmission = {
  _id?: string;
  repositoryUrl: string;
  status: SubmissionStatus;
  progress: number; // 0-95, set by the intern until the work is handed in
  adminFeedback?: string;
  score?: number | null;
  submittedAt?: string;
  reviewedAt?: string;
  attempts?: SubmissionAttempt[];
};

type AssignmentTask = {
  _id?: string;
  dayNumber?: number;
  title: string;
  description?: string;
  learningObjectives?: string[];
  topics?: string[];
  resources?: Resource[];
  duration?: string;
  status?: DayStatus;
  mySubmission?: TaskSubmission;
};

type LearningAssignment = {
  _id: string;
  courseName: string;
  description?: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  assignmentType: string;
  tasks: AssignmentTask[];
};

type LearningDay = {
  id: string;
  taskId: string;
  assignmentId: string;
  assignmentName: string;
  assignmentType: string;
  taskNumber: number;
  title: string;
  date: string;
  duration: string;
  status: DayStatus;
  description: string;
  objectives: string[];
  topics: string[];
  resources: {
    title: string;
    type: string;
    url: string;
    fileName?: string;
  }[];
  tasks: {
    title: string;
    description: string;
    completed: boolean;
  }[];
  mySubmission: TaskSubmission;
};

const BRAND = {
  navy: "#1B1934",
  orange: "#FF5F2E",
  cream: "#F6F3EC",
};

const inputClass =
  "w-full rounded-xl border border-[#e8e4dc] bg-white px-4 py-3 text-sm text-[#1B1934] outline-none transition focus:border-[#FF5F2E] focus:ring-2 focus:ring-orange-100";

const submissionStatusStyles: Record<SubmissionStatus, string> = {
  "Not Submitted": "bg-orange-100 text-orange-700",
  Submitted: "bg-blue-100 text-blue-700",
  "Changes Requested": "bg-red-100 text-red-700",
  Verified: "bg-green-100 text-green-700",
};

const submissionDisplayStatus = ({ status, progress }: TaskSubmission) => {
  if (status === "Not Submitted") {
    return progress > 0 ? `In Progress ${progress}%` : "Pending";
  }
  return status;
};

// Same rule as backend/src/utils/learningProgress.js
const getProgress = ({ status, progress }: TaskSubmission) =>
  status === "Verified" ? 100 : status === "Submitted" ? 90 : progress;

const formatDate = (date: string) => {
  if (!date) return "Date not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Date not available";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getResourceType = (fileType?: string) => {
  if (!fileType) return "Documentation";
  if (fileType.includes("pdf")) return "PDF";
  if (fileType.includes("word")) return "DOC";
  if (fileType.includes("zip")) return "ZIP";
  return "Documentation";
};

// 5, 10 ... 95; only verified work is 100%.
const PROGRESS_STEPS = Array.from({ length: 20 }, (_, index) => index * 5);

const defaultSubmission: TaskSubmission = {
  repositoryUrl: "",
  status: "Not Submitted",
  progress: 0,
  adminFeedback: "",
  score: null,
  attempts: [],
};

const mapAssignmentsToDays = (
  assignments: LearningAssignment[],
): LearningDay[] => {
  return assignments.flatMap((assignment) => {
    return (assignment.tasks || []).map((item, index) => {
      const number = item.dayNumber || index + 1;

      const isDaily = assignment.assignmentType?.toLowerCase() === "daily";

      const startDate = new Date(assignment.startDate);

      if (!Number.isNaN(startDate.getTime())) {
        startDate.setDate(startDate.getDate() + number - 1);
      }

      return {
        id: `${assignment._id}_${item._id || number}`,
        taskId: item._id || "",
        assignmentId: assignment._id,
        assignmentName: assignment.courseName,
        assignmentType: assignment.assignmentType,
        taskNumber: number,
        title: `${isDaily ? "Day" : "Module"} ${String(number).padStart(2, "0")}`,
        date: Number.isNaN(startDate.getTime()) ? "" : startDate.toISOString(),
        duration: item.duration || "As per schedule",
        status: item.status || "Pending",
        description: item.description || "",
        objectives: item.learningObjectives || [],
        topics: item.topics || [],
        resources: (item.resources || []).map((resource) => ({
          title: resource.title || resource.originalName || "Resource",
          type: getResourceType(resource.fileType),
          url: resource.fileUrl,
          fileName: resource.originalName || resource.fileName,
        })),
        tasks: [
          {
            title: item.title || `Learning ${number}`,
            description: item.description || "",
            completed: false,
          },
        ],
        mySubmission: item.mySubmission || defaultSubmission,
      };
    });
  });
};

export default function DailyLearningPlan() {
  const user = useSelector((state: RootState) => state?.user?.user);

  const navigate = useNavigate();

  useEffect(() => {
    if (user === null) {
      navigate("/login", { replace: true });
    }
  }, [user, navigate]);

  const [assignments, setAssignments] = useState<LearningAssignment[]>([]);
  const [learningDays, setLearningDays] = useState<LearningDay[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [expandedDay, setExpandedDay] = useState<string | null>(null);

  const [repositoryUrls, setRepositoryUrls] = useState<Record<string, string>>(
    {},
  );

  const [submissions, setSubmissions] = useState<
    Record<string, TaskSubmission>
  >({});

  const [submittingDay, setSubmittingDay] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const [interviewStatus] = useState<
    "Not Scheduled" | "Scheduled" | "Completed"
  >("Not Scheduled");

  const [interviewMessage] = useState("");

  // =====================================
  // FETCH ASSIGNMENTS
  // =====================================

  const fetchAssignments = async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);

      setError("");

      const response = await axios.get(`${BASE_URL}/getMyLearningAssignments`, {
        withCredentials: true,
      });

      const fetchedAssignments: LearningAssignment[] =
        response.data.assignments || [];

      const mappedDays = mapAssignmentsToDays(fetchedAssignments);

      setAssignments(fetchedAssignments);
      setLearningDays(mappedDays);

      const submissionMap: Record<string, TaskSubmission> = {};

      mappedDays.forEach((day) => {
        submissionMap[day.id] = day.mySubmission;
      });

      setSubmissions(submissionMap);

      setExpandedDay((previous) => {
        if (previous && mappedDays.some((day) => day.id === previous)) {
          return previous;
        }

        return mappedDays[0]?.id || null;
      });
    } catch (err: any) {
      console.error("Learning assignment fetch error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load your learning assignments.",
      );
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
  }, []);

  // =====================================
  // PROGRESS
  // =====================================

  const totalDays = learningDays.length;

  const completedDays = learningDays.filter(
    (day) => day.mySubmission.status === "Verified",
  ).length;

  const pendingDays = learningDays.filter(
    (day) =>
      day.mySubmission.status === "Not Submitted" ||
      day.mySubmission.status === "Changes Requested",
  ).length;

  const submittedDays = learningDays.filter(
    (day) => day.mySubmission.status === "Submitted",
  ).length;

  const progressPercentage =
    totalDays > 0
      ? Math.round(
          learningDays.reduce(
            (sum, day) => sum + getProgress(day.mySubmission),
            0,
          ) / totalDays,
        )
      : 0;

  const assignmentCount = assignments.length;

  const groupedAssignments = useMemo(() => {
    return assignments.map((assignment) => ({
      ...assignment,
      days: learningDays.filter((day) => day.assignmentId === assignment._id),
    }));
  }, [assignments, learningDays]);

  // =====================================
  // UPDATE LOCAL SUBMISSION
  // =====================================

  const updateSubmission = (dayId: string, submission: TaskSubmission) => {
    setSubmissions((previous) => ({
      ...previous,
      [dayId]: submission,
    }));

    setLearningDays((previous) =>
      previous.map((day) =>
        day.id === dayId ? { ...day, mySubmission: submission } : day,
      ),
    );
  };

  const saveProgress = async (
    day: LearningDay,
    submission: TaskSubmission,
    progress: number,
  ) => {
    updateSubmission(day.id, { ...submission, progress });

    try {
      await axios.put(
        `${BASE_URL}/updateLearningProgress`,
        { taskId: day.taskId, progress },
        { withCredentials: true },
      );
      toast.success("Progress saved.");
    } catch (err: any) {
      updateSubmission(day.id, submission);
      toast.error(err.response?.data?.message || "Unable to save progress.");
    }
  };

  // =====================================
  // SUBMISSION
  // =====================================

  const handleSubmission = async (day: LearningDay) => {
    const repositoryUrl = repositoryUrls[day.id]?.trim();

    const currentSubmission =
      submissions[day.id] || day.mySubmission || defaultSubmission;

    if (!repositoryUrl) {
      toast.error("Please enter your GitHub repository URL.");
      return;
    }

    if (
      !/^https:\/\/(www\.)?github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(
        repositoryUrl,
      )
    ) {
      toast.error("Please enter a valid GitHub repository URL.");
      return;
    }

    // Submitted and Verified submissions cannot be edited
    if (
      currentSubmission.status === "Submitted" ||
      currentSubmission.status === "Verified"
    ) {
      toast.error(
        currentSubmission.status === "Verified"
          ? "This submission has already been verified."
          : "Your submission is waiting for admin review. You cannot change the URL.",
      );
      return;
    }

    // Only initial submission or changes-requested resubmission
    if (
      !["Not Submitted", "Changes Requested"].includes(currentSubmission.status)
    ) {
      return;
    }

    setSubmittingDay(day.id);

    try {
      const response = await axios.post(
        `${BASE_URL}/submitLearningAssignment`,
        {
          assignmentId: day.assignmentId,
          taskNumber: day.taskNumber,
          repositoryUrl,
        },
        {
          withCredentials: true,
        },
      );

      const returnedSubmission = response.data.submission || {};

      const updatedSubmission: TaskSubmission = {
        ...currentSubmission,
        ...returnedSubmission,
        repositoryUrl: returnedSubmission.repositoryUrl || repositoryUrl,
        status: "Submitted",
        adminFeedback: "",
      };

      updateSubmission(day.id, updatedSubmission);

      setRepositoryUrls((previous) => ({
        ...previous,
        [day.id]: "",
      }));

      setSuccessMessage(
        response.data.message || `${day.title} submitted successfully!`,
      );

      window.setTimeout(() => {
        setSuccessMessage("");
      }, 3500);
    } catch (err: any) {
      console.error("Submission error:", err);

      toast.error(err.response?.data?.message || "Unable to submit your repository.");

      if (err.response?.status === 409) {
        await fetchAssignments(false);
      }
    } finally {
      setSubmittingDay(null);
    }
  };

  // =====================================
  // LOADING
  // =====================================

  if (loading) {
    return (
      <div className="flex min-h-[65vh] flex-col items-center justify-center gap-4">
        <Loader2
          className="animate-spin"
          size={38}
          style={{ color: BRAND.orange }}
        />
        <p className="text-sm font-medium text-[#5F5C72]">
          Loading your learning plan...
        </p>
      </div>
    );
  }

  // =====================================
  // ERROR
  // =====================================

  if (error) {
    return (
      <div className="mx-auto flex min-h-[55vh] max-w-xl flex-col items-center justify-center rounded-3xl bg-white p-8 text-center shadow-sm">
        <div className="mb-4 rounded-2xl bg-red-50 p-4 text-red-500">
          <AlertCircle size={32} />
        </div>

        <h2 className="text-xl font-bold text-[#1B1934]">
          Unable to load learning plan
        </h2>

        <p className="mt-2 text-sm text-gray-500">{error}</p>

        <button
          onClick={() => fetchAssignments()}
          className="mt-6 flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white"
          style={{ backgroundColor: BRAND.orange }}
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  // =====================================
  // EMPTY STATE
  // =====================================

  if (assignments.length === 0 || learningDays.length === 0) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center rounded-3xl bg-white p-8 text-center shadow-sm">
        <div className="mb-5 rounded-3xl bg-[#F6F3EC] p-5">
          <GraduationCap size={42} color={BRAND.orange} />
        </div>

        <h2 className="text-2xl font-bold text-[#1B1934]">
          No Learning Assignments Yet
        </h2>

        <p className="mt-3 max-w-sm text-sm leading-6 text-gray-500">
          Your admin has not assigned any learning modules yet. Once an
          assignment is shared with you, it will appear here.
        </p>

        <button
          onClick={() => fetchAssignments()}
          className="mt-6 flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white"
          style={{ backgroundColor: BRAND.orange }}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>
    );
  }

  // =====================================
  // MAIN UI
  // =====================================

  return (
    <div className="min-h-screen bg-[#F6F3EC] px-4 py-6 md:px-8 md:py-8">
      <div className="mx-auto max-w-7xl space-y-7">
        {/* HEADER */}

        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#FF5F2E]">
              <GraduationCap size={18} />
              INTERN LEARNING PORTAL
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-[#1B1934] md:text-4xl">
              My Learning Plan
            </h1>

            <p className="mt-2 text-sm text-[#5F5C72]">
              Track your assigned learning modules and complete your tasks.
            </p>
          </div>

          <div className="w-full max-w-[430px] rounded-2xl   p-4 shadow-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border-[#EAE5DA] bg-white p-3">
                <CalendarDays size={19} className="text-[#FF5F2E] mb-2" />
                <p className="text-[10px] font-semibold tracking-wide text-[#5F5C72]">
                  INTERNSHIP DURATION
                </p>
                <p className="mt-1 text-sm font-bold text-[#1B1934]">
                  {user?.internshipDetails?.duration}
                </p>
              </div>
              <div className="rounded-xl border-[#EAE5DA] bg-white p-3">
                <Code2 size={19} className="text-[#FF5F2E] mb-2" />
                <p className="text-[10px] font-semibold tracking-wide text-[#5F5C72]">
                  INTERNSHIP DOMAIN
                </p>
                <p className="mt-1 text-sm font-bold text-[#1B1934]">
                  {user?.internshipDetails?.internshipRole}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* SUMMARY */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Assignments</p>
            <h2 className="mt-2 text-3xl font-bold text-[#1B1934]">
              {assignmentCount}
            </h2>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Days / Modules</p>
            <h2 className="mt-2 text-3xl font-bold text-[#1B1934]">
              {totalDays}
            </h2>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Verified</p>
            <h2 className="mt-2 text-3xl font-bold text-green-600">
              {completedDays}
            </h2>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Awaiting Review</p>
            <h2 className="mt-2 text-3xl font-bold text-blue-600">
              {submittedDays}
            </h2>
            <p className="mt-1 text-xs text-gray-400">
              {pendingDays} pending / changes requested
            </p>
          </div>
        </div>

        {/* PROGRESS */}

        <div className="rounded-2xl bg-[#1B1934] p-6 text-white shadow-sm md:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm text-white/60">Overall Verified Progress</p>
              <h2 className="mt-2 text-3xl font-bold">{progressPercentage}%</h2>
              <p className="mt-2 text-sm text-white/60">
                {completedDays} of {totalDays} items verified by admin
              </p>
            </div>

            <div className="rounded-2xl bg-white/10 p-4">
              <Award size={32} className="text-[#FF5F2E]" />
            </div>
          </div>

          <div className="mt-6 h-3 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${progressPercentage}%`,
                backgroundColor: BRAND.orange,
              }}
            />
          </div>
        </div>

        {/* ASSIGNMENTS */}

        <div className="space-y-8">
          {groupedAssignments.map((assignment) => (
            <section key={assignment._id} className="space-y-4">
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#eee9df] bg-white p-5 sm:flex-row sm:items-center">
                <div>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#FF5F2E]">
                      {assignment.assignmentType}
                    </span>

                    <span className="text-xs text-gray-400">
                      {assignment.days.length} learning items
                    </span>
                  </div>

                  <h2 className="text-xl font-bold text-[#1B1934]">
                    {assignment.courseName}
                  </h2>

                  {assignment.description && (
                    <p className="mt-1 text-sm text-gray-500">
                      {assignment.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <CalendarDays size={14} />
                    {formatDate(assignment.startDate)}
                  </span>

                  <span className="flex items-center gap-1">
                    <Clock3 size={14} />
                    {assignment.totalDays} days
                  </span>
                </div>
              </div>

              {assignment.days.map((day) => {
                const isExpanded = expandedDay === day.id;

                const submission =
                  submissions[day.id] || day.mySubmission || defaultSubmission;

                const submissionStatus = submission.status;

                const isSubmitted = submissionStatus === "Submitted";
                const isVerified = submissionStatus === "Verified";
                const needsChanges = submissionStatus === "Changes Requested";

                const isLocked = isSubmitted || isVerified;

                return (
                  <div
                    key={day.id}
                    className="overflow-hidden rounded-2xl border border-[#eee9df] bg-white shadow-sm"
                  >
                    {/* DAY HEADER */}

                    <button
                      type="button"
                      onClick={() => setExpandedDay(isExpanded ? null : day.id)}
                      className="flex w-full flex-col justify-between gap-4 p-5 text-left transition hover:bg-[#fcfbf8] sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white"
                          style={{ backgroundColor: BRAND.navy }}
                        >
                          <BookOpen size={21} />
                        </div>

                        <div>
                          <h3 className="font-bold text-[#1B1934]">
                            {day.title}: {day.tasks[0].title}
                          </h3>
                          <p className="mt-1 text-xs text-gray-500">
                            {day.assignmentName} · {formatDate(day.date)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-auto">
                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${submissionStatusStyles[submissionStatus]}`}
                        >
                          {submissionDisplayStatus(submission)}
                        </span>

                        {isExpanded ? (
                          <ChevronUp size={20} className="text-gray-400" />
                        ) : (
                          <ChevronDown size={20} className="text-gray-400" />
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="space-y-6 border-t border-[#eee9df] p-5 md:p-6">
                        {/* DESCRIPTION */}

                        {day.description && (
                          <div>
                            <h4 className="mb-2 flex items-center gap-2 font-semibold text-[#1B1934]">
                              <BookOpen size={17} color={BRAND.orange} />
                              Description
                            </h4>
                            <p className="text-sm leading-6 text-gray-600">
                              {day.description}
                            </p>
                          </div>
                        )}

                        {/* OBJECTIVES */}

                        {day.objectives.length > 0 && (
                          <div>
                            <h4 className="mb-3 flex items-center gap-2 font-semibold text-[#1B1934]">
                              <Target size={17} color={BRAND.orange} />
                              Learning Objectives
                            </h4>

                            <div className="grid gap-2 sm:grid-cols-2">
                              {day.objectives.map((objective, index) => (
                                <div
                                  key={index}
                                  className="flex items-start gap-2 rounded-xl bg-[#F6F3EC] p-3 text-sm text-gray-600"
                                >
                                  <CheckCircle2
                                    size={16}
                                    className="mt-0.5 shrink-0 text-[#FF5F2E]"
                                  />
                                  {objective}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* TOPICS */}

                        {day.topics.length > 0 && (
                          <div>
                            <h4 className="mb-3 flex items-center gap-2 font-semibold text-[#1B1934]">
                              <Layers size={17} color={BRAND.orange} />
                              Topics Covered
                            </h4>

                            <div className="flex flex-wrap gap-2">
                              {day.topics.map((topic, index) => (
                                <span
                                  key={index}
                                  className="rounded-lg border border-[#eee9df] bg-white px-3 py-2 text-xs font-medium text-[#5F5C72]"
                                >
                                  {topic}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* RESOURCES */}

                        {day.resources.length > 0 && (
                          <div>
                            <h4 className="mb-3 flex items-center gap-2 font-semibold text-[#1B1934]">
                              <FileText size={17} color={BRAND.orange} />
                              Learning Resources
                            </h4>

                            <div className="grid gap-3 sm:grid-cols-2">
                              {day.resources.map((resource, index) => (
                                <a
                                  key={index}
                                  href={resource.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center justify-between gap-3 rounded-xl border border-[#eee9df] p-4 transition hover:border-[#FF5F2E] hover:bg-orange-50/30"
                                >
                                  <div className="flex min-w-0 items-center gap-3">
                                    <div className="rounded-lg bg-orange-50 p-2 text-[#FF5F2E]">
                                      <FileText size={20} />
                                    </div>

                                    <div className="min-w-0">
                                      <p className="truncate text-sm font-semibold text-[#1B1934]">
                                        {resource.title}
                                      </p>
                                      <p className="mt-1 text-xs text-gray-400">
                                        {resource.type}
                                      </p>
                                    </div>
                                  </div>

                                  <ExternalLink
                                    size={17}
                                    className="shrink-0 text-gray-400"
                                  />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* LEARNING TASK */}

                        <div>
                          <h4 className="mb-3 flex items-center gap-2 font-semibold text-[#1B1934]">
                            <ListChecks size={17} color={BRAND.orange} />
                            Learning Task
                          </h4>

                          <div className="space-y-3">
                            {day.tasks.map((task, index) => (
                              <div
                                key={index}
                                className="flex items-start gap-3 rounded-xl bg-[#F6F3EC] p-4"
                              >
                                <Circle
                                  size={18}
                                  className="mt-0.5 shrink-0 text-gray-400"
                                />
                                <div>
                                  <p className="text-sm font-semibold text-[#1B1934]">
                                    {task.title}
                                  </p>
                                  {task.description && (
                                    <p className="mt-1 text-xs leading-5 text-gray-500">
                                      {task.description}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* SUBMISSION */}

                        <div className="rounded-2xl border border-[#eee9df] bg-[#fcfbf8] p-5">
                          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <h4 className="flex items-center gap-2 font-semibold text-[#1B1934]">
                              <Code2 size={19} color={BRAND.orange} />
                              Repository Submission
                            </h4>

                            <span
                              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${submissionStatusStyles[submissionStatus]}`}
                            >
                              {submissionDisplayStatus(submission)}
                            </span>
                          </div>

                          {/* SUBMITTED / VERIFIED */}

                          {isLocked && (
                            <div className="space-y-4">
                              <div className="rounded-xl border border-[#eee9df] bg-white p-4">
                                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
                                  Submitted GitHub Repository
                                </p>

                                {submission.repositoryUrl ? (
                                  <a
                                    href={submission.repositoryUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-3 text-sm font-semibold text-blue-700 hover:text-[#FF5F2E]"
                                  >
                                    <Code2 size={20} className="shrink-0" />

                                    <span className="min-w-0 flex-1 break-all">
                                      {submission.repositoryUrl}
                                    </span>

                                    <ExternalLink
                                      size={17}
                                      className="shrink-0"
                                    />
                                  </a>
                                ) : (
                                  <p className="text-sm text-gray-400">
                                    Repository URL unavailable.
                                  </p>
                                )}
                              </div>

                              {isSubmitted && (
                                <div className="flex items-start gap-2 rounded-xl bg-blue-50 p-4 text-sm text-blue-700">
                                  <Clock3
                                    size={18}
                                    className="mt-0.5 shrink-0"
                                  />
                                  <p>
                                    Your repository has been submitted
                                    successfully. It is waiting for admin
                                    verification. You cannot change the URL
                                    while it is under review.
                                  </p>
                                </div>
                              )}

                              {isVerified && (
                                <div className="flex items-start gap-2 rounded-xl bg-green-50 p-4 text-sm text-green-700">
                                  <ShieldCheck
                                    size={19}
                                    className="mt-0.5 shrink-0"
                                  />
                                  <div>
                                    <p className="font-semibold">
                                      Your submission has been verified!
                                    </p>
                                    <p className="mt-1">
                                      Admin accepted your work successfully.
                                      Your repository is now locked.
                                    </p>
                                  </div>
                                </div>
                              )}

                              {submission.score !== null &&
                                submission.score !== undefined && (
                                  <p className="text-sm font-semibold text-[#1B1934]">
                                    Admin Score: {submission.score}
                                  </p>
                                )}

                              <p className="text-xs text-gray-400">
                                URL editing is disabled after submission.
                              </p>
                            </div>
                          )}

                          {/* PENDING / CHANGES REQUESTED */}

                          {!isLocked && (
                            <div>
                              <label className="mb-5 block max-w-xs text-xs font-semibold text-gray-600">
                                How much have you finished?
                                <select
                                  value={submission.progress}
                                  onChange={(event) =>
                                    saveProgress(
                                      day,
                                      submission,
                                      Number(event.target.value),
                                    )
                                  }
                                  className={`${inputClass} mt-2 font-normal`}
                                >
                                  {PROGRESS_STEPS.map((step) => (
                                    <option key={step} value={step}>
                                      {step === 0 ? "Not started" : `${step}%`}
                                    </option>
                                  ))}
                                </select>
                              </label>

                              {needsChanges && (
                                <div className="mb-4 rounded-xl border border-orange-200 bg-orange-50 p-4">
                                  <p className="flex items-center gap-2 text-sm font-semibold text-orange-800">
                                    <AlertCircle size={17} />
                                    Changes Requested by Admin
                                  </p>

                                  <p className="mt-2 text-sm leading-6 text-orange-700">
                                    {submission.adminFeedback ||
                                      "Please update your repository and resubmit your work."}
                                  </p>

                                  {submission.repositoryUrl && (
                                    <a
                                      href={submission.repositoryUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-orange-800 underline"
                                    >
                                      View Previous Repository
                                      <ExternalLink size={14} />
                                    </a>
                                  )}
                                </div>
                              )}

                              <p className="mb-4 text-xs text-gray-500">
                                {needsChanges
                                  ? "Update your GitHub repository URL after completing the requested changes."
                                  : "Submit your GitHub repository for admin verification."}
                              </p>

                              <label className="mb-2 block text-xs font-semibold text-gray-600">
                                GitHub Repository URL
                              </label>

                              <div className="relative">
                                <Code2
                                  size={17}
                                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                />

                                <input
                                  value={repositoryUrls[day.id] || ""}
                                  onChange={(event) =>
                                    setRepositoryUrls((previous) => ({
                                      ...previous,
                                      [day.id]: event.target.value,
                                    }))
                                  }
                                  placeholder="https://github.com/username/repository"
                                  className={`${inputClass} pl-10`}
                                />
                              </div>

                              <button
                                type="button"
                                onClick={() => handleSubmission(day)}
                                disabled={submittingDay === day.id}
                                className="mt-4 flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                                style={{
                                  backgroundColor: BRAND.orange,
                                }}
                              >
                                {submittingDay === day.id ? (
                                  <>
                                    <Loader2
                                      size={16}
                                      className="animate-spin"
                                    />
                                    Submitting...
                                  </>
                                ) : (
                                  <>
                                    <Send size={16} />
                                    {needsChanges
                                      ? "Resubmit Repository"
                                      : "Submit Repository"}
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          ))}
        </div>

        {/* SUCCESS MESSAGE */}

        {successMessage && (
          <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-xl bg-[#1B1934] px-5 py-4 text-sm font-medium text-white shadow-xl">
            <CheckCircle2 size={18} className="text-green-400" />
            {successMessage}

            <button
              onClick={() => setSuccessMessage("")}
              aria-label="Close notification"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* MOCK INTERVIEW */}

        <div className="rounded-2xl border border-[#eee9df] bg-white p-6 shadow-sm md:p-8">
          <div className="flex items-start gap-4">
            <div className="rounded-2xl bg-orange-50 p-3 text-[#FF5F2E]">
              <ClipboardCheck size={26} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-[#1B1934]">
                Final Mock Interview
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Your final mock interview details will appear here once
                scheduled by the admin.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-1">
            <div className="rounded-xl bg-[#F6F3EC] p-4">
              <p className="text-xs text-gray-500">Interview Status</p>
              <p className="mt-2 font-semibold text-[#1B1934]">
                {interviewStatus}
              </p>
            </div>
          </div>

          {interviewMessage && (
            <p className="mt-3 text-sm text-gray-500">{interviewMessage}</p>
          )}
        </div>

        {/* FOOTER */}

        <div className="pb-5 text-center text-xs text-gray-400">
          A2 Technologies · Intern Learning Portal
        </div>
      </div>
    </div>
  );
}
