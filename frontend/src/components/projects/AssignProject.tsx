import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import {
  Users,
  FolderKanban,
  FolderPlus,
  Search,
  Plus,
  ChevronDown,
  ChevronUp,
  Trash2,
  CalendarDays,
  Clock3,
  CheckCircle2,
  RotateCcw,
  Send,
  Code2,
  ClipboardList,
  Sparkles,
  X,
  Copy,
  UserRound,
  ListTodo,
  CircleCheck,
  AlertCircle,
  Loader2,
} from "lucide-react";

import BASE_URL from "../constant";
import { useNavigate } from "react-router";
import { useSelector } from "react-redux";
import type { RootState } from "../store/store";

type Intern = {
  id: string;
  name: string;
  email: string;
  department: string;
  internCode: string;
  avatar: string;
};

type Task = {
  id: string;
  title: string;
  description: string;
  expanded: boolean;
};

type TaskAssignments = Record<string, Task[]>;

type BackendIntern = {
  _id: string;
  fullName?: string;
  name?: string;
  email?: string;
  personalDetails?: {
    internId?: string;
  };
  academicDetails?: {
    department?: string;
  };
  department?: string;
};

const createTask = (): Task => ({
  id: crypto.randomUUID(),
  title: "",
  description: "",
  expanded: true,
});

export default function AssignProject() {
  const navigate = useNavigate();
  const user = useSelector((state: RootState) => state?.user?.user);

  useEffect(() => {
    if (user === null) {
      navigate("/login", { replace: true });
    }
  }, [user, navigate]);
  const [interns, setInterns] = useState<Intern[]>([]);
  const [isLoadingInterns, setIsLoadingInterns] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [selectedInterns, setSelectedInterns] = useState<string[]>([]);
  const [search, setSearch] = useState("");

  const [projectName, setProjectName] = useState("");
  const [description, setDescription] = useState("");
  const [duration, setDuration] = useState("30");
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [technology, setTechnology] = useState("");

  const [assignments, setAssignments] = useState<TaskAssignments>({});

  const [activeIntern, setActiveIntern] = useState("");
  const [copySource, setCopySource] = useState("");
  const [showCopy, setShowCopy] = useState(false);

  const [errors, setErrors] = useState<string[]>([]);
  const [success, setSuccess] = useState(false);

  // ==========================================
  // FETCH INTERNS
  // ==========================================

  const fetchInterns = async () => {
    try {
      setIsLoadingInterns(true);

      const response = await axios.get(`${BASE_URL}/getAllInterns`, {
        withCredentials: true,
      });

      const data = response.data;

      const backendInterns: BackendIntern[] =
        data.interns || data.users || data.data || [];

      if (!Array.isArray(backendInterns)) {
        throw new Error("Invalid intern response from server.");
      }

      const formattedInterns: Intern[] = backendInterns.map((intern) => {
        const name = intern.fullName || intern.name || "Unnamed Intern";

        return {
          id: intern._id,
          name,
          email: intern.email || "",
          department:
            intern.academicDetails?.department ||
            intern.department ||
            "Department not specified",
          internCode: intern.personalDetails?.internId || "",
          avatar: name.charAt(0).toUpperCase(),
        };
      });

      setInterns(formattedInterns);
    } catch (error) {
      console.error("FETCH INTERNS ERROR:", error);

      if (axios.isAxiosError(error)) {
        toast.error(
          error.response?.data?.message || "Unable to fetch interns.",
        );
      } else {
        toast.error(
          error instanceof Error ? error.message : "Unable to fetch interns.",
        );
      }
    } finally {
      setIsLoadingInterns(false);
    }
  };

  useEffect(() => {
    fetchInterns();
  }, []);

  // ==========================================
  // DERIVED DATA
  // ==========================================

  const filteredInterns = useMemo(() => {
    return interns.filter((intern) =>
      `${intern.name} ${intern.email} ${intern.internCode} ${intern.department}`
        .toLowerCase()
        .includes(search.toLowerCase()),
    );
  }, [interns, search]);

  const allSelected =
    filteredInterns.length > 0 &&
    filteredInterns.every((intern) => selectedInterns.includes(intern.id));

  const selectedInternDetails = interns.filter((intern) =>
    selectedInterns.includes(intern.id),
  );

  const totalTasks = selectedInterns.reduce(
    (total, id) => total + (assignments[id]?.length || 0),
    0,
  );

  const completedTaskDetails = selectedInterns.reduce(
    (total, id) =>
      total +
      (assignments[id] || []).filter((task) => task.title.trim()).length,
    0,
  );

  const currentIntern = interns.find((intern) => intern.id === activeIntern);

  const currentTasks = assignments[activeIntern] || [];

  // ==========================================
  // INTERN SELECTION
  // ==========================================

  const toggleIntern = (id: string) => {
    setSelectedInterns((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];

      if (!next.includes(activeIntern)) {
        setActiveIntern(next[0] || "");
      } else if (!activeIntern && next.length) {
        setActiveIntern(next[0]);
      }

      return next;
    });

    setSuccess(false);
    setErrors([]);
  };

  const toggleAll = () => {
    if (allSelected) {
      const remaining = selectedInterns.filter(
        (id) => !filteredInterns.some((intern) => intern.id === id),
      );

      setSelectedInterns(remaining);

      if (!remaining.includes(activeIntern)) {
        setActiveIntern(remaining[0] || "");
      }
    } else {
      const next = Array.from(
        new Set([
          ...selectedInterns,
          ...filteredInterns.map((intern) => intern.id),
        ]),
      );

      setSelectedInterns(next);

      if (!activeIntern) {
        setActiveIntern(next[0] || "");
      }
    }

    setSuccess(false);
  };

  const clearSelection = () => {
    setSelectedInterns([]);
    setActiveIntern("");
    setSuccess(false);
  };

  // ==========================================
  // TASK MANAGEMENT
  // ==========================================

  const addTask = (internId: string) => {
    setAssignments((prev) => ({
      ...prev,
      [internId]: [...(prev[internId] || []), createTask()],
    }));

    setSuccess(false);
  };

  const updateTask = (
    internId: string,
    taskId: string,
    field: "title" | "description",
    value: string,
  ) => {
    setAssignments((prev) => ({
      ...prev,
      [internId]: (prev[internId] || []).map((task) =>
        task.id === taskId ? { ...task, [field]: value } : task,
      ),
    }));

    setSuccess(false);
  };

  const toggleTask = (internId: string, taskId: string) => {
    setAssignments((prev) => ({
      ...prev,
      [internId]: (prev[internId] || []).map((task) =>
        task.id === taskId ? { ...task, expanded: !task.expanded } : task,
      ),
    }));
  };

  const deleteTask = (internId: string, taskId: string) => {
    setAssignments((prev) => ({
      ...prev,
      [internId]: (prev[internId] || []).filter((task) => task.id !== taskId),
    }));

    setSuccess(false);
  };

  const copyTasks = () => {
    if (!copySource || copySource === activeIntern) {
      return;
    }

    const sourceTasks = assignments[copySource] || [];

    const copiedTasks = sourceTasks.map((task) => ({
      ...task,
      id: crypto.randomUUID(),
      expanded: false,
    }));

    setAssignments((prev) => ({
      ...prev,
      [activeIntern]: copiedTasks,
    }));

    setShowCopy(false);
    setCopySource("");
    setSuccess(false);

    toast.success("Tasks copied successfully.");
  };

  // ==========================================
  // RESET FORM
  // ==========================================

  const resetForm = () => {
    setSelectedInterns([]);
    setActiveIntern("");
    setProjectName("");
    setDescription("");
    setDuration("30");
    setStartDate("");
    setDueDate("");
    setTechnology("");
    setAssignments({});
    setSuccess(false);
    setErrors([]);
    setCopySource("");
    setShowCopy(false);
  };

  // ==========================================
  // VALIDATION
  // ==========================================

  const validateForm = () => {
    const validationErrors: string[] = [];

    if (!selectedInterns.length) {
      validationErrors.push("Select at least one intern.");
    }

    if (!projectName.trim()) {
      validationErrors.push("Enter the project name.");
    }

    if (!description.trim()) {
      validationErrors.push("Enter the project description.");
    }

    if (!startDate || !dueDate) {
      validationErrors.push("Select project start date and due date.");
    }

    if (startDate && dueDate && new Date(dueDate) < new Date(startDate)) {
      validationErrors.push("Due date cannot be earlier than start date.");
    }

    if (!technology.trim()) {
      validationErrors.push("Enter at least one technology.");
    }

    selectedInterns.forEach((id) => {
      const intern = interns.find((item) => item.id === id);

      const tasks = assignments[id] || [];

      if (!tasks.length) {
        validationErrors.push(`${intern?.name || id}: Add at least one task.`);
      } else if (tasks.some((task) => !task.title.trim())) {
        validationErrors.push(
          `${intern?.name || id}: Complete all task titles.`,
        );
      }
    });

    return validationErrors;
  };

  // ==========================================
  // ASSIGN PROJECT API
  // ==========================================

  const handleAssign = async () => {
    const validationErrors = validateForm();

    if (validationErrors.length) {
      setErrors(validationErrors);
      setSuccess(false);
      return;
    }

    try {
      setIsSubmitting(true);
      setErrors([]);
      setSuccess(false);

      // Each task is linked to its intern MongoDB ID.
      const formattedTasks = selectedInterns.flatMap((internId) =>
        (assignments[internId] || []).map((task) => ({
          title: task.title.trim(),
          description: task.description.trim(),
          assignedTo: internId,
        })),
      );

      const technologies = technology
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

      const payload = {
        projectName: projectName.trim(),
        description: description.trim(),
        internIds: selectedInterns,
        startDate,
        endDate: dueDate,
        technologies,
        tasks: formattedTasks,
      };

      console.log("PROJECT ASSIGNMENT PAYLOAD:", payload);

      const response = await axios.post(`${BASE_URL}/assignProject`, payload, {
        withCredentials: true,
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.data?.success) {
        throw new Error(response.data?.message || "Project assignment failed.");
      }

      toast.success(response.data?.message || "Project assigned successfully!");

      setSuccess(true);

      // Refresh interns if needed.
      // Reset the form after successful assignment.
      setTimeout(() => {
        resetForm();
      }, 1200);
    } catch (error) {
      console.error("ASSIGN PROJECT ERROR:", error);

      let message = "Unable to assign project. Please try again.";

      if (axios.isAxiosError(error)) {
        console.error("BACKEND RESPONSE:", error.response?.data);

        console.error("STATUS:", error.response?.status);

        message =
          error.response?.data?.message ||
          error.response?.data?.error ||
          error.message ||
          message;
      } else if (error instanceof Error) {
        message = error.message;
      }

      toast.error(message);
      setErrors([message]);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F3EB]">
      {/* HEADER */}
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1B1934] text-white">
              <FolderPlus size={17} />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF5F2E]">
              Project Management
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#1B1934] sm:text-3xl">
            Assign Project
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Assign individual responsibilities to your interns.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start rounded-2xl border border-gray-200 bg-white px-4 py-3 shadow-sm sm:self-auto">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF0E9] text-[#FF5F2E]">
            <Users size={20} />
          </div>
          <div>
            <p className="text-[11px] text-gray-400">Selected Interns</p>
            <p className="text-xl font-bold text-[#1B1934]">
              {selectedInterns.length}
            </p>
          </div>
        </div>
      </div>

      {/* MAIN LAYOUT */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[0.85fr_1.75fr]">
        {/* LEFT PANEL */}
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-100 p-5">
            <div>
              <h2 className="text-sm font-bold text-[#1B1934]">
                Select Interns
              </h2>
              <p className="mt-1 text-xs text-gray-400">
                Choose project recipients
              </p>
            </div>

            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0E9] text-[#FF5F2E]">
              <Users size={18} />
            </div>
          </div>

          <div className="border-b border-gray-100 p-4">
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email or ID..."
                className="w-full rounded-xl border border-gray-200 bg-[#FAFAF9] py-3 pl-10 pr-4 text-xs outline-none transition focus:border-[#FF5F2E] focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div className="mt-3 flex items-center justify-between">
              <button
                type="button"
                onClick={toggleAll}
                className="text-xs font-semibold text-[#FF5F2E] hover:underline"
              >
                {allSelected ? "Deselect all" : "Select all"}
              </button>

              <button
                type="button"
                onClick={clearSelection}
                className="text-xs text-gray-400 hover:text-gray-700"
              >
                Clear selection
              </button>
            </div>
          </div>

          <div className="p-3">
            <div className="mb-3 flex items-center gap-2 px-1 text-[11px] text-gray-400">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              {isLoadingInterns
                ? "Loading interns..."
                : `${filteredInterns.length} interns available`}
            </div>

            {isLoadingInterns ? (
              <div className="flex justify-center py-12">
                <Loader2 size={26} className="animate-spin text-[#FF5F2E]" />
              </div>
            ) : (
              <div className="space-y-2">
                {filteredInterns.map((intern) => {
                  const selected = selectedInterns.includes(intern.id);

                  const count = assignments[intern.id]?.length || 0;

                  return (
                    <button
                      type="button"
                      key={intern.id}
                      onClick={() => toggleIntern(intern.id)}
                      className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                        selected
                          ? "border-[#FF5F2E] bg-[#FFF8F4]"
                          : "border-gray-100 bg-white hover:border-gray-300 hover:bg-gray-50"
                      }`}
                    >
                      <div
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? "border-[#FF5F2E] bg-[#FF5F2E]"
                            : "border-gray-300"
                        }`}
                      >
                        {selected && (
                          <CheckCircle2 size={12} className="text-white" />
                        )}
                      </div>

                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1B1934] text-sm font-bold text-white">
                        {intern.avatar}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-[#1B1934]">
                          {intern.name}
                        </p>
                        <p className="mt-1 truncate text-[11px] text-gray-500">
                          {intern.email}
                        </p>
                        <p className="mt-1 text-[10px] text-gray-400">
                          {intern.internCode || "No Intern ID"} ·{" "}
                          {intern.department}
                        </p>
                      </div>

                      {selected && (
                        <div className="text-right">
                          <CheckCircle2
                            size={17}
                            className="ml-auto text-[#FF5F2E]"
                          />
                          <p className="mt-1 text-[9px] font-semibold text-gray-400">
                            {count} Tasks
                          </p>
                        </div>
                      )}
                    </button>
                  );
                })}

                {!filteredInterns.length && (
                  <div className="py-10 text-center">
                    <Users size={28} className="mx-auto mb-2 text-gray-300" />
                    <p className="text-sm font-medium text-gray-500">
                      No interns found
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="border-t border-gray-100 bg-[#FAFAF9] px-5 py-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">Selected recipients</span>
              <span className="rounded-full bg-[#FFF0E9] px-3 py-1 text-xs font-bold text-[#FF5F2E]">
                {selectedInterns.length} Selected
              </span>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL */}
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-gray-100 p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF0E9] text-[#FF5F2E]">
              <FolderKanban size={20} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#1B1934]">
                Project Details
              </h2>
              <p className="mt-1 text-xs text-gray-400">
                Configure project information and individual tasks.
              </p>
            </div>
          </div>

          <div className="space-y-6 p-5 sm:p-6">
            {/* PROJECT INFORMATION */}
            <div>
              <div className="mb-4 flex items-center gap-2">
                <div className="h-5 w-1 rounded-full bg-[#FF5F2E]" />
                <h3 className="text-sm font-bold text-[#1B1934]">
                  Project Information
                </h3>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-xs font-semibold text-gray-600">
                    Project Name *
                  </label>
                  <input
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="Example: E-Commerce Website"
                    className="w-full rounded-xl border border-gray-200 bg-[#FAFAF9] px-4 py-3 text-sm outline-none focus:border-[#FF5F2E] focus:ring-2 focus:ring-orange-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold text-gray-600">
                    Project Description *
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    placeholder="Describe project objectives and expected outcomes..."
                    className="w-full resize-none rounded-xl border border-gray-200 bg-[#FAFAF9] px-4 py-3 text-sm outline-none focus:border-[#FF5F2E] focus:ring-2 focus:ring-orange-100"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-semibold text-gray-600">
                      Project Duration
                    </label>
                    <div className="relative">
                      <Clock3
                        size={16}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                      />
                      <select
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        className="w-full appearance-none rounded-xl border border-gray-200 bg-[#FAFAF9] py-3 pl-10 pr-9 text-sm outline-none focus:border-[#FF5F2E]"
                      >
                        <option value="15">15 Days</option>
                        <option value="30">30 Days</option>
                        <option value="45">45 Days</option>
                        <option value="60">60 Days</option>
                        <option value="90">90 Days</option>
                      </select>
                      <ChevronDown
                        size={15}
                        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold text-gray-600">
                      Technology Stack *
                    </label>
                    <div className="relative">
                      <Code2
                        size={16}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                      />
                      <input
                        value={technology}
                        onChange={(e) => setTechnology(e.target.value)}
                        placeholder="React, Node.js, MongoDB..."
                        className="w-full rounded-xl border border-gray-200 bg-[#FAFAF9] py-3 pl-10 pr-3 text-sm outline-none focus:border-[#FF5F2E]"
                      />
                    </div>
                    <p className="mt-1 text-[10px] text-gray-400">
                      Separate technologies using commas.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-semibold text-gray-600">
                      Start Date *
                    </label>
                    <div className="relative">
                      <CalendarDays
                        size={16}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                      />
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 bg-[#FAFAF9] py-3 pl-10 pr-3 text-sm outline-none focus:border-[#FF5F2E]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold text-gray-600">
                      Due Date *
                    </label>
                    <div className="relative">
                      <CalendarDays
                        size={16}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                      />
                      <input
                        type="date"
                        min={startDate || undefined}
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 bg-[#FAFAF9] py-3 pl-10 pr-3 text-sm outline-none focus:border-[#FF5F2E]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* INDIVIDUAL TASKS */}
            <div>
              <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="h-5 w-1 rounded-full bg-[#FF5F2E]" />
                    <h3 className="text-sm font-bold text-[#1B1934]">
                      Individual Task Assignment
                    </h3>
                  </div>
                  <p className="mt-2 text-xs text-gray-400">
                    Assign different responsibilities to each intern.
                  </p>
                </div>

                <span className="w-fit rounded-full bg-[#FFF0E9] px-3 py-1.5 text-[10px] font-bold text-[#FF5F2E]">
                  {selectedInterns.length} Interns
                </span>
              </div>

              {!selectedInterns.length ? (
                <div className="rounded-xl border border-dashed border-gray-300 py-12 text-center">
                  <Users size={30} className="mx-auto mb-3 text-gray-300" />
                  <p className="text-sm font-semibold text-gray-500">
                    No interns selected
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    Select interns from the left panel to assign tasks.
                  </p>
                </div>
              ) : (
                <>
                  <div className="mb-4 flex gap-2 overflow-x-auto pb-2">
                    {selectedInternDetails.map((intern) => {
                      const isActive = activeIntern === intern.id;

                      const count = assignments[intern.id]?.length || 0;

                      return (
                        <button
                          type="button"
                          key={intern.id}
                          onClick={() => setActiveIntern(intern.id)}
                          className={`flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                            isActive
                              ? "border-[#FF5F2E] bg-[#FFF8F4]"
                              : "border-gray-200 bg-white hover:bg-gray-50"
                          }`}
                        >
                          <div
                            className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                              isActive
                                ? "bg-[#FF5F2E] text-white"
                                : "bg-[#1B1934] text-white"
                            }`}
                          >
                            {intern.avatar}
                          </div>

                          <div>
                            <p
                              className={`text-xs font-bold ${
                                isActive ? "text-[#FF5F2E]" : "text-[#1B1934]"
                              }`}
                            >
                              {intern.name}
                            </p>
                            <p className="text-[10px] text-gray-400">
                              {count} tasks
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {currentIntern && (
                    <div className="overflow-hidden rounded-2xl border border-gray-200">
                      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#1B1934] p-4 text-white">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                            <UserRound size={19} />
                          </div>
                          <div>
                            <p className="text-sm font-bold">
                              {currentIntern.name}
                            </p>
                            <p className="mt-1 text-[10px] text-gray-300">
                              {currentIntern.internCode || currentIntern.id} ·{" "}
                              {currentIntern.department}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setShowCopy(!showCopy)}
                            className="flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-2 text-[10px] font-semibold text-white transition hover:bg-white/10"
                          >
                            <Copy size={13} />
                            Copy Tasks
                          </button>

                          <span className="rounded-lg bg-white/10 px-3 py-2 text-[10px] font-bold">
                            {currentTasks.length} Tasks
                          </span>
                        </div>
                      </div>

                      {showCopy && (
                        <div className="border-b border-gray-100 bg-[#FFF8F4] p-4">
                          <div className="flex flex-wrap items-end gap-3">
                            <div className="min-w-0 flex-1">
                              <label className="mb-2 block text-[10px] font-bold text-gray-600">
                                Copy tasks from another intern
                              </label>
                              <select
                                value={copySource}
                                onChange={(e) => setCopySource(e.target.value)}
                                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-[#FF5F2E]"
                              >
                                <option value="">Select intern</option>
                                {selectedInternDetails
                                  .filter(
                                    (intern) => intern.id !== activeIntern,
                                  )
                                  .map((intern) => (
                                    <option key={intern.id} value={intern.id}>
                                      {intern.name} (
                                      {assignments[intern.id]?.length || 0}{" "}
                                      tasks)
                                    </option>
                                  ))}
                              </select>
                            </div>

                            <button
                              type="button"
                              onClick={copyTasks}
                              disabled={
                                !copySource || !assignments[copySource]?.length
                              }
                              className="rounded-lg bg-[#FF5F2E] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#E94F22] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              Copy Tasks
                            </button>
                          </div>
                          <p className="mt-2 text-[10px] text-gray-500">
                            Copying replaces the current intern's task list.
                          </p>
                        </div>
                      )}

                      <div className="space-y-3 bg-[#FCFBF9] p-4">
                        {!currentTasks.length && (
                          <div className="rounded-xl border border-dashed border-gray-300 bg-white py-9 text-center">
                            <ListTodo
                              size={28}
                              className="mx-auto mb-2 text-gray-300"
                            />
                            <p className="text-xs font-semibold text-gray-500">
                              No tasks assigned yet
                            </p>
                            <p className="mt-1 text-[10px] text-gray-400">
                              Add individual tasks for this intern.
                            </p>
                          </div>
                        )}

                        {currentTasks.map((task, index) => (
                          <div
                            key={task.id}
                            className="overflow-hidden rounded-xl border border-gray-200 bg-white"
                          >
                            <div className="flex items-center gap-3 p-3 sm:p-4">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF0E9] text-[#FF5F2E]">
                                <ClipboardList size={17} />
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  toggleTask(activeIntern, task.id)
                                }
                                className="min-w-0 flex-1 text-left"
                              >
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[10px] font-bold text-[#FF5F2E]">
                                    TASK {String(index + 1).padStart(2, "0")}
                                  </span>
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[9px] font-semibold ${
                                      task.title.trim()
                                        ? "bg-green-50 text-green-700"
                                        : "bg-orange-50 text-orange-600"
                                    }`}
                                  >
                                    {task.title.trim() ? "Added" : "Incomplete"}
                                  </span>
                                </div>
                                <p className="mt-1 truncate text-xs font-semibold text-[#1B1934]">
                                  {task.title || "Untitled task"}
                                </p>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  toggleTask(activeIntern, task.id)
                                }
                                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
                              >
                                {task.expanded ? (
                                  <ChevronUp size={16} />
                                ) : (
                                  <ChevronDown size={16} />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  deleteTask(activeIntern, task.id)
                                }
                                className="rounded-lg p-2 text-gray-300 transition hover:bg-red-50 hover:text-red-500"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>

                            {task.expanded && (
                              <div className="space-y-3 border-t border-gray-100 bg-[#FAFAF9] p-4">
                                <div>
                                  <label className="mb-2 block text-[10px] font-bold text-gray-600">
                                    Task Title *
                                  </label>
                                  <input
                                    value={task.title}
                                    onChange={(e) =>
                                      updateTask(
                                        activeIntern,
                                        task.id,
                                        "title",
                                        e.target.value,
                                      )
                                    }
                                    placeholder="Enter task title..."
                                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-[#FF5F2E]"
                                  />
                                </div>

                                <div>
                                  <label className="mb-2 block text-[10px] font-bold text-gray-600">
                                    Task Description
                                  </label>
                                  <textarea
                                    value={task.description}
                                    onChange={(e) =>
                                      updateTask(
                                        activeIntern,
                                        task.id,
                                        "description",
                                        e.target.value,
                                      )
                                    }
                                    rows={2}
                                    placeholder="Explain task requirements..."
                                    className="w-full resize-none rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-[#FF5F2E]"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        ))}

                        <button
                          type="button"
                          onClick={() => addTask(activeIntern)}
                          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 bg-white py-3.5 text-xs font-semibold text-[#FF5F2E] transition hover:border-[#FF5F2E] hover:bg-[#FFF8F4]"
                        >
                          <Plus size={15} />
                          Add Task for {currentIntern.name}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* SUMMARY */}
            <div className="rounded-xl border border-gray-200 bg-[#FAFAF9] p-4">
              <div className="mb-4 flex items-center gap-2">
                <Sparkles size={16} className="text-[#FF5F2E]" />
                <h3 className="text-xs font-bold text-[#1B1934]">
                  Assignment Summary
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <p className="text-[10px] text-gray-400">Interns</p>
                  <p className="mt-1 text-lg font-bold text-[#1B1934]">
                    {selectedInterns.length}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] text-gray-400">Total Tasks</p>
                  <p className="mt-1 text-lg font-bold text-[#1B1934]">
                    {totalTasks}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] text-gray-400">Completed Details</p>
                  <p className="mt-1 text-lg font-bold text-[#1B1934]">
                    {completedTaskDetails}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] text-gray-400">Duration</p>
                  <p className="mt-1 text-sm font-bold text-[#1B1934]">
                    {duration} Days
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {selectedInternDetails.map((intern) => {
                  const tasks = assignments[intern.id] || [];

                  const validCount = tasks.filter((task) =>
                    task.title.trim(),
                  ).length;

                  return (
                    <div
                      key={intern.id}
                      className="flex items-center justify-between rounded-lg bg-white px-3 py-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1B1934] text-[10px] font-bold text-white">
                          {intern.avatar}
                        </div>
                        <span className="text-xs font-semibold text-[#1B1934]">
                          {intern.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-gray-400">
                          {tasks.length} tasks
                        </span>
                        {tasks.length > 0 && validCount === tasks.length ? (
                          <CircleCheck size={15} className="text-green-600" />
                        ) : (
                          <AlertCircle size={15} className="text-orange-500" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ERRORS */}
            {errors.length > 0 && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                <div className="mb-2 flex items-center gap-2 text-red-700">
                  <AlertCircle size={17} />
                  <p className="text-xs font-bold">
                    Please complete the following
                  </p>
                </div>
                <ul className="list-inside list-disc space-y-1">
                  {errors.map((error, index) => (
                    <li key={index} className="text-[11px] text-red-600">
                      {error}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* SUCCESS */}
            {success && (
              <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4">
                <CheckCircle2 size={20} className="shrink-0 text-green-600" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-green-800">
                    Project assigned successfully!
                  </p>
                  <p className="mt-1 text-xs text-green-700">
                    {projectName} has been assigned to {selectedInterns.length}{" "}
                    interns.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSuccess(false)}
                  className="text-green-600"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {/* FOOTER */}
            <div className="flex flex-col-reverse justify-end gap-3 border-t border-gray-100 pt-5 sm:flex-row">
              <button
                type="button"
                onClick={resetForm}
                disabled={isSubmitting}
                className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-xs font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
              >
                <RotateCcw size={15} />
                Reset
              </button>

              <button
                type="button"
                onClick={handleAssign}
                disabled={isSubmitting || isLoadingInterns}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#FF5F2E] px-6 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#E94F22] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Assigning Project...
                  </>
                ) : (
                  <>
                    <Send size={15} />
                    Assign Project
                  </>
                )}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
