import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  Users,
  Search,
  BookOpen,
  CalendarDays,
  Clock,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  FileText,
  Target,
  Layers,
  ListChecks,
  Loader2,
  CheckCircle2,
  AlertCircle,
  X,
  UserCheck,
  GraduationCap,
  ClipboardList,
  UploadCloud,
  File,
  FileArchive,
} from "lucide-react";
import { useNavigate } from "react-router";
import { useSelector } from "react-redux";
import type { RootState } from "../store/store";

import BASE_URL from "../constant";

type AssignmentType = "Daily" | "Module";

type Intern = {
  _id: string;
  fullName?: string;
  name?: string;
  email: string;
  internId?: string;
  department?: string;
};

type Resource = {
  id: string;
  title: string;
  file?: globalThis.File;
  fileName?: string;
  originalName?: string;
  fileUrl?: string;
  publicId?: string;
  fileType?: string;
  fileSize?: number;
  uploading?: boolean;
};

type DayTask = {
  id: string;
  title: string;
  description: string;
  learningObjectives: string;
  topics: string;
  resources: Resource[];
};

type CourseForm = {
  courseName: string;
  description: string;
  startDate: string;
  endDate: string;
  assignmentType: AssignmentType;
};

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx", ".zip"];

const getToday = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset();

  return new Date(date.getTime() - offset * 60000).toISOString().split("T")[0];
};

const createResource = (): Resource => ({
  id: `${Date.now()}-${Math.random()}`,
  title: "",
});

const createTask = (): DayTask => ({
  id: `${Date.now()}-${Math.random()}`,
  title: "",
  description: "",
  learningObjectives: "",
  topics: "",
  resources: [],
});

const initialCourse: CourseForm = {
  courseName: "",
  description: "",
  startDate: "",
  endDate: "",
  assignmentType: "Daily",
};

const getInternName = (intern: Intern) =>
  intern.fullName || intern.name || "Unknown Intern";

const formatFileSize = (bytes?: number) => {
  if (bytes === undefined) return "Unknown size";
  if (bytes < 1024) return `${bytes} Bytes`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const getFileIcon = (fileName?: string) => {
  const extension = fileName
    ?.substring(fileName.lastIndexOf("."))
    .toLowerCase();

  if (extension === ".zip") return FileArchive;
  if (extension === ".pdf") return FileText;

  return File;
};

// The file goes straight to Cloudinary, because the server cannot receive
// large requests on Vercel. The server signs the upload and checks the result.
const uploadToCloudinary = async (file: globalThis.File) => {
  const { data } = await axios.post(
    `${BASE_URL}/learningResourceSignature`,
    {},
    { withCredentials: true },
  );

  const body = new FormData();
  // Saved without .pdf/.zip in its name: Cloudinary blocks links to those by
  // default. The real name is kept in originalName.
  body.append("file", file, "file");
  for (const [key, value] of Object.entries(data.fields)) {
    body.append(key, String(value));
  }

  try {
    const { data: uploaded } = await axios.post(data.uploadUrl, body);
    return {
      publicId: uploaded.public_id,
      version: uploaded.version,
      signature: uploaded.signature,
      originalName: file.name,
      fileType: file.type,
      fileSize: file.size,
    };
  } catch (error) {
    console.error("Cloudinary upload failed:", error);
    throw new Error(`Unable to upload ${file.name}. Please try again.`);
  }
};

export default function AssignLearningTask() {
  const navigate = useNavigate();
  const user = useSelector((state: RootState) => state?.user?.user);

  useEffect(() => {
    if (user === null) {
      navigate("/login", { replace: true });
    }
  }, [user, navigate]);
  const [interns, setInterns] = useState<Intern[]>([]);
  const [selectedInterns, setSelectedInterns] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  const [course, setCourse] = useState<CourseForm>(initialCourse);
  const [days, setDays] = useState<DayTask[]>([createTask()]);

  const [expandedTasks, setExpandedTasks] = useState<string[]>([]);

  const [loadingInterns, setLoadingInterns] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const today = getToday();

  // ==========================================
  // FETCH INTERNS
  // ==========================================

  useEffect(() => {
    const fetchInterns = async () => {
      try {
        setLoadingInterns(true);

        const response = await axios.get(`${BASE_URL}/getAllInterns`, {
          withCredentials: true,
        });

        const data = response.data;

        const internList = Array.isArray(data)
          ? data
          : data.interns || data.users || data.data || [];

        setInterns(internList);
      } catch (err: any) {
        console.error("Fetch interns error:", err);

        setError(
          err.response?.data?.message ||
            "Unable to load interns. Please refresh the page.",
        );
      } finally {
        setLoadingInterns(false);
      }
    };

    fetchInterns();
  }, []);

  // ==========================================
  // FILTER INTERNS
  // ==========================================

  const filteredInterns = useMemo(() => {
    const search = searchTerm.toLowerCase().trim();

    if (!search) return interns;

    return interns.filter((intern) => {
      return (
        getInternName(intern).toLowerCase().includes(search) ||
        (intern.email || "").toLowerCase().includes(search) ||
        (intern.internId || "").toLowerCase().includes(search) ||
        (intern.department || "").toLowerCase().includes(search)
      );
    });
  }, [interns, searchTerm]);

  const allFilteredSelected =
    filteredInterns.length > 0 &&
    filteredInterns.every((intern) => selectedInterns.includes(intern._id));

  // ==========================================
  // COURSE UPDATE
  // ==========================================

  const updateCourse = <K extends keyof CourseForm>(
    field: K,
    value: CourseForm[K],
  ) => {
    setCourse((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // ==========================================
  // INTERN SELECTION
  // ==========================================

  const toggleIntern = (internId: string) => {
    setSelectedInterns((prev) =>
      prev.includes(internId)
        ? prev.filter((id) => id !== internId)
        : [...prev, internId],
    );
  };

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      const filteredIds = filteredInterns.map((intern) => intern._id);

      setSelectedInterns((prev) =>
        prev.filter((id) => !filteredIds.includes(id)),
      );
    } else {
      setSelectedInterns((prev) => [
        ...new Set([...prev, ...filteredInterns.map((intern) => intern._id)]),
      ]);
    }
  };

  const clearSelection = () => {
    setSelectedInterns([]);
  };

  // ==========================================
  // TASK MANAGEMENT
  // ==========================================

  const addTask = () => {
    const newTask = createTask();

    setDays((prev) => [...prev, newTask]);
    setExpandedTasks((prev) => [...prev, newTask.id]);
  };

  const removeTask = (taskId: string) => {
    if (days.length === 1) {
      setError("At least one task is required.");
      return;
    }

    setDays((prev) => prev.filter((task) => task.id !== taskId));
    setExpandedTasks((prev) => prev.filter((id) => id !== taskId));
  };

  const toggleTask = (taskId: string) => {
    setExpandedTasks((prev) =>
      prev.includes(taskId)
        ? prev.filter((id) => id !== taskId)
        : [...prev, taskId],
    );
  };

  const updateTask = <K extends keyof Omit<DayTask, "id">>(
    taskId: string,
    field: K,
    value: DayTask[K],
  ) => {
    setDays((prev) =>
      prev.map((task) =>
        task.id === taskId ? { ...task, [field]: value } : task,
      ),
    );
  };

  // ==========================================
  // RESOURCE MANAGEMENT
  // ==========================================

  const addResource = (taskId: string) => {
    setDays((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              resources: [...task.resources, createResource()],
            }
          : task,
      ),
    );
  };

  const updateResourceTitle = (
    taskId: string,
    resourceId: string,
    value: string,
  ) => {
    setDays((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              resources: task.resources.map((resource) =>
                resource.id === resourceId
                  ? { ...resource, title: value }
                  : resource,
              ),
            }
          : task,
      ),
    );
  };

  const removeResource = (taskId: string, resourceId: string) => {
    setDays((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              resources: task.resources.filter(
                (resource) => resource.id !== resourceId,
              ),
            }
          : task,
      ),
    );
  };

  // ==========================================
  // SELECT FILE - STORE IN REACT STATE
  // ==========================================

  const uploadResource = (
    taskId: string,
    resourceId: string,
    file: globalThis.File,
  ) => {
    setError("");
    setSuccess("");

    const extension = file.name
      .substring(file.name.lastIndexOf("."))
      .toLowerCase();

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      setError("Only PDF, DOC, DOCX and ZIP files are allowed.");
      return;
    }

    if (file.size === 0) {
      setError("Empty files cannot be selected.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("Maximum file size allowed is 10 MB.");
      return;
    }

    // Actual File object is stored in React state.
    setDays((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              resources: task.resources.map((resource) =>
                resource.id === resourceId
                  ? {
                      ...resource,
                      file,
                      originalName: file.name,
                      fileName: file.name,
                      fileType: file.type,
                      fileSize: file.size,
                      uploading: false,
                      fileUrl: undefined,
                      publicId: undefined,
                    }
                  : resource,
              ),
            }
          : task,
      ),
    );
  };

  // ==========================================
  // VALIDATION
  // ==========================================

  const validateForm = () => {
    if (selectedInterns.length === 0) {
      return "Please select at least one intern.";
    }

    if (!course.courseName.trim()) {
      return "Please enter a course name.";
    }

    if (!course.startDate || !course.endDate) {
      return "Please select both start date and end date.";
    }

    if (course.endDate < course.startDate) {
      return "End date must be after or equal to start date.";
    }

    if (days.length === 0) {
      return "Please add at least one task.";
    }

    for (let i = 0; i < days.length; i++) {
      const currentTask = days[i];

      const label =
        course.assignmentType === "Daily" ? `Day ${i + 1}` : `Module ${i + 1}`;

      if (!currentTask.title.trim()) {
        return `${label}: Please enter a task title.`;
      }

      for (const resource of currentTask.resources) {
        if (!resource.title.trim()) {
          return `${label}: Please enter a resource title.`;
        }

        if (!resource.file) {
          return `${label}: Please select a resource file.`;
        }
      }
    }

    return "";
  };

  // ==========================================
  // RESET FORM
  // ==========================================

  const resetForm = () => {
    setCourse(initialCourse);
    setSelectedInterns([]);
    setSearchTerm("");

    const newTask = createTask();

    setDays([newTask]);
    setExpandedTasks([newTask.id]);
  };

  // ==========================================
  // SUBMIT ASSIGNMENT - MULTIPART FORM DATA
  // ==========================================

  const handleSubmit = async () => {
    setError("");
    setSuccess("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

      return;
    }

    try {
      setSubmitting(true);

      const formData = new FormData();

      // 1. Assignment details
      formData.append("courseName", course.courseName.trim());
      formData.append("description", course.description.trim());
      formData.append("startDate", course.startDate);
      formData.append("endDate", course.endDate);
      formData.append("assignmentType", course.assignmentType);
      formData.append("totalDays", String(days.length));

      // 2. Selected interns
      formData.append("internIds", JSON.stringify(selectedInterns));

      // 3. Upload the files and prepare the tasks
      const formTasks = [];

      for (const [index, item] of days.entries()) {
        const resources = [];

        for (const resource of item.resources) {
          if (!resource.file) {
            throw new Error(
              `Please select a file for ${resource.title || "resource"}.`,
            );
          }

          resources.push({
            title: resource.title.trim(),
            upload: await uploadToCloudinary(resource.file),
          });
        }

        formTasks.push({
          dayNumber: index + 1,
          title: item.title.trim(),
          description: item.description.trim(),

          learningObjectives: item.learningObjectives
            .split("\n")
            .map((value) => value.trim())
            .filter(Boolean),

          topics: item.topics
            .split("\n")
            .map((value) => value.trim())
            .filter(Boolean),

          resources,
        });
      }

      // 4. Append tasks JSON
      formData.append("tasks", JSON.stringify(formTasks));

      // 5. API call
      const response = await axios.post(
        `${BASE_URL}/assignLearningTask`,
        formData,
        {
          withCredentials: true,
        },
      );

      // 6. Handle response
      if (response.data?.success) {
        setSuccess(
          response.data.message || "Learning plan assigned successfully!",
        );

        console.log("Assignment Created:", response.data);

        console.log("Total Assigned:", response.data.totalAssigned);

        resetForm();

        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });
      } else {
        setError(response.data?.message || "Unable to assign learning plan.");

        window.scrollTo({
          top: 0,
          behavior: "smooth",
        });
      }
    } catch (err: any) {
      console.error("Assignment creation failed:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to create assignment. Please try again.",
      );

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // ==========================================
  // SUMMARY DATA
  // ==========================================

  const selectedInternDetails = interns.filter((intern) =>
    selectedInterns.includes(intern._id),
  );

  const taskLabel = (index: number) =>
    course.assignmentType === "Daily"
      ? `Day ${index + 1}`
      : `Module ${index + 1}`;

  const totalResources = days.reduce(
    (total, task) => total + task.resources.length,
    0,
  );

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-surface px-4 py-3 text-sm text-ink outline-none transition placeholder:text-gray-400 focus:border-[#FF5F2E] focus:ring-2 focus:ring-orange-100";

  const labelClass = "mb-2 block text-sm font-semibold text-ink";

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="min-h-screen bg-surface p-4 md:p-7">
      <div className="mx-auto max-w-7xl space-y-7">
        {/* HEADER */}

        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#FF5F2E]">
              <GraduationCap size={17} />
              Learning Management
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-ink md:text-3xl">
              Assign Learning Plan
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Create structured learning plans and assign them to interns.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-card px-4 py-3 shadow-sm">
            <div className="rounded-xl bg-orange-50 p-2.5 text-[#FF5F2E]">
              <ClipboardList size={21} />
            </div>

            <div>
              <p className="text-xs text-gray-500">Total Tasks</p>
              <p className="text-lg font-bold text-ink">{days.length}</p>
            </div>
          </div>
        </div>

        {/* ALERTS */}

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <p className="flex-1">{error}</p>
            <button
              type="button"
              onClick={() => setError("")}
              className="text-red-500 hover:text-red-700"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
            <p className="flex-1">{success}</p>
            <button
              type="button"
              onClick={() => setSuccess("")}
              className="text-green-600 hover:text-green-800"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* INTERN SELECTION */}

        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-card shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-gray-200 p-5 md:flex-row md:items-center">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-orange-50 p-3 text-[#FF5F2E]">
                <Users size={21} />
              </div>

              <div>
                <h2 className="font-bold text-ink">Select Interns</h2>
                <p className="mt-1 text-xs text-gray-500">
                  Choose interns who should receive this learning plan.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="rounded-full bg-orange-50 px-3 py-1.5 text-xs font-bold text-[#FF5F2E]">
                {selectedInterns.length} Selected
              </span>

              <button
                type="button"
                onClick={clearSelection}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-gray-500 transition hover:bg-gray-100"
              >
                Clear All
              </button>
            </div>
          </div>

          <div className="space-y-4 p-5">
            <div className="flex flex-col gap-3 md:flex-row">
              <div className="relative flex-1">
                <Search
                  size={18}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by name, email, ID or department..."
                  className={`${inputClass} pl-11`}
                />
              </div>

              <button
                type="button"
                onClick={toggleSelectAll}
                disabled={filteredInterns.length === 0}
                className="rounded-xl border border-ink px-5 py-3 text-sm font-semibold text-ink transition hover:bg-navy hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                {allFilteredSelected ? "Deselect All" : "Select All"}
              </button>
            </div>

            {loadingInterns ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-gray-500">
                <Loader2 size={20} className="animate-spin" />
                Loading interns...
              </div>
            ) : filteredInterns.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 py-12 text-center">
                <Users size={28} className="mx-auto mb-2 text-gray-300" />
                <p className="text-sm font-semibold text-gray-600">
                  No interns found
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  Try searching with another keyword.
                </p>
              </div>
            ) : (
              <div className="grid max-h-[360px] grid-cols-1 gap-3 overflow-y-auto pr-1 md:grid-cols-2 lg:grid-cols-3">
                {filteredInterns.map((intern) => {
                  const selected = selectedInterns.includes(intern._id);

                  return (
                    <button
                      type="button"
                      key={intern._id}
                      onClick={() => toggleIntern(intern._id)}
                      className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                        selected
                          ? "border-[#FF5F2E] bg-orange-50"
                          : "border-gray-200 bg-surface hover:border-gray-300 hover:bg-gray-50"
                      }`}
                    >
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                          selected
                            ? "bg-[#FF5F2E] text-white"
                            : "bg-gray-100 text-ink"
                        }`}
                      >
                        {getInternName(intern).charAt(0).toUpperCase()}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-ink">
                          {getInternName(intern)}
                        </p>

                        <p className="truncate text-xs text-gray-500">
                          {intern.email}
                        </p>

                        <p className="mt-1 text-[11px] text-gray-400">
                          {intern.internId || "Intern"}
                          {intern.department ? ` • ${intern.department}` : ""}
                        </p>
                      </div>

                      <div
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          selected
                            ? "border-[#FF5F2E] bg-[#FF5F2E] text-white"
                            : "border-gray-300"
                        }`}
                      >
                        {selected && <CheckCircle2 size={14} />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {selectedInternDetails.length > 0 && (
              <div className="border-t border-gray-200 pt-4">
                <p className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-500">
                  Selected Interns
                </p>

                <div className="flex flex-wrap gap-2">
                  {selectedInternDetails.map((intern) => (
                    <span
                      key={intern._id}
                      className="inline-flex items-center gap-2 rounded-lg bg-orange-50 px-3 py-2 text-xs font-semibold text-ink"
                    >
                      <UserCheck size={14} className="text-[#FF5F2E]" />
                      {getInternName(intern)}

                      <button
                        type="button"
                        onClick={() => toggleIntern(intern._id)}
                        className="text-gray-400 hover:text-red-500"
                      >
                        <X size={14} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* COURSE DETAILS */}

        <section className="rounded-2xl border border-gray-200 bg-card shadow-sm">
          <div className="flex items-center gap-3 border-b border-gray-200 p-5">
            <div className="rounded-xl bg-orange-50 p-3 text-[#FF5F2E]">
              <BookOpen size={21} />
            </div>

            <div>
              <h2 className="font-bold text-ink">Course Details</h2>
              <p className="mt-1 text-xs text-gray-500">
                Provide basic information about this assignment.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 p-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className={labelClass}>
                Course Name <span className="text-red-500">*</span>
              </label>

              <input
                value={course.courseName}
                onChange={(e) => updateCourse("courseName", e.target.value)}
                placeholder="e.g. Full Stack Web Development"
                className={inputClass}
              />
            </div>

            <div className="md:col-span-2">
              <label className={labelClass}>Assignment Description</label>

              <textarea
                rows={3}
                value={course.description}
                onChange={(e) => updateCourse("description", e.target.value)}
                placeholder="Briefly explain what interns will learn..."
                className={`${inputClass} resize-none`}
              />
            </div>

            {/* ASSIGNMENT TYPE */}

            <div className="md:col-span-2">
              <label className={labelClass}>
                Assignment Structure <span className="text-red-500">*</span>
              </label>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {(["Daily", "Module"] as AssignmentType[]).map((type) => {
                  const active = course.assignmentType === type;
                  const TypeIcon = type === "Daily" ? CalendarDays : Layers;

                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => updateCourse("assignmentType", type)}
                      className={`rounded-xl border p-4 text-left transition ${
                        active
                          ? "border-[#FF5F2E] bg-orange-50 ring-2 ring-orange-100"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div
                            className={`rounded-xl p-2.5 ${
                              active
                                ? "bg-[#FF5F2E] text-white"
                                : "bg-gray-100 text-gray-500"
                            }`}
                          >
                            <TypeIcon size={20} />
                          </div>

                          <div>
                            <p className="font-bold text-ink">
                              {type === "Daily" ? "Daily Tasks" : "Modules"}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              {type === "Daily"
                                ? "Day 1, Day 2, Day 3..."
                                : "Module 1, Module 2..."}
                            </p>
                          </div>
                        </div>

                        {active && (
                          <CheckCircle2 size={20} className="text-[#FF5F2E]" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* DATES */}

            <div>
              <label className={labelClass}>
                Start Date <span className="text-red-500">*</span>
              </label>

              <input
                type="date"
                min={today}
                value={course.startDate}
                onChange={(e) => updateCourse("startDate", e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                End Date <span className="text-red-500">*</span>
              </label>

              <input
                type="date"
                min={course.startDate || today}
                value={course.endDate}
                onChange={(e) => updateCourse("endDate", e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
        </section>

        {/* LEARNING PLAN */}

        <section className="rounded-2xl border border-gray-200 bg-card shadow-sm">
          <div className="flex flex-col justify-between gap-4 border-b border-gray-200 p-5 md:flex-row md:items-center">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-orange-50 p-3 text-[#FF5F2E]">
                {course.assignmentType === "Daily" ? (
                  <CalendarDays size={21} />
                ) : (
                  <Layers size={21} />
                )}
              </div>

              <div>
                <h2 className="font-bold text-ink">
                  {course.assignmentType === "Daily"
                    ? "Daily Learning Plan"
                    : "Module Learning Plan"}
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  Add objectives, topics and learning materials.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={addTask}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF5F2E] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#e94f22]"
            >
              <Plus size={17} />
              Add {course.assignmentType === "Daily" ? "Day" : "Module"}
            </button>
          </div>

          <div className="space-y-4 p-5">
            {days.map((task, index) => {
              const expanded = expandedTasks.includes(task.id);

              return (
                <div
                  key={task.id}
                  className="overflow-hidden rounded-xl border border-gray-200"
                >
                  <div
                    className={`flex items-center justify-between gap-3 p-4 transition ${
                      expanded ? "bg-surface" : "bg-card"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy text-sm font-bold text-white">
                        {index + 1}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-ink">
                            {taskLabel(index)}
                          </span>

                          <span className="rounded-md bg-orange-50 px-2 py-1 text-[10px] font-bold uppercase text-[#FF5F2E]">
                            Learning Task
                          </span>
                        </div>

                        <p className="mt-1 truncate text-xs text-gray-500">
                          {task.title || "Untitled task"}
                        </p>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => removeTask(task.id)}
                        className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-500"
                        title="Remove task"
                      >
                        <Trash2 size={17} />
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                      >
                        {expanded ? (
                          <ChevronUp size={19} />
                        ) : (
                          <ChevronDown size={19} />
                        )}
                      </button>
                    </div>
                  </div>

                  {expanded && (
                    <div className="space-y-5 border-t border-gray-200 p-5">
                      <div>
                        <label className={labelClass}>
                          Task Title <span className="text-red-500">*</span>
                        </label>

                        <input
                          value={task.title}
                          onChange={(e) =>
                            updateTask(task.id, "title", e.target.value)
                          }
                          placeholder="Enter task title"
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>Description</label>

                        <textarea
                          rows={3}
                          value={task.description}
                          onChange={(e) =>
                            updateTask(task.id, "description", e.target.value)
                          }
                          placeholder="Describe what the intern needs to learn or complete..."
                          className={`${inputClass} resize-none`}
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <div>
                          <label className={labelClass}>
                            <span className="inline-flex items-center gap-2">
                              <Target size={16} className="text-[#FF5F2E]" />
                              Learning Objectives
                            </span>
                          </label>

                          <textarea
                            rows={5}
                            value={task.learningObjectives}
                            onChange={(e) =>
                              updateTask(
                                task.id,
                                "learningObjectives",
                                e.target.value,
                              )
                            }
                            placeholder={
                              "Understand HTML structure\nLearn semantic elements\nCreate basic web pages"
                            }
                            className={`${inputClass} resize-none`}
                          />

                          <p className="mt-1.5 text-xs text-gray-400">
                            Enter one objective per line.
                          </p>
                        </div>

                        <div>
                          <label className={labelClass}>
                            <span className="inline-flex items-center gap-2">
                              <ListChecks
                                size={16}
                                className="text-[#FF5F2E]"
                              />
                              Topics
                            </span>
                          </label>

                          <textarea
                            rows={5}
                            value={task.topics}
                            onChange={(e) =>
                              updateTask(task.id, "topics", e.target.value)
                            }
                            placeholder={
                              "HTML elements\nForms and inputs\nSemantic HTML"
                            }
                            className={`${inputClass} resize-none`}
                          />

                          <p className="mt-1.5 text-xs text-gray-400">
                            Enter one topic per line.
                          </p>
                        </div>
                      </div>

                      {/* LEARNING RESOURCES */}

                      <div className="rounded-xl border border-gray-200 bg-surface p-4">
                        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                          <div className="flex items-center gap-2">
                            <div className="rounded-lg bg-orange-50 p-2 text-[#FF5F2E]">
                              <FileText size={18} />
                            </div>

                            <div>
                              <h3 className="text-sm font-bold text-ink">
                                Learning Resources
                              </h3>

                              <p className="mt-1 text-xs text-gray-500">
                                Select documents from your computer. Files will
                                upload when you assign the plan.
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => addResource(task.id)}
                            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#FF5F2E] px-3 py-2 text-xs font-bold text-[#FF5F2E] transition hover:bg-orange-50"
                          >
                            <Plus size={15} />
                            Add Resource
                          </button>
                        </div>

                        {task.resources.length === 0 ? (
                          <div className="rounded-lg border border-dashed border-gray-300 bg-card py-7 text-center">
                            <UploadCloud
                              size={25}
                              className="mx-auto mb-2 text-gray-300"
                            />

                            <p className="text-xs font-semibold text-gray-500">
                              No resources added
                            </p>

                            <p className="mt-1 text-[11px] text-gray-400">
                              Click Add Resource to select learning materials.
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {task.resources.map((resource, resourceIndex) => {
                              const ResourceIcon = getFileIcon(
                                resource.originalName,
                              );

                              return (
                                <div
                                  key={resource.id}
                                  className="rounded-xl border border-gray-200 bg-card p-3"
                                >
                                  <div className="mb-3 flex items-center justify-between">
                                    <span className="text-xs font-bold text-ink">
                                      Resource {resourceIndex + 1}
                                    </span>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        removeResource(task.id, resource.id)
                                      }
                                      disabled={submitting}
                                      className="rounded-lg p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-40"
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  </div>

                                  <div>
                                    <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                                      Resource Title
                                    </label>

                                    <input
                                      value={resource.title}
                                      onChange={(e) =>
                                        updateResourceTitle(
                                          task.id,
                                          resource.id,
                                          e.target.value,
                                        )
                                      }
                                      disabled={submitting}
                                      placeholder="Enter resource title"
                                      className={inputClass}
                                    />
                                  </div>

                                  <label
                                    className={`mt-3 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-surface p-5 text-center transition ${
                                      submitting
                                        ? "cursor-not-allowed opacity-70"
                                        : "cursor-pointer hover:border-[#FF5F2E] hover:bg-orange-50"
                                    }`}
                                  >
                                    <input
                                      type="file"
                                      accept=".pdf,.doc,.docx,.zip"
                                      className="hidden"
                                      disabled={submitting}
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];

                                        if (file) {
                                          uploadResource(
                                            task.id,
                                            resource.id,
                                            file,
                                          );
                                        }

                                        // Allows selecting the same file again.
                                        e.target.value = "";
                                      }}
                                    />

                                    {resource.file ? (
                                      <>
                                        <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-green-600">
                                          <ResourceIcon size={24} />
                                        </div>

                                        <p className="max-w-full break-all text-xs font-bold text-ink">
                                          {resource.file.name}
                                        </p>

                                        <p className="mt-1 text-[11px] text-gray-500">
                                          {formatFileSize(resource.file.size)}
                                        </p>

                                        <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-green-600">
                                          <CheckCircle2 size={13} />
                                          Ready to upload
                                        </span>

                                        <p className="mt-2 text-[11px] font-semibold text-[#FF5F2E]">
                                          Click to replace file
                                        </p>
                                      </>
                                    ) : (
                                      <>
                                        <UploadCloud
                                          size={27}
                                          className="mb-2 text-[#FF5F2E]"
                                        />

                                        <p className="text-xs font-bold text-ink">
                                          Choose a file
                                        </p>

                                        <p className="mt-1 text-[11px] text-gray-400">
                                          PDF, DOC, DOCX, ZIP
                                        </p>

                                        <p className="mt-1 text-[11px] text-gray-400">
                                          Maximum file size: 10 MB
                                        </p>
                                      </>
                                    )}
                                  </label>

                                  {resource.file && (
                                    <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-orange-50 px-3 py-2">
                                      <p className="text-[11px] text-ink">
                                        File stored in frontend state
                                      </p>

                                      <span className="shrink-0 text-[10px] font-bold text-[#FF5F2E]">
                                        Not uploaded yet
                                      </span>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="border-t border-gray-200 bg-surface p-4">
            <button
              type="button"
              onClick={addTask}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 py-3 text-sm font-semibold text-gray-600 transition hover:border-[#FF5F2E] hover:bg-orange-50 hover:text-[#FF5F2E]"
            >
              <Plus size={17} />
              Add Another {course.assignmentType === "Daily" ? "Day" : "Module"}
            </button>
          </div>
        </section>

        {/* ASSIGNMENT SUMMARY */}

        <section className="rounded-2xl border border-gray-200 bg-card p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <ClipboardList size={19} className="text-[#FF5F2E]" />
            <h2 className="font-bold text-ink">Assignment Summary</h2>
          </div>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="rounded-xl bg-surface p-4">
              <p className="text-xs text-gray-500">Selected Interns</p>
              <p className="mt-2 text-2xl font-bold text-ink">
                {selectedInterns.length}
              </p>
            </div>

            <div className="rounded-xl bg-surface p-4">
              <p className="text-xs text-gray-500">Total Tasks</p>
              <p className="mt-2 text-2xl font-bold text-ink">
                {days.length}
              </p>
            </div>

            <div className="rounded-xl bg-surface p-4">
              <p className="text-xs text-gray-500">Structure</p>
              <p className="mt-2 text-lg font-bold text-ink">
                {course.assignmentType}
              </p>
            </div>

            <div className="rounded-xl bg-surface p-4">
              <p className="text-xs text-gray-500">Resources</p>
              <p className="mt-2 text-2xl font-bold text-ink">
                {totalResources}
              </p>
            </div>
          </div>

          {course.startDate && course.endDate && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-gray-500">
              <Clock size={15} className="text-[#FF5F2E]" />
              <span>
                {course.startDate} to {course.endDate}
              </span>
            </div>
          )}
        </section>

        {/* SUBMIT */}

        <div className="flex flex-col-reverse justify-end gap-3 pb-8 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              resetForm();
              setError("");
              setSuccess("");
            }}
            disabled={submitting}
            className="rounded-xl border border-gray-300 bg-surface px-6 py-3 text-sm font-bold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
          >
            Reset Form
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || loadingInterns}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF5F2E] px-7 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#e94f22] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Uploading Resources & Assigning...
              </>
            ) : (
              <>
                <CheckCircle2 size={18} />
                Assign Learning Plan
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
