import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  Copy,
  Check,
  RefreshCw,
  Timer,
  Users,
  ClipboardCheck,
  CircleCheck,
  Search,
  ChevronLeft,
  ChevronRight,
  Clock3,
  CalendarDays,
  Info,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:7777";

type InternshipFilter =
  | "Overall"
  | "Full Time"
  | "5 Days"
  | "15 Days"
  | "45 Days";

type DateRange = "7 Days" | "1 Month" | "2 Months" | "3 Months" | "6 Months";

type AttendanceStatus = "Present" | "Absent";

interface Intern {
  id: string;
  name: string;
  internId: string;
  internshipType: Exclude<InternshipFilter, "Overall">;
}

interface AnalyticsItem {
  date: string;
  present: number;
  absent: number;
  total: number;
  percentage: number;
}

interface AttendanceHistory {
  id: string;
  date: string;
  status: AttendanceStatus;
  time: string;
}

const FILTERS: InternshipFilter[] = [
  "Overall",
  "Full Time",
  "5 Days",
  "15 Days",
  "45 Days",
];

const DATE_RANGES: DateRange[] = [
  "7 Days",
  "1 Month",
  "2 Months",
  "3 Months",
  "6 Months",
];

const PAGE_SIZE = 5;

// --------------------------------------------------
// MOCK INTERN DATA
// --------------------------------------------------

const MOCK_INTERNS: Intern[] = [
  {
    id: "1",
    name: "Manivass",
    internId: "A2-2026-001",
    internshipType: "Full Time",
  },
  {
    id: "2",
    name: "Mukesh",
    internId: "A2-2026-002",
    internshipType: "Full Time",
  },
  { id: "3", name: "Mohan", internId: "A2-2026-003", internshipType: "5 Days" },
  {
    id: "4",
    name: "Sidharth",
    internId: "A2-2026-004",
    internshipType: "15 Days",
  },
  {
    id: "5",
    name: "Kavin Kumar",
    internId: "A2-2026-005",
    internshipType: "45 Days",
  },
  {
    id: "6",
    name: "Guhan",
    internId: "A2-2026-006",
    internshipType: "Full Time",
  },
  {
    id: "7",
    name: "Nagaprasad",
    internId: "A2-2026-007",
    internshipType: "15 Days",
  },
  {
    id: "8",
    name: "Naveen Kumar",
    internId: "A2-2026-008",
    internshipType: "5 Days",
  },
];

// --------------------------------------------------
// MOCK GRAPH DATA
// --------------------------------------------------

const getMockAnalytics = (
  range: DateRange,
  filter: InternshipFilter,
): AnalyticsItem[] => {
  const config: Record<DateRange, { days: number; points: number }> = {
    "7 Days": { days: 7, points: 7 },
    "1 Month": { days: 30, points: 6 },
    "2 Months": { days: 60, points: 7 },
    "3 Months": { days: 90, points: 7 },
    "6 Months": { days: 180, points: 7 },
  };

  const totals: Record<InternshipFilter, number> = {
    Overall: 24,
    "Full Time": 10,
    "5 Days": 5,
    "15 Days": 6,
    "45 Days": 3,
  };

  const { days, points } = config[range];
  const total = totals[filter];

  return Array.from({ length: points }, (_, index) => {
    const daysAgo =
      points === 1
        ? 0
        : Math.round(days - 1 - (index * (days - 1)) / (points - 1));

    const date = new Date();
    date.setDate(date.getDate() - daysAgo);

    const percentage = 62 + ((index * 17 + filter.length * 11) % 29);
    const present = Math.min(total, Math.round((total * percentage) / 100));
    const absent = total - present;

    return {
      date:
        range === "7 Days"
          ? date.toLocaleDateString("en-IN", { weekday: "short" })
          : date.toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
            }),
      present,
      absent,
      total,
      percentage: Math.round((present / total) * 100),
    };
  });
};

// --------------------------------------------------
// MOCK INDIVIDUAL ATTENDANCE
// --------------------------------------------------

const createHistory = (internId: string, seed: number): AttendanceHistory[] => {
  return Array.from({ length: 30 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - index);

    const isPresent = (index * 7 + seed * 3) % 5 !== 0;

    return {
      id: `${internId}-${index}`,
      date: date.toISOString(),
      status: isPresent ? "Present" : "Absent",
      time: isPresent
        ? `${date.toISOString().slice(0, 10)}T09:${String(
            5 + ((index * 7) % 50),
          ).padStart(2, "0")}:00+05:30`
        : "",
    };
  });
};

const MOCK_ATTENDANCE: Record<string, AttendanceHistory[]> = {
  "1": createHistory("1", 1),
  "2": createHistory("2", 2),
  "3": createHistory("3", 3),
  "4": createHistory("4", 4),
  "5": createHistory("5", 5),
  "6": createHistory("6", 6),
  "7": createHistory("7", 7),
  "8": createHistory("8", 8),
};

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

const GenerateAttendanceOTP = () => {
  const [otp, setOtp] = useState("");
  const [timeLeft, setTimeLeft] = useState(0);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);

  const [activeFilter, setActiveFilter] = useState<InternshipFilter>("Overall");

  const [dateRange, setDateRange] = useState<DateRange>("1 Month");
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);

  const [selectedInternId, setSelectedInternId] = useState("1");
  const [internSearch, setInternSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  // --------------------------------------------------
  // GRAPH DATA
  // --------------------------------------------------

  const analytics = useMemo(
    () => getMockAnalytics(dateRange, activeFilter),
    [dateRange, activeFilter],
  );

  const maxCount = Math.max(...analytics.map((item) => item.total), 1);

  const chartMax = Math.ceil(maxCount / 5) * 5;

  // --------------------------------------------------
  // SELECTED INTERN
  // --------------------------------------------------

  const selectedIntern = MOCK_INTERNS.find(
    (intern) => intern.id === selectedInternId,
  );

  const attendanceHistory = MOCK_ATTENDANCE[selectedInternId] || [];

  const totalPresent = attendanceHistory.filter(
    (record) => record.status === "Present",
  ).length;

  const totalAbsent = attendanceHistory.length - totalPresent;

  const attendancePercentage =
    attendanceHistory.length > 0
      ? Math.round((totalPresent / attendanceHistory.length) * 100)
      : 0;

  const totalPages = Math.ceil(attendanceHistory.length / PAGE_SIZE);

  const paginatedHistory = attendanceHistory.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  // --------------------------------------------------
  // INTERN SEARCH
  // --------------------------------------------------

  const filteredInterns = MOCK_INTERNS.filter(
    (intern) =>
      intern.name.toLowerCase().includes(internSearch.toLowerCase()) ||
      intern.internId.toLowerCase().includes(internSearch.toLowerCase()),
  );

  // --------------------------------------------------
  // OTP COUNTDOWN
  // --------------------------------------------------

  useEffect(() => {
    if (!expiresAt) return;

    const updateTimer = () => {
      const remaining = Math.max(
        0,
        Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000),
      );

      setTimeLeft(remaining);
      setIsActive(remaining > 0);
    };

    updateTimer();

    const timer = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  // --------------------------------------------------
  // GENERATE OTP
  // --------------------------------------------------

  const generateOTP = async () => {
    try {
      setGenerating(true);

      const response = await axios.post(
        `${BASE_URL}/generateAttendanceOTP`,
        {},
        {
          withCredentials: true,
          timeout: 10000,
        },
      );

      if (response.data.success) {
        setOtp(response.data.otp);
        setExpiresAt(response.data.expiresAt);
        setTimeLeft(60);
        setIsActive(true);

        toast.success("OTP generated successfully!");
      }
    } catch (error: any) {
      toast.error(
        error.code === "ECONNABORTED"
          ? "Request timed out. Check backend."
          : error.response?.data?.message || "OTP generation failed",
      );
    } finally {
      setGenerating(false);
    }
  };

  // --------------------------------------------------
  // COPY OTP
  // --------------------------------------------------

  const copyOTP = async () => {
    if (!otp || !isActive) return;

    try {
      await navigator.clipboard.writeText(otp);
      setCopied(true);
      toast.success("OTP copied successfully!");

      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Unable to copy OTP");
    }
  };

  const handleRefresh = () => {
    setActiveFilter("Overall");
    setDateRange("1 Month");
    setHoveredPoint(null);
    setInternSearch("");
    setCurrentPage(1);
    toast.success("Attendance view refreshed");
  };

  const changeIntern = (id: string) => {
    setSelectedInternId(id);
    setCurrentPage(1);
  };

  const progress = (timeLeft / 60) * 100;

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#1B1934]">
      <Toaster position="top-right" />

      <main className="w-full space-y-6">
        {/* HEADER */}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm">
              <span className="font-medium text-[#FF5F2E]">
                Admin Workspace
              </span>
              <span className="text-gray-400">/</span>
              <span className="text-gray-500">Attendance</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
              Generate Attendance OTP
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Generate a secure attendance code for all interns.
            </p>
          </div>

          <button
            onClick={handleRefresh}
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#1B1934] transition hover:bg-gray-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {/* OTP CARD - ORIGINAL NAVY BACKGROUND */}

        <section className="overflow-hidden rounded-2xl border border-white bg-white shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_190px]">
            <div className="bg-[#1B1934] p-5 text-white md:p-7">
              <div className="mb-5 flex justify-center">
                <span
                  className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                    isActive
                      ? "bg-green-100 text-green-700"
                      : "bg-[#FFF0E6] text-[#FF5F2E]"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isActive ? "bg-green-500" : "bg-[#FF5F2E]"
                    }`}
                  />
                  {isActive ? "Attendance Session Active" : "Ready to Generate"}
                </span>
              </div>

              <div className="flex justify-center gap-2">
                {(otp || "------").split("").map((digit, index) => (
                  <div
                    key={index}
                    className="flex h-12 w-11 items-center justify-center rounded-lg border border-[#FF5F2E]/10 bg-[#FFE4D5] text-2xl font-bold text-[#1B1934] sm:h-14 sm:w-12"
                  >
                    {digit}
                  </div>
                ))}
              </div>

              <p className="mt-3 text-center text-xs text-gray-300">
                {otp
                  ? "Share this code with all interns"
                  : "Generate a new code to start attendance"}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
                <div className="flex items-center gap-2">
                  <Timer size={19} className="text-white" />
                  <div>
                    <p className="text-xs text-gray-300">Valid for</p>
                    <p className="text-xl font-bold text-[#FF5F2E]">
                      {timeLeft}s
                    </p>
                  </div>
                </div>

                <div className="hidden h-10 w-px bg-white/20 sm:block" />

                <button
                  onClick={generateOTP}
                  disabled={generating}
                  className="flex items-center gap-2 rounded-xl bg-[#FF5F2E] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#e94e22] disabled:opacity-60"
                >
                  <RefreshCw
                    size={16}
                    className={generating ? "animate-spin" : ""}
                  />
                  {generating ? "Generating..." : "Generate OTP"}
                </button>

                <button
                  onClick={copyOTP}
                  disabled={!isActive}
                  className="flex items-center gap-2 rounded-xl bg-white/20 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/30 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? "Copied" : "Copy Code"}
                </button>
              </div>

              <div className="mx-auto mt-5 max-w-md">
                <div className="mb-1 flex justify-between text-[11px] text-gray-400">
                  <span>OTP validity</span>
                  <span>{timeLeft} / 60 seconds</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-[#FF5F2E] transition-all duration-1000"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>

            {/* TIMER STATUS */}

            <div className="flex flex-col items-center justify-center border-t border-gray-100 bg-white p-5 lg:border-l lg:border-t-0">
              <h3 className="mb-4 text-sm font-bold">OTP Status</h3>

              <div className="relative flex h-28 w-28 items-center justify-center">
                <svg
                  className="-rotate-90"
                  width="112"
                  height="112"
                  viewBox="0 0 112 112"
                >
                  <circle
                    cx="56"
                    cy="56"
                    r="47"
                    stroke="#FFE4D5"
                    strokeWidth="7"
                    fill="none"
                  />
                  <circle
                    cx="56"
                    cy="56"
                    r="47"
                    stroke="#FF5F2E"
                    strokeWidth="7"
                    fill="none"
                    strokeDasharray={295.3}
                    strokeDashoffset={295.3 - (295.3 * progress) / 100}
                    strokeLinecap="round"
                    className="transition-all duration-1000"
                  />
                </svg>

                <div className="absolute text-center">
                  <h2 className="text-2xl font-bold">{timeLeft}s</h2>
                  <p className="text-[10px] text-gray-500">
                    {isActive ? "Remaining" : "Expired"}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-1.5 text-center text-xs text-gray-500">
                <Info size={14} className="text-[#FF5F2E]" />
                {isActive
                  ? "Code expires automatically"
                  : "Generate a new code"}
              </div>
            </div>
          </div>
        </section>

        {/* ATTENDANCE OVERVIEW */}

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Attendance Overview</h2>
              <p className="mt-1 text-sm text-gray-500">
                Track present and absent attendance trends.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-[#F6F3EC] px-3 py-2 text-xs font-medium text-gray-600">
              <CalendarDays size={15} className="text-[#FF5F2E]" />
              Attendance Analytics
            </div>
          </div>

          {/* INTERNSHIP FILTERS */}

          <div className="mb-5 flex flex-wrap gap-2">
            {FILTERS.map((filter) => (
              <button
                key={filter}
                onClick={() => {
                  setActiveFilter(filter);
                  setHoveredPoint(null);
                }}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  activeFilter === filter
                    ? "bg-[#1B1934] text-white"
                    : "bg-[#F6F3EC] text-gray-600 hover:bg-[#FFE4D5] hover:text-[#FF5F2E]"
                }`}
              >
                {filter}
              </button>
            ))}
          </div>

          {/* DATE FILTER */}

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-gray-500">
              Attendance statistics for {activeFilter}
            </p>

            <select
              value={dateRange}
              onChange={(e) => {
                setDateRange(e.target.value as DateRange);
                setHoveredPoint(null);
              }}
              className="h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-[#1B1934] outline-none focus:border-[#FF5F2E] focus:bg-white focus:ring-2 focus:ring-[#FF5F2E]/10"
            >
              {DATE_RANGES.map((range) => (
                <option key={range} value={range}>
                  Last {range}
                </option>
              ))}
            </select>
          </div>

          {/* CHART LEGEND */}

          <div className="mb-5 flex items-center gap-5">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <span className="h-3 w-3 rounded-sm bg-blue-600" />
              Present
            </div>

            <div className="flex items-center gap-2 text-sm text-gray-600">
              <span className="h-3 w-3 rounded-sm bg-green-600" />
              Absent
            </div>
          </div>

          {/* HOVER DETAILS */}

          <div className="mb-4 min-h-[76px]">
            {hoveredPoint !== null && analytics[hoveredPoint] ? (
              <div className="flex flex-wrap items-center gap-6 rounded-xl border border-gray-100 bg-[#FCFBF8] px-4 py-3">
                <div>
                  <p className="text-xs text-gray-500">
                    {analytics[hoveredPoint].date}
                  </p>
                  <p className="text-sm font-bold">Attendance Details</p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Present</p>
                  <p className="text-lg font-bold text-blue-600">
                    {analytics[hoveredPoint].present}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Absent</p>
                  <p className="text-lg font-bold text-green-600">
                    {analytics[hoveredPoint].absent}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Attendance</p>
                  <p className="text-lg font-bold text-[#FF5F2E]">
                    {analytics[hoveredPoint].percentage}%
                  </p>
                </div>
              </div>
            ) : (
              <p className="flex items-center gap-2 pt-2 text-xs text-gray-400">
                <Info size={14} />
                Hover over a bar to view present and absent details.
              </p>
            )}
          </div>

          {/* BAR CHART */}

          <div className="w-full overflow-x-auto">
            <svg
              viewBox="0 0 900 370"
              className="w-full min-w-[600px]"
              preserveAspectRatio="xMidYMid meet"
            >
              {/* Y AXIS AND GRID */}

              {Array.from({ length: 6 }, (_, index) => {
                const value = (chartMax / 5) * (5 - index);
                const y = 300 - (index * 270) / 5;

                return (
                  <g key={index}>
                    <line
                      x1="65"
                      y1={y}
                      x2="875"
                      y2={y}
                      stroke="#E5E7EB"
                      strokeDasharray="4 5"
                    />

                    <text
                      x="48"
                      y={y + 4}
                      textAnchor="end"
                      fontSize="12"
                      fill="#9CA3AF"
                    >
                      {Math.round(value)}
                    </text>
                  </g>
                );
              })}

              {/* BAR GROUPS */}

              {analytics.map((item, index) => {
                const groupWidth = 810 / analytics.length;
                const centerX = 65 + groupWidth * index + groupWidth / 2;

                const barWidth = Math.min(25, groupWidth * 0.22);

                const presentHeight = (item.present / chartMax) * 270;

                const absentHeight = (item.absent / chartMax) * 270;

                const presentX = centerX - barWidth - 3;
                const absentX = centerX + 3;

                const isHovered = hoveredPoint === index;

                return (
                  <g
                    key={`${item.date}-${index}`}
                    onMouseEnter={() => setHoveredPoint(index)}
                    onMouseLeave={() => setHoveredPoint(null)}
                    className="cursor-pointer"
                  >
                    {/* Present bar */}

                    <rect
                      x={presentX}
                      y={300 - presentHeight}
                      width={barWidth}
                      height={presentHeight}
                      rx="5"
                      fill="#2563EB"
                      opacity={isHovered ? 1 : 0.85}
                      className="transition-all duration-200"
                    />

                    {/* Absent bar */}

                    <rect
                      x={absentX}
                      y={300 - absentHeight}
                      width={barWidth}
                      height={absentHeight}
                      rx="5"
                      fill="#16A34A"
                      opacity={isHovered ? 1 : 0.85}
                      className="transition-all duration-200"
                    />

                    {/* Hover highlight */}

                    {isHovered && (
                      <rect
                        x={centerX - groupWidth / 2 + 5}
                        y="20"
                        width={groupWidth - 10}
                        height="280"
                        rx="8"
                        fill="#F6F3EC"
                        opacity="0.35"
                        pointerEvents="none"
                      />
                    )}

                    {/* X AXIS LABEL */}

                    <text
                      x={centerX}
                      y="330"
                      textAnchor="middle"
                      fontSize="12"
                      fill="#6B7280"
                    >
                      {item.date}
                    </text>

                    {/* Invisible hover target */}

                    <rect
                      x={centerX - groupWidth / 2}
                      y="20"
                      width={groupWidth}
                      height="310"
                      fill="transparent"
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        {/* INDIVIDUAL INTERN ATTENDANCE */}

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-[#1B1934] p-3 text-white">
                <ClipboardCheck size={22} />
              </div>

              <div>
                <h2 className="text-xl font-bold">Intern Attendance Details</h2>
                <p className="mt-1 text-sm text-gray-500">
                  View individual intern attendance history.
                </p>
              </div>
            </div>

            {/* INTERN SEARCH */}

            <div className="relative w-full lg:w-80">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="text"
                value={internSearch}
                onChange={(e) => setInternSearch(e.target.value)}
                placeholder="Search intern name or ID..."
                className="h-11 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-4 text-sm text-[#1B1934] outline-none placeholder:text-gray-400 focus:border-[#FF5F2E] focus:bg-white focus:ring-2 focus:ring-[#FF5F2E]/10"
              />

              {internSearch && (
                <div className="absolute left-0 right-0 top-12 z-20 max-h-52 overflow-y-auto rounded-xl border border-gray-200 bg-white p-1 shadow-lg">
                  {filteredInterns.length > 0 ? (
                    filteredInterns.map((intern) => (
                      <button
                        key={intern.id}
                        onClick={() => {
                          changeIntern(intern.id);
                          setInternSearch("");
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition hover:bg-[#FFF0E6]"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#1B1934]">
                            {intern.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {intern.internId}
                          </p>
                        </div>

                        {selectedInternId === intern.id && (
                          <Check size={16} className="text-[#FF5F2E]" />
                        )}
                      </button>
                    ))
                  ) : (
                    <p className="p-3 text-sm text-gray-500">
                      No interns found.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {selectedIntern && (
            <>
              {/* INTERN SUMMARY */}

              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-100 bg-[#FCFBF8] p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FFE4D5] text-lg font-bold text-[#FF5F2E]">
                    {selectedIntern.name.charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <h3 className="font-bold">{selectedIntern.name}</h3>
                    <p className="text-xs text-gray-500">
                      {selectedIntern.internId} ·{" "}
                      {selectedIntern.internshipType}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <span className="rounded-lg bg-green-50 px-3 py-2 text-xs font-semibold text-green-700">
                    {totalPresent} Present
                  </span>

                  <span className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">
                    {totalAbsent} Absent
                  </span>

                  <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">
                    {attendancePercentage}% Attendance
                  </span>
                </div>
              </div>

              {/* ATTENDANCE TABLE */}

              <div className="overflow-x-auto rounded-xl border border-gray-100">
                <table className="w-full min-w-[750px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-gray-200 bg-[#F6F3EC]">
                      <th className="px-5 py-4 text-xs font-bold">S.No</th>
                      <th className="px-5 py-4 text-xs font-bold">Date</th>
                      <th className="px-5 py-4 text-xs font-bold">
                        Intern Name
                      </th>
                      <th className="px-5 py-4 text-xs font-bold">Intern ID</th>
                      <th className="px-5 py-4 text-xs font-bold">Status</th>
                      <th className="px-5 py-4 text-xs font-bold">
                        Check-in Time
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {paginatedHistory.map((record, index) => (
                      <tr
                        key={record.id}
                        className="border-b border-gray-100 transition hover:bg-[#FCFBF8]"
                      >
                        <td className="px-5 py-4 text-sm text-gray-600">
                          {(currentPage - 1) * PAGE_SIZE + index + 1}
                        </td>

                        <td className="px-5 py-4 text-sm font-medium">
                          {new Date(record.date).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>

                        <td className="px-5 py-4 text-sm font-semibold">
                          {selectedIntern.name}
                        </td>

                        <td className="px-5 py-4 text-sm text-gray-600">
                          {selectedIntern.internId}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                              record.status === "Present"
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-600"
                            }`}
                          >
                            {record.status === "Present" ? (
                              <CircleCheck size={13} />
                            ) : (
                              <Clock3 size={13} />
                            )}
                            {record.status}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-sm text-gray-600">
                          {record.status === "Present" && record.time
                            ? new Date(record.time).toLocaleTimeString(
                                "en-IN",
                                {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                  timeZone: "Asia/Kolkata",
                                },
                              )
                            : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* PAGINATION */}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-gray-500">
                  Showing{" "}
                  <span className="font-semibold text-[#1B1934]">
                    {attendanceHistory.length === 0
                      ? 0
                      : (currentPage - 1) * PAGE_SIZE + 1}
                  </span>
                  {" - "}
                  <span className="font-semibold text-[#1B1934]">
                    {Math.min(
                      currentPage * PAGE_SIZE,
                      attendanceHistory.length,
                    )}
                  </span>
                  {" of "}
                  <span className="font-semibold text-[#1B1934]">
                    {attendanceHistory.length}
                  </span>{" "}
                  records
                </p>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      setCurrentPage((prev) => Math.max(1, prev - 1))
                    }
                    disabled={currentPage === 1}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white transition hover:bg-[#FFF0E6] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={17} />
                  </button>

                  {Array.from(
                    { length: totalPages },
                    (_, index) => index + 1,
                  ).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`h-9 min-w-9 rounded-lg px-3 text-sm font-semibold transition ${
                        currentPage === page
                          ? "bg-[#1B1934] text-white"
                          : "border border-gray-200 bg-white text-gray-600 hover:bg-[#FFF0E6]"
                      }`}
                    >
                      {page}
                    </button>
                  ))}

                  <button
                    onClick={() =>
                      setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                    }
                    disabled={currentPage === totalPages || totalPages === 0}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white transition hover:bg-[#FFF0E6] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
};

export default GenerateAttendanceOTP;
