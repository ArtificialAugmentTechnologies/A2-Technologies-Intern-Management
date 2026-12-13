import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";

import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock3,
  Layers3,
  Trophy,
  BarChart3,
  Play,
  Download,
  FileText,
  Lock,
  ChevronDown,
  ChevronUp,
  Target,
  Video,
  ExternalLink,
  ClipboardCheck,
  Award,
  Code2,
  Database,
  Coffee,
  GraduationCap,
  MoveLeft,
} from "lucide-react";
import { useSelector } from "react-redux";
import type { RootState } from "../store/store";

// MOCK COURSE DATA
const course = {
  title: "Full Stack Development – MERN",
  category: "Full Stack Development",
  level: "Intermediate",
  type: "Long Course",
  duration: 45,
  sprints: 4,
  progress: 65,
  status: "In Progress",
  description:
    "Master modern web development with React, Node.js and MongoDB. Learn to build scalable full-stack applications through hands-on practice, real-world projects and industry-focused learning.",
};

// MOCK DAILY LESSONS
const dailyLessons = [
  {
    day: 1,
    title: "Introduction to Web Development",
    duration: "2 Hours",
    completed: true,
    topics: [
      "Introduction to Web Development",
      "Frontend vs Backend",
      "How the Internet Works",
      "Client Server Architecture",
    ],
  },
  {
    day: 2,
    title: "HTML and CSS Fundamentals",
    duration: "2.5 Hours",
    completed: true,
    topics: [
      "HTML Elements and Attributes",
      "Semantic HTML",
      "CSS Fundamentals",
      "Flexbox and Grid",
    ],
  },
  {
    day: 3,
    title: "JavaScript Fundamentals",
    duration: "3 Hours",
    completed: true,
    topics: [
      "Variables and Data Types",
      "Functions and Arrays",
      "Objects and DOM",
      "ES6 Features",
    ],
  },
  {
    day: 4,
    title: "React JS Fundamentals",
    duration: "3 Hours",
    completed: false,
    topics: [
      "Introduction to React",
      "Components and Props",
      "State and Events",
      "React Hooks",
    ],
  },
  {
    day: 5,
    title: "React Advanced Concepts",
    duration: "2.5 Hours",
    completed: false,
    topics: [
      "useEffect and useRef",
      "Custom Hooks",
      "Context API",
      "Redux Toolkit",
    ],
  },
  {
    day: 6,
    title: "Node JS and Express JS",
    duration: "3 Hours",
    completed: false,
    topics: [
      "Introduction to Node JS",
      "Node Event Loop",
      "Express Server",
      "REST APIs",
    ],
  },
  {
    day: 7,
    title: "MongoDB and Mongoose",
    duration: "3 Hours",
    completed: false,
    topics: [
      "MongoDB Fundamentals",
      "CRUD Operations",
      "Mongoose Schemas",
      "Database Relationships",
    ],
  },
];

// MOCK RESOURCES
const resources = [
  {
    title: "Course Documentation",
    description: "Complete MERN stack learning documentation",
    type: "PDF",
    icon: FileText,
  },
  {
    title: "React Documentation",
    description: "Official React learning resources",
    type: "LINK",
    icon: BookOpen,
  },
  {
    title: "Video Tutorials",
    description: "Recorded sessions and video references",
    type: "VIDEO",
    icon: Video,
  },
  {
    title: "Practice Exercises",
    description: "Hands-on coding exercises and challenges",
    type: "LINK",
    icon: Code2,
  },
];

// MOCK ATTENDANCE
const attendanceRecords = [
  {
    date: "06 Dec 2026",
    session: "Day 01",
    duration: "2 Hours",
    status: "Present",
  },
  {
    date: "05 Dec 2026",
    session: "Day 02",
    duration: "2.5 Hours",
    status: "Present",
  },
  {
    date: "04 Dec 2026",
    session: "Day 03",
    duration: "3 Hours",
    status: "Present",
  },
  {
    date: "03 Dec 2026",
    session: "Day 04",
    duration: "2 Hours",
    status: "Absent",
  },
];

type TabType =
  | "Overview"
  | "Daily Learning"
  | "Attendance"
  | "Resources"
  | "Certificate";

const tabs: {
  name: TabType;
  icon: typeof BookOpen;
}[] = [
  { name: "Overview", icon: BookOpen },
  { name: "Daily Learning", icon: CalendarDays },
  { name: "Attendance", icon: ClipboardCheck },
  { name: "Resources", icon: FileText },
  { name: "Certificate", icon: Award },
];

const CourseDetails = () => {
  const navigate = useNavigate();
  const user = useSelector((state: RootState) => state?.user?.user);

  useEffect(() => {
    if (user === null) {
      navigate("/login", { replace: true });
    }
  }, [user, navigate]);

  const [activeTab, setActiveTab] = useState<TabType>("Overview");

  const [expandedDay, setExpandedDay] = useState<number | null>(1);

  const completedDays = dailyLessons.filter(
    (lesson) => lesson.completed,
  ).length;

  const handleBack = () => {
    navigate("/learning");
  };

  const toggleDay = (day: number) => {
    setExpandedDay((previous) => (previous === day ? null : day));
  };

  return (
    <div className="min-h-screen bg-[#0D0A18] p-4 text-[#F8F7FF] md:p-6">
      {/* HEADER */}
      <div className="mb-6 flex items-center justify-between">
        <button
          onClick={() => navigate("/learning")}
          className="group relative flex items-center gap-3 rounded-xl
      border border-white/[0.08] bg-white/[0.03]
      px-4 py-3 text-gray-300
      backdrop-blur-xl transition-all duration-300
      hover:border-orange-500/40
      hover:bg-orange-500/[0.07]
      hover:text-white"
        >
          <span
            className="flex h-9 w-9 items-center justify-center
        rounded-lg bg-white/[0.06] text-gray-400
        transition-all duration-300
        group-hover:bg-orange-500 group-hover:text-white"
          >
            <ArrowLeft
              size={19}
              className="transition-transform duration-300
          group-hover:-translate-x-1"
            />
          </span>

          <span className="flex flex-col items-start gap-0.5">
            <span className="text-sm font-semibold tracking-wide">
              Back to Learning
            </span>
            <span
              className="text-[10px] text-gray-500
          group-hover:text-orange-400"
            >
              Explore all courses
            </span>
          </span>

          <MoveLeft
            size={16}
            className="ml-2 text-gray-600 opacity-0
        transition-all duration-300
        group-hover:translate-x-1 group-hover:text-orange-400
        group-hover:opacity-100"
          />
        </button>

        <div className="hidden text-xs text-[#81758F] sm:block">
          Learning / {course.title}
        </div>
      </div>

      {/* COURSE BANNER */}
      <div className="relative overflow-hidden rounded-2xl border border-[#6C2790]/30 bg-gradient-to-br from-[#35105F] via-[#521078] to-[#8A2D18] p-6 shadow-lg shadow-purple-950/20 md:p-8">
        <div className="absolute -right-12 -top-12 h-64 w-64 rounded-full border border-white/10" />
        <div className="absolute -right-5 -top-5 h-44 w-44 rounded-full border border-white/10" />

        <div className="relative z-10 flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-4 flex flex-wrap gap-2">
              <span className="rounded-full border border-orange-300/20 bg-orange-500/15 px-3 py-1 text-xs font-medium text-orange-200">
                {course.category}
              </span>

              <span className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs text-white/80">
                {course.level}
              </span>

              <span className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs text-white/80">
                {course.type}
              </span>
            </div>

            <div className="mb-4 flex items-center gap-3">
              <div className="rounded-xl border border-orange-400/20 bg-orange-500/15 p-3 text-[#FF8A32]">
                <Code2 size={32} />
              </div>

              <h1 className="text-2xl font-bold text-white md:text-3xl">
                {course.title}
              </h1>
            </div>

            <p className="max-w-xl text-sm leading-7 text-white/70">
              {course.description}
            </p>

            <div className="mt-6 flex flex-wrap gap-5 text-sm text-white/80">
              <div className="flex items-center gap-2">
                <Clock3 size={16} className="text-[#FF9A45]" />
                {course.duration} Days
              </div>

              <div className="flex items-center gap-2">
                <Layers3 size={16} className="text-[#FF9A45]" />
                {course.sprints} Sprints
              </div>

              <div className="flex items-center gap-2">
                <BookOpen size={16} className="text-[#FF9A45]" />
                Learning Program
              </div>
            </div>
          </div>

          {/* PROGRESS CARD */}
          <div className="w-full rounded-xl border border-white/10 bg-[#160D27]/50 p-5 backdrop-blur-md lg:max-w-64">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm text-white/70">Course Progress</span>

              <span className="text-xl font-bold text-[#FF8A32]">
                {course.progress}%
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FF6B00] to-[#FF9A45]"
                style={{
                  width: `${course.progress}%`,
                }}
              />
            </div>

            <div className="mt-4 flex justify-between text-xs text-white/60">
              <span>Overall Progress</span>
              <span className="text-[#FF9A45]">{course.status}</span>
            </div>
          </div>
        </div>
      </div>

      {/* STATISTICS */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          icon={<CalendarDays size={22} />}
          label="Total Duration"
          value={`${course.duration} Days`}
          color="text-[#B56CFF]"
          background="bg-[#8B5CF6]/10"
        />

        <StatCard
          icon={<Layers3 size={22} />}
          label="Total Sprints"
          value={String(course.sprints)}
          color="text-[#4EA1FF]"
          background="bg-[#4EA1FF]/10"
        />

        <StatCard
          icon={<CheckCircle2 size={22} />}
          label="Completed Days"
          value={`${completedDays}/${dailyLessons.length}`}
          color="text-[#00C99A]"
          background="bg-[#00C99A]/10"
        />

        <StatCard
          icon={<BarChart3 size={22} />}
          label="Course Progress"
          value={`${course.progress}%`}
          color="text-[#FF8A32]"
          background="bg-[#FF6B00]/10"
        />
      </div>

      {/* TABS */}
      <div className="mt-8 overflow-x-auto rounded-xl border border-[#332442] bg-[#191426] p-2">
        <div className="flex min-w-max gap-2">
          {tabs.map((tab) => {
            const TabIcon = tab.icon;
            const isActive = activeTab === tab.name;

            return (
              <button
                key={tab.name}
                onClick={() => setActiveTab(tab.name)}
                className={`flex items-center gap-2 rounded-lg px-4 py-3 text-sm font-medium transition ${
                  isActive
                    ? "bg-[#FF6B00] text-white shadow-lg shadow-orange-950/30"
                    : "text-[#A79BBE] hover:bg-[#2A2039] hover:text-white"
                }`}
              >
                <TabIcon size={16} />
                {tab.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* OVERVIEW */}
      {activeTab === "Overview" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="rounded-xl border border-[#332442] bg-[#191426] p-5">
              <h2 className="mb-4 flex items-center gap-2 font-bold">
                <BookOpen size={19} className="text-[#FF8A32]" />
                About This Course
              </h2>

              <p className="text-sm leading-7 text-[#B5A9C9]">
                {course.description}
              </p>
            </div>

            <div className="rounded-xl border border-[#332442] bg-[#191426] p-5">
              <h2 className="mb-5 flex items-center gap-2 font-bold">
                <Target size={19} className="text-[#FF8A32]" />
                Learning Objectives
              </h2>

              <div className="space-y-4">
                {[
                  "Understand full-stack development fundamentals",
                  "Build reusable React components",
                  "Manage application state effectively",
                  "Develop REST APIs using Node.js and Express",
                  "Work with MongoDB databases",
                  "Build and deploy a real-world project",
                ].map((item, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 text-sm text-[#B5A9C9]"
                  >
                    <CheckCircle2
                      size={17}
                      className="mt-0.5 shrink-0 text-[#00C99A]"
                    />
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#332442] bg-[#191426] p-5">
              <h2 className="mb-4 flex items-center gap-2 font-bold">
                <Trophy size={19} className="text-[#FF8A32]" />
                Course Outcome
              </h2>

              <p className="text-sm leading-7 text-[#B5A9C9]">
                After completing this course, you will be able to develop
                full-stack applications using MongoDB, Express.js, React and
                Node.js.
              </p>
            </div>
          </div>

          {/* COURSE INFORMATION */}
          <div className="h-fit rounded-xl border border-[#332442] bg-[#191426] p-5">
            <h2 className="mb-5 font-bold">Course Information</h2>

            <div className="space-y-5">
              <InfoRow label="Course Name" value={course.title} />
              <InfoRow label="Category" value={course.category} />
              <InfoRow label="Difficulty" value={course.level} />
              <InfoRow label="Duration" value={`${course.duration} Days`} />
              <InfoRow label="Sprints" value={String(course.sprints)} />
              <InfoRow label="Course Status" value={course.status} />
            </div>
          </div>
        </div>
      )}

      {/* DAILY LEARNING */}
      {activeTab === "Daily Learning" && (
        <div className="mt-6">
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold">Daily Learning Plan</h2>

              <p className="mt-1 text-sm text-[#81758F]">
                Follow your daily lessons and track your progress.
              </p>
            </div>

            <span className="rounded-full border border-[#00C99A]/20 bg-[#00C99A]/10 px-3 py-1.5 text-xs font-medium text-[#00C99A]">
              {completedDays}/{dailyLessons.length} Completed
            </span>
          </div>

          <div className="space-y-4">
            {dailyLessons.map((lesson) => (
              <div
                key={lesson.day}
                className="overflow-hidden rounded-xl border border-[#332442] bg-[#191426]"
              >
                <button
                  onClick={() => toggleDay(lesson.day)}
                  className="flex w-full items-center justify-between gap-4 p-4 text-left transition hover:bg-[#241B32]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {lesson.completed ? (
                      <CheckCircle2
                        size={22}
                        className="shrink-0 text-[#00C99A]"
                      />
                    ) : (
                      <Circle size={22} className="shrink-0 text-[#81758F]" />
                    )}

                    <div className="min-w-0">
                      <p className="text-xs text-[#81758F]">
                        DAY {String(lesson.day).padStart(2, "0")}
                      </p>

                      <h3 className="truncate font-semibold text-[#F8F7FF]">
                        {lesson.title}
                      </h3>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span className="hidden text-xs text-[#81758F] sm:block">
                      {lesson.duration}
                    </span>

                    {expandedDay === lesson.day ? (
                      <ChevronUp size={18} className="text-[#FF8A32]" />
                    ) : (
                      <ChevronDown size={18} className="text-[#81758F]" />
                    )}
                  </div>
                </button>

                {expandedDay === lesson.day && (
                  <div className="border-t border-[#332442] p-4">
                    <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-[#81758F]">
                      Topics Covered
                    </p>

                    <div className="space-y-3">
                      {lesson.topics.map((topic, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-3 text-sm text-[#B5A9C9]"
                        >
                          <CheckCircle2
                            size={16}
                            className={
                              lesson.completed
                                ? "text-[#00C99A]"
                                : "text-[#81758F]"
                            }
                          />
                          {topic}
                        </div>
                      ))}
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <button className="flex items-center gap-2 rounded-lg bg-[#FF6B00] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#E85D00]">
                        <Play size={14} />
                        {lesson.completed ? "Review Lesson" : "Start Learning"}
                      </button>

                      <span className="text-xs text-[#81758F]">
                        <Clock3 size={13} className="mr-1 inline" />
                        {lesson.duration}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ATTENDANCE */}
      {activeTab === "Attendance" && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              icon={<CalendarDays size={22} />}
              label="Total Sessions"
              value="20"
              color="text-[#B56CFF]"
              background="bg-[#8B5CF6]/10"
            />

            <StatCard
              icon={<CheckCircle2 size={22} />}
              label="Present"
              value="18"
              color="text-[#00C99A]"
              background="bg-[#00C99A]/10"
            />

            <StatCard
              icon={<ClipboardCheck size={22} />}
              label="Attendance"
              value="90%"
              color="text-[#FF8A32]"
              background="bg-[#FF6B00]/10"
            />
          </div>

          <div className="rounded-xl border border-[#332442] bg-[#191426] p-5">
            <h2 className="mb-5 font-bold">Attendance History</h2>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[550px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#332442] text-xs text-[#81758F]">
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Session</th>
                    <th className="px-4 py-3 font-medium">Duration</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {attendanceRecords.map((record, index) => (
                    <tr
                      key={index}
                      className="border-b border-[#332442]/60 last:border-0"
                    >
                      <td className="px-4 py-4 text-[#B5A9C9]">
                        {record.date}
                      </td>

                      <td className="px-4 py-4 text-[#F8F7FF]">
                        {record.session}
                      </td>

                      <td className="px-4 py-4 text-[#B5A9C9]">
                        {record.duration}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            record.status === "Present"
                              ? "bg-[#00C99A]/10 text-[#00C99A]"
                              : "bg-red-500/10 text-red-400"
                          }`}
                        >
                          {record.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* RESOURCES */}
      {activeTab === "Resources" && (
        <div className="mt-6">
          <div className="mb-5">
            <h2 className="text-lg font-bold">Course Resources</h2>

            <p className="mt-1 text-sm text-[#81758F]">
              Access your learning materials and references.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {resources.map((resource, index) => {
              const ResourceIcon = resource.icon;

              return (
                <div
                  key={index}
                  className="flex items-center justify-between gap-4 rounded-xl border border-[#332442] bg-[#191426] p-5 transition hover:border-[#FF6B00]/40"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg border border-[#FF6B00]/20 bg-[#FF6B00]/10 p-3 text-[#FF8A32]">
                      <ResourceIcon size={22} />
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold">
                        {resource.title}
                      </h3>

                      <p className="mt-1 text-xs text-[#81758F]">
                        {resource.description}
                      </p>

                      <span className="mt-2 inline-block text-xs text-[#FF8A32]">
                        {resource.type}
                      </span>
                    </div>
                  </div>

                  <button
                    className="rounded-lg p-2 text-[#A79BBE] transition hover:bg-[#2A2039] hover:text-[#FF8A32]"
                    title="Open resource"
                  >
                    {resource.type === "LINK" ? (
                      <ExternalLink size={18} />
                    ) : (
                      <Download size={18} />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CERTIFICATE */}
      {activeTab === "Certificate" && (
        <div className="mt-6 flex min-h-80 items-center justify-center rounded-xl border border-[#332442] bg-[#191426] p-6">
          {course.progress === 100 ? (
            <div className="max-w-md text-center">
              <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-[#00C99A]/20 bg-[#00C99A]/10 text-[#00C99A]">
                <Award size={38} />
              </div>

              <h2 className="text-xl font-bold">Congratulations!</h2>

              <p className="mt-2 text-sm text-[#81758F]">
                You have successfully completed this course. Your certificate is
                ready.
              </p>

              <button className="mt-6 flex items-center gap-2 rounded-lg bg-[#FF6B00] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#E85D00]">
                <Download size={17} />
                Download Certificate
              </button>
            </div>
          ) : (
            <div className="max-w-md text-center">
              <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-[#81758F]/20 bg-[#81758F]/10 text-[#81758F]">
                <Lock size={34} />
              </div>

              <h2 className="text-xl font-bold">Certificate Locked</h2>

              <p className="mt-2 text-sm leading-6 text-[#81758F]">
                Complete your course to unlock and download your certificate.
              </p>

              <div className="mx-auto mt-5 max-w-xs">
                <div className="mb-2 flex justify-between text-xs text-[#A79BBE]">
                  <span>Course Progress</span>
                  <span>{course.progress}%</span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-[#332442]">
                  <div
                    className="h-full rounded-full bg-[#FF6B00]"
                    style={{
                      width: `${course.progress}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// STAT CARD
const StatCard = ({
  icon,
  label,
  value,
  color,
  background,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  color: string;
  background: string;
}) => {
  return (
    <div className="rounded-xl border border-[#332442] bg-[#191426] p-4 transition hover:border-[#FF6B00]/30">
      <div
        className={`mb-3 flex h-10 w-10 items-center justify-center rounded-lg ${background} ${color}`}
      >
        {icon}
      </div>

      <p className="text-xs text-[#81758F]">{label}</p>

      <h3 className="mt-1 text-xl font-bold text-[#F8F7FF]">{value}</h3>
    </div>
  );
};

// INFORMATION ROW
const InfoRow = ({ label, value }: { label: string; value: string }) => {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#332442] pb-3 last:border-0 last:pb-0">
      <span className="text-sm text-[#81758F]">{label}</span>

      <span className="text-right text-sm font-medium text-[#F8F7FF]">
        {value}
      </span>
    </div>
  );
};

export default CourseDetails;
