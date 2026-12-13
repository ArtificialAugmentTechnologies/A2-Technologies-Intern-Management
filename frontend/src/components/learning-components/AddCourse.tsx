import { useEffect, useState, type ChangeEvent } from "react";
import axios from "axios";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../store/store";
import { addCourse } from "../store/courseSlice";
import BASE_URL from "../constant";

import {
  BookOpen,
  UploadCloud,
  CalendarDays,
  Layers3,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Save,
  X,
  Sparkles,
  Clock3,
  BookOpenCheck,
  Target,
  CheckCircle2,
  FileText,
  ImagePlus,
  ListTodo,
  ArrowLeft,
  GripVertical,
} from "lucide-react";
import { useNavigate } from "react-router";

interface Task {
  id: number;
  title: string;
}

interface Day {
  id: number;
  title: string;
  tasks: Task[];
}

interface Sprint {
  id: number;
  title: string;
  days: Day[];
  expanded: boolean;
}

export default function AddCourse() {
  
  const navigate = useNavigate();
  const user = useSelector((state: RootState) => state?.user?.user);

  useEffect(() => {
    if (user === null) {
      navigate("/login", { replace: true });
    }
  }, [user, navigate]);
  const dispatch = useDispatch<AppDispatch>();

  // COURSE STATES

  const [courseTitle, setCourseTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("Beginner");
  const [duration, setDuration] = useState(1);
  const [courseType, setCourseType] = useState("Long Course");

  const [banner, setBanner] = useState<string | null>(null);

  const [sprints, setSprints] = useState<Sprint[]>([]);

  const [isSaving, setIsSaving] = useState(false);

  // TOTAL DAYS

  const totalDays = sprints.reduce(
    (total, sprint) => total + sprint.days.length,
    0,
  );

  // TOTAL TASKS

  const totalTasks = sprints.reduce(
    (total, sprint) =>
      total +
      sprint.days.reduce((dayTotal, day) => dayTotal + day.tasks.length, 0),
    0,
  );

  // ADD SPRINT

  const addSprint = () => {
    setSprints((prev) => [
      ...prev,
      {
        id: Date.now(),
        title: `New Sprint ${prev.length + 1}`,
        expanded: true,
        days: [],
      },
    ]);
  };

  // DELETE SPRINT

  const deleteSprint = (id: number) => {
    setSprints((prev) => prev.filter((s) => s.id !== id));
  };

  // TOGGLE SPRINT

  const toggleSprint = (id: number) => {
    setSprints((prev) =>
      prev.map((s) => (s.id === id ? { ...s, expanded: !s.expanded } : s)),
    );
  };

  // UPDATE SPRINT

  const updateSprintTitle = (id: number, title: string) => {
    setSprints((prev) => prev.map((s) => (s.id === id ? { ...s, title } : s)));
  };

  // ADD DAY

  const addDay = (sprintId: number) => {
    setSprints((prev) =>
      prev.map((s) =>
        s.id === sprintId
          ? {
              ...s,
              days: [
                ...s.days,
                {
                  id: Date.now(),
                  title: `Day ${s.days.length + 1} - New Topic`,
                  tasks: [],
                },
              ],
              expanded: true,
            }
          : s,
      ),
    );
  };

  // DELETE DAY

  const deleteDay = (sprintId: number, dayId: number) => {
    setSprints((prev) =>
      prev.map((s) =>
        s.id === sprintId
          ? {
              ...s,
              days: s.days.filter((d) => d.id !== dayId),
            }
          : s,
      ),
    );
  };

  // UPDATE DAY

  const updateDayTitle = (sprintId: number, dayId: number, title: string) => {
    setSprints((prev) =>
      prev.map((s) =>
        s.id === sprintId
          ? {
              ...s,
              days: s.days.map((d) => (d.id === dayId ? { ...d, title } : d)),
            }
          : s,
      ),
    );
  };

  // ADD TASK

  const addTask = (sprintId: number, dayId: number) => {
    setSprints((prev) =>
      prev.map((s) =>
        s.id === sprintId
          ? {
              ...s,
              days: s.days.map((d) =>
                d.id === dayId
                  ? {
                      ...d,
                      tasks: [
                        ...d.tasks,
                        {
                          id: Date.now(),
                          title: "New Task",
                        },
                      ],
                    }
                  : d,
              ),
            }
          : s,
      ),
    );
  };

  // DELETE TASK

  const deleteTask = (sprintId: number, dayId: number, taskId: number) => {
    setSprints((prev) =>
      prev.map((s) =>
        s.id === sprintId
          ? {
              ...s,
              days: s.days.map((d) =>
                d.id === dayId
                  ? {
                      ...d,
                      tasks: d.tasks.filter((t) => t.id !== taskId),
                    }
                  : d,
              ),
            }
          : s,
      ),
    );
  };

  // UPDATE TASK

  const updateTask = (
    sprintId: number,
    dayId: number,
    taskId: number,
    title: string,
  ) => {
    setSprints((prev) =>
      prev.map((s) =>
        s.id === sprintId
          ? {
              ...s,
              days: s.days.map((d) =>
                d.id === dayId
                  ? {
                      ...d,
                      tasks: d.tasks.map((t) =>
                        t.id === taskId ? { ...t, title } : t,
                      ),
                    }
                  : d,
              ),
            }
          : s,
      ),
    );
  };

  // BANNER UPLOAD

  const handleBanner = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("Banner image must be less than 5MB");
      event.target.value = "";
      return;
    }

    if (!["image/png", "image/jpeg"].includes(file.type)) {
      alert("Only PNG and JPG images are allowed");
      event.target.value = "";
      return;
    }

    const imageUrl = URL.createObjectURL(file);
    setBanner(imageUrl);
  };

  // SAVE COURSE API

  const handleSave = async () => {
    if (!courseTitle.trim() || !description.trim()) {
      alert("Please fill all required course details");
      return;
    }

    if (duration < 1 || !Number.isFinite(duration)) {
      alert("Please enter a valid course duration");
      return;
    }

    if (sprints.length === 0) {
      alert("Please add at least one sprint");
      return;
    }

    const invalidSprint = sprints.some(
      (sprint) =>
        !sprint.title.trim() ||
        sprint.days.some(
          (day) =>
            !day.title.trim() || day.tasks.some((task) => !task.title.trim()),
        ),
    );

    if (invalidSprint) {
      alert("Please fill all sprint, day and task titles");
      return;
    }

    const courseData = {
      title: courseTitle.trim(),
      description: description.trim(),
      category,
      duration: Number(duration),
      level,
      type: courseType === "Long Course" ? "Long" : "Short",

      // Actual image upload will be integrated separately.
      banner: "",

      totalSprints: sprints.length,

      sprints: sprints.map((sprint) => ({
        title: sprint.title.trim(),

        days: sprint.days.map((day) => ({
          title: day.title.trim(),

          tasks: day.tasks.map((task) => ({
            title: task.title.trim(),
          })),
        })),
      })),
    };

    try {
      setIsSaving(true);

      const response = await axios.post(
        `${BASE_URL}/createCourse`,
        courseData,
        {
          withCredentials: true,
        },
      );

      const savedCourse =
        response.data.course ?? response.data.data ?? response.data;

      // ADD SAVED COURSE TO REDUX

      dispatch(addCourse(savedCourse));

      alert("Course created successfully!");

      console.log("Course saved successfully:", savedCourse);
    } catch (error) {
      console.error("Course creation error:", error);

      if (axios.isAxiosError(error)) {
        alert(
          error.response?.data?.message ||
            "Failed to create course. Please try again.",
        );
      } else {
        alert("Something went wrong!");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const inputStyle =
    "w-full rounded-xl border border-white/[0.09] bg-[#100b1e]/80 px-4 py-3 text-sm text-white outline-none transition-all placeholder:text-purple-300/30 hover:border-purple-500/40 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/10";

  return (
    <div className="min-h-screen bg-[#0b0715] text-white">
      {/* BACKGROUND EFFECTS */}

      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 left-1/3 h-[400px] w-[400px] rounded-full bg-purple-700/10 blur-[140px]" />
        <div className="absolute bottom-0 right-0 h-[350px] w-[350px] rounded-full bg-orange-600/[0.05] blur-[130px]" />
      </div>

      <main className="relative mx-auto max-w-[1550px]">
        {/* HEADER */}

        <header className="sticky top-0 z-30 flex h-[78px] items-center justify-between border-b border-white/[0.07] bg-[#100a1d]/90 px-5 backdrop-blur-xl md:px-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => window.history.back()}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-purple-300 transition hover:bg-purple-500/10 hover:text-white"
            >
              <ArrowLeft size={18} />
            </button>

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-700 shadow-lg shadow-orange-500/20">
              <BookOpen size={23} />
            </div>

            <div>
              <h1 className="text-lg font-bold tracking-tight md:text-xl">
                Add New Course
              </h1>

              <p className="text-[11px] text-purple-300/60">
                Learning Management / Create Course
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-2 rounded-full border border-purple-500/20 bg-purple-500/[0.07] px-4 py-2 sm:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            <span className="text-xs font-medium text-purple-200">
              Draft Mode
            </span>
          </div>

          <button
            onClick={() => window.history.back()}
            className="rounded-lg p-2 text-purple-300 transition hover:bg-white/5 hover:text-white"
          >
            <X size={22} />
          </button>
        </header>

        {/* MAIN CONTENT */}

        <div className="space-y-8 px-4 py-7 pb-32 md:px-8">
          {/* PAGE INTRO */}

          <section className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[2px] text-orange-400">
                <Sparkles size={14} />
                Course Management
              </div>

              <h2 className="text-2xl font-bold tracking-tight md:text-3xl">
                Create your course
              </h2>

              <p className="mt-2 text-sm text-purple-200/60">
                Configure course details and organize your learning curriculum.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3">
              <BookOpenCheck size={19} className="text-orange-400" />

              <div>
                <p className="text-xs text-purple-300/60">Course Status</p>
                <p className="text-sm font-semibold">Not Published</p>
              </div>
            </div>
          </section>

          {/* QUICK OVERVIEW */}

          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              {
                label: "Total Sprints",
                value: sprints.length,
                icon: Layers3,
                color: "text-purple-400",
                bg: "bg-purple-500/10",
              },
              {
                label: "Total Days",
                value: totalDays,
                icon: CalendarDays,
                color: "text-orange-400",
                bg: "bg-orange-500/10",
              },
              {
                label: "Total Tasks",
                value: totalTasks,
                icon: ListTodo,
                color: "text-blue-400",
                bg: "bg-blue-500/10",
              },
              {
                label: "Duration",
                value: `${duration} Days`,
                icon: Clock3,
                color: "text-emerald-400",
                bg: "bg-emerald-500/10",
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className="group flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#1a122b] to-[#130d20] p-4 transition hover:border-purple-500/30"
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.bg}`}
                  >
                    <Icon size={21} className={item.color} />
                  </div>

                  <div>
                    <p className="text-xs text-purple-300/60">{item.label}</p>
                    <p className="mt-1 text-xl font-bold">{item.value}</p>
                  </div>
                </div>
              );
            })}
          </section>

          {/* COURSE INFORMATION */}

          <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#1b122d] via-[#171027] to-[#120b20] shadow-2xl shadow-black/20">
            <div className="flex items-center gap-3 border-b border-white/[0.06] px-5 py-5 md:px-7">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400">
                <FileText size={21} />
              </div>

              <div>
                <h3 className="font-bold">Course Information</h3>

                <p className="mt-0.5 text-xs text-purple-300/50">
                  Basic details about your learning program
                </p>
              </div>

              <span className="ml-auto text-xs text-orange-400">
                * Required fields
              </span>
            </div>

            <div className="grid grid-cols-1 gap-7 p-5 md:p-7 lg:grid-cols-[260px_1fr]">
              {/* BANNER UPLOAD */}

              <div className="space-y-3">
                <label className="text-sm font-semibold text-purple-100">
                  Course Thumbnail
                </label>

                <label className="group relative flex h-[235px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-purple-500/40 bg-gradient-to-br from-purple-950/70 to-[#160d28] transition-all hover:border-purple-400 hover:bg-purple-900/20">
                  {banner ? (
                    <>
                      <img
                        src={banner}
                        alt="Course Banner"
                        className="absolute inset-0 h-full w-full object-cover"
                      />

                      <div className="absolute inset-0 bg-black/40 opacity-0 transition group-hover:opacity-100" />

                      <div className="absolute bottom-3 flex items-center gap-2 rounded-lg bg-black/60 px-3 py-2 text-xs font-semibold opacity-0 transition group-hover:opacity-100">
                        <ImagePlus size={15} />
                        Change Image
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center px-4 text-center">
                      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-purple-400/20 bg-purple-500/10 text-purple-400 transition group-hover:scale-110">
                        <UploadCloud size={32} />
                      </div>

                      <h4 className="font-bold">Upload Course Banner</h4>

                      <p className="mt-2 text-xs leading-relaxed text-purple-300/50">
                        Drag and drop or browse your files
                      </p>

                      <span className="mt-4 rounded-lg bg-purple-600/20 px-5 py-2 text-xs font-semibold text-purple-300 transition group-hover:bg-purple-600 group-hover:text-white">
                        Choose File
                      </span>
                    </div>
                  )}

                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    className="hidden"
                    onChange={handleBanner}
                  />
                </label>

                <p className="text-center text-[11px] text-purple-300/40">
                  PNG, JPG · Maximum file size 5MB
                </p>
              </div>

              {/* COURSE FIELDS */}

              <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Course Title <span className="text-orange-400">*</span>
                  </label>

                  <input
                    value={courseTitle}
                    onChange={(e) => setCourseTitle(e.target.value)}
                    placeholder="Enter course title"
                    className={inputStyle}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Category <span className="text-orange-400">*</span>
                  </label>

                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={inputStyle}
                  >
                    <option>Development</option>
                    <option>Design</option>
                    <option>Data Science</option>
                    <option>Artificial Intelligence</option>
                    <option>DevOps</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Description <span className="text-orange-400">*</span>
                  </label>

                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    placeholder="Write a short description about this course..."
                    className={`${inputStyle} resize-none`}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Difficulty Level
                  </label>

                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className={inputStyle}
                  >
                    <option>Beginner</option>
                    <option>Intermediate</option>
                    <option>Advanced</option>
                  </select>

                  <div className="mt-4 rounded-xl border border-purple-500/10 bg-purple-500/[0.04] p-3">
                    <div className="flex items-center gap-2 text-xs text-purple-300/70">
                      <Target size={15} className="text-purple-400" />
                      Recommended for {level} learners
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Duration (Days) *
                  </label>

                  <div className="relative">
                    <CalendarDays
                      size={18}
                      className="absolute left-4 top-3.5 text-purple-400"
                    />

                    <input
                      type="number"
                      min={1}
                      value={duration}
                      onChange={(e) =>
                        setDuration(
                          e.target.value === ""
                            ? 1
                            : Math.max(1, Number(e.target.value)),
                        )
                      }
                      className={`${inputStyle} pl-11`}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Total Sprints
                  </label>

                  <div className="relative">
                    <Layers3
                      size={18}
                      className="absolute left-4 top-3.5 text-purple-400"
                    />

                    <input
                      readOnly
                      value={sprints.length}
                      className={`${inputStyle} cursor-not-allowed pl-11`}
                    />
                  </div>
                </div>

                {/* COURSE TYPE */}

                <div className="md:col-span-2">
                  <label className="mb-3 block text-sm font-semibold">
                    Course Type
                  </label>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {["Long Course", "Short Course"].map((type) => (
                      <button
                        type="button"
                        key={type}
                        onClick={() => setCourseType(type)}
                        className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
                          courseType === type
                            ? "border-orange-500/50 bg-orange-500/[0.08]"
                            : "border-white/[0.08] bg-white/[0.02] hover:border-purple-500/40"
                        }`}
                      >
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                            courseType === type
                              ? "bg-orange-500/15 text-orange-400"
                              : "bg-purple-500/10 text-purple-400"
                          }`}
                        >
                          {type === "Long Course" ? (
                            <Layers3 size={19} />
                          ) : (
                            <Clock3 size={19} />
                          )}
                        </div>

                        <div className="flex-1">
                          <p className="text-sm font-semibold">{type}</p>

                          <p className="mt-1 text-[11px] text-purple-300/50">
                            {type === "Long Course"
                              ? "Extended learning program"
                              : "Short learning program"}
                          </p>
                        </div>

                        <div
                          className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                            courseType === type
                              ? "border-orange-500 bg-orange-500"
                              : "border-purple-500/50"
                          }`}
                        >
                          {courseType === type && (
                            <CheckCircle2 size={12} className="text-black" />
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* COURSE CURRICULUM */}

          <section className="space-y-5">
            {/* CURRICULUM HEADER */}

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400">
                  <Layers3 size={23} />
                </div>

                <div>
                  <h3 className="text-xl font-bold">Course Curriculum</h3>

                  <p className="mt-1 text-xs text-purple-300/50">
                    Organize your course into sprints, days and tasks
                  </p>
                </div>
              </div>

              <button
                onClick={addSprint}
                className="group flex items-center gap-2 rounded-xl border border-purple-500/40 bg-purple-600/10 px-5 py-3 text-sm font-semibold text-purple-200 transition hover:border-purple-400 hover:bg-purple-600/25"
              >
                <Plus size={18} className="transition group-hover:rotate-90" />
                Add Sprint
              </button>
            </div>

            {/* SPRINTS */}

            <div className="space-y-4">
              {sprints.map((sprint, index) => (
                <div
                  key={sprint.id}
                  className="overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#1c142e] to-[#130d20] shadow-lg shadow-black/10 transition hover:border-purple-500/25"
                >
                  {/* SPRINT HEADER */}

                  <div className="flex items-center gap-3 px-4 py-4 md:px-6">
                    <button
                      onClick={() => toggleSprint(sprint.id)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-300 transition hover:bg-purple-500/20"
                    >
                      {sprint.expanded ? (
                        <ChevronUp size={20} />
                      ) : (
                        <ChevronDown size={20} />
                      )}
                    </button>

                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400">
                      <Layers3 size={19} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-orange-400">
                          Sprint {index + 1}
                        </span>
                      </div>

                      <input
                        value={sprint.title}
                        onChange={(e) =>
                          updateSprintTitle(sprint.id, e.target.value)
                        }
                        className="mt-1 w-full bg-transparent text-sm font-bold text-white outline-none placeholder:text-purple-300/30 md:text-base"
                        placeholder="Sprint title"
                      />
                    </div>

                    <span className="hidden rounded-lg border border-purple-500/20 bg-purple-500/10 px-3 py-1.5 text-xs font-semibold text-purple-300 sm:block">
                      {sprint.days.length} Days
                    </span>

                    <button
                      onClick={() => deleteSprint(sprint.id)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-purple-400 transition hover:bg-red-500/10 hover:text-red-400"
                      title="Delete Sprint"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  {/* SPRINT BODY */}

                  {sprint.expanded && (
                    <div className="border-t border-white/[0.06] bg-[#100b1b]/50 p-4 md:px-7 md:py-5">
                      <div className="space-y-4">
                        {sprint.days.map((day, dayIndex) => (
                          <div
                            key={day.id}
                            className="rounded-xl border border-white/[0.06] bg-[#1a1229]/70 p-4 transition hover:border-purple-500/20"
                          >
                            {/* DAY HEADER */}

                            <div className="flex flex-wrap items-center gap-3">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-purple-500/10 text-purple-300">
                                <CalendarDays size={16} />
                              </div>

                              <div className="min-w-0 flex-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400">
                                  Day {dayIndex + 1}
                                </span>

                                <input
                                  value={day.title}
                                  onChange={(e) =>
                                    updateDayTitle(
                                      sprint.id,
                                      day.id,
                                      e.target.value,
                                    )
                                  }
                                  className="mt-0.5 w-full bg-transparent text-sm font-semibold text-white outline-none"
                                  placeholder="Enter day topic"
                                />
                              </div>

                              <span className="rounded-full bg-blue-500/10 px-3 py-1 text-[11px] font-semibold text-blue-400">
                                {day.tasks.length} Tasks
                              </span>

                              <button
                                onClick={() => addTask(sprint.id, day.id)}
                                className="flex items-center gap-1.5 rounded-lg border border-fuchsia-500/30 bg-fuchsia-500/[0.06] px-3 py-2 text-xs font-semibold text-fuchsia-400 transition hover:bg-fuchsia-500/15"
                              >
                                <Plus size={15} />
                                Add Task
                              </button>

                              <button
                                onClick={() => deleteDay(sprint.id, day.id)}
                                className="rounded-lg p-2 text-purple-400 transition hover:bg-red-500/10 hover:text-red-400"
                                title="Delete Day"
                              >
                                <Trash2 size={17} />
                              </button>
                            </div>

                            {/* TASK LIST */}

                            {day.tasks.length > 0 ? (
                              <div className="ml-4 mt-4 space-y-2 border-l border-purple-500/20 pl-5 md:ml-4">
                                {day.tasks.map((task) => (
                                  <div
                                    key={task.id}
                                    className="group flex items-center gap-3 rounded-lg border border-white/[0.04] bg-[#100b1c] px-3 py-2.5 transition hover:border-purple-500/20"
                                  >
                                    <GripVertical
                                      size={16}
                                      className="shrink-0 text-purple-500/40"
                                    />

                                    <div className="h-2 w-2 shrink-0 rounded-full bg-orange-400 shadow-[0_0_7px_rgba(251,146,60,0.5)]" />

                                    <input
                                      value={task.title}
                                      onChange={(e) =>
                                        updateTask(
                                          sprint.id,
                                          day.id,
                                          task.id,
                                          e.target.value,
                                        )
                                      }
                                      className="min-w-0 flex-1 bg-transparent text-xs text-purple-100 outline-none"
                                    />

                                    <button
                                      onClick={() =>
                                        deleteTask(sprint.id, day.id, task.id)
                                      }
                                      className="text-purple-500/50 transition hover:text-red-400"
                                      title="Delete Task"
                                    >
                                      <Trash2 size={15} />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="ml-4 mt-4 rounded-lg border border-dashed border-purple-500/20 py-4 text-center text-xs text-purple-300/40">
                                No tasks added yet. Click Add Task to get
                                started.
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* ADD DAY */}

                      <button
                        onClick={() => addDay(sprint.id)}
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-purple-500/40 bg-purple-500/[0.03] py-3 text-sm font-semibold text-purple-300 transition hover:border-purple-400 hover:bg-purple-500/10 hover:text-white"
                      >
                        <Plus size={18} />
                        Add Day to Sprint
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {sprints.length === 0 && (
                <div className="rounded-2xl border border-dashed border-purple-500/30 bg-purple-500/[0.03] py-14 text-center">
                  <Layers3 size={40} className="mx-auto mb-3 text-purple-400" />

                  <h4 className="font-semibold">No Sprints Added</h4>

                  <p className="mt-1 text-xs text-purple-300/50">
                    Start building your curriculum by adding a sprint.
                  </p>

                  <button
                    onClick={addSprint}
                    className="mt-5 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold hover:bg-purple-500"
                  >
                    <Plus size={16} className="mr-1 inline" />
                    Add First Sprint
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* BOTTOM INFORMATION */}

          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-purple-500/15 bg-gradient-to-r from-purple-900/20 via-[#1a122b] to-orange-900/10 p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400">
                <Sparkles size={22} />
              </div>

              <div>
                <h4 className="text-sm font-semibold">
                  Your curriculum is taking shape!
                </h4>

                <p className="mt-1 text-xs text-purple-300/50">
                  Organize your learning journey one sprint at a time.
                </p>
              </div>
            </div>

            <div className="flex gap-4 text-xs text-purple-300/70">
              <span>{sprints.length} Sprints</span>
              <span>{totalDays} Days</span>
              <span>{totalTasks} Tasks</span>
            </div>
          </section>
        </div>

        {/* STICKY FOOTER */}

        <footer className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/[0.08] bg-[#100a1d]/95 px-5 py-4 backdrop-blur-xl md:px-8">
          <div className="mx-auto flex max-w-[1550px] items-center justify-between gap-4">
            <div className="hidden sm:block">
              <p className="text-xs text-purple-300/50">Course Configuration</p>

              <p className="mt-1 text-sm font-semibold">
                {sprints.length} Sprints · {totalDays} Days · {totalTasks} Tasks
              </p>
            </div>

            <div className="ml-auto flex items-center gap-3">
              <button
                onClick={() => window.history.back()}
                disabled={isSaving}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3 text-sm font-semibold text-purple-200 transition hover:border-purple-500/40 hover:bg-purple-500/10 disabled:opacity-50"
              >
                <X size={17} />
                Cancel
              </button>

              <button
                onClick={handleSave}
                disabled={isSaving}
                className="group flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-violet-600 px-7 py-3 text-sm font-bold text-white shadow-lg shadow-purple-900/30 transition hover:-translate-y-0.5 hover:from-purple-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save
                      size={18}
                      className="transition group-hover:scale-110"
                    />
                    Save Course
                  </>
                )}
              </button>
            </div>
          </div>
        </footer>
      </main>

      {/* INPUT GLOBAL STYLES */}

      <style>{`
        input, textarea, select {
          color-scheme: dark;
        }

        select option {
          background: #1b1031;
          color: white;
        }

        input[type="number"]::-webkit-inner-spin-button {
          -webkit-appearance: none;
        }

        input[type="number"]::-webkit-outer-spin-button {
          -webkit-appearance: none;
        }

        button {
          -webkit-tap-highlight-color: transparent;
        }

        ::selection {
          background: rgba(168, 85, 247, 0.35);
          color: white;
        }
      `}</style>
    </div>
  );
}
