import { useEffect, useRef, useState } from "react";
import axios from "axios";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Info,
  Search,
} from "lucide-react";
import BASE_URL from "./constant";
import AttendanceSummary from "./AttendanceSummary";
import { getDomainName } from "./internOptions";
import {
  formatDay,
  groupAttendance,
  sumAttendance,
  type ReportIntern,
  type View,
} from "./attendanceReport";

const TYPES = [
  { id: "overall", label: "Overall" },
  { id: "fulltime", label: "Full Time" },
  { id: "4days", label: "4 Days" },
  { id: "15days", label: "15 Days" },
  { id: "45days", label: "45 Days" },
];

const VIEWS: { id: View; label: string }[] = [
  { id: "day", label: "Day Wise" },
  { id: "week", label: "Weekly Wise" },
  { id: "month", label: "Monthly Wise" },
];

const PRESENT = "#16A34A";
const ABSENT = "#DC2626";
const ATTENDANCE = "#2563EB";

const PAGE_SIZE = 10;

const getTypeLabel = (id: string) => {
  const label = TYPES.find((type) => type.id === id)?.label ?? "";
  return id === "overall" ? "All internships" : `${label} Internship`;
};

// "BIT sathy" and "bit  Sathy " are the same college.
const collegeKey = (college: string) =>
  college.trim().replace(/\s+/g, " ").toLowerCase();

const card = "rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-7";
const control =
  "h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm text-[#1B1934] outline-none focus:border-[#FF5F2E] focus:ring-2 focus:ring-[#FF5F2E]/10";

const AttendanceOverview = ({ reloadKey }: { reloadKey: number }) => {
  const [interns, setInterns] = useState<ReportIntern[] | null>(null);
  const [error, setError] = useState("");

  const [type, setType] = useState("overall");
  const [view, setView] = useState<View>("day");
  const [hovered, setHovered] = useState<number | null>(null);

  const [search, setSearch] = useState("");
  const [college, setCollege] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [page, setPage] = useState(1);
  const [summary, setSummary] = useState<ReportIntern[] | null>(null);
  const historyRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let cancelled = false;

    axios
      .get(`${BASE_URL}/getAttendanceReport`, { withCredentials: true })
      .then((res) => {
        if (cancelled) return;
        setInterns(res.data.interns);
        setError("");
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("ATTENDANCE REPORT ERROR:", err);
        setError(
          err.response?.data?.message || "Unable to load attendance records.",
        );
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (selectedId) historyRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedId]);

  if (error || !interns) {
    return (
      <section className={`${card} text-center text-sm text-gray-500`}>
        {error || "Loading attendance..."}
      </section>
    );
  }

  const typeInterns = interns.filter(
    (intern) => type === "overall" || intern.category === type,
  );
  const overall = sumAttendance(typeInterns);

  // ---------- chart ----------
  const periods = groupAttendance(typeInterns, view);
  const highest = Math.max(
    ...periods.map((item) => Math.max(item.present, item.absent)),
    1,
  );
  const chartMax = Math.ceil(highest / 5) * 5;
  const details = hovered === null ? undefined : periods[hovered];

  // ---------- individual table ----------
  const colleges = [
    ...new Map(
      typeInterns
        .filter((intern) => intern.college.trim())
        .map((intern) => [collegeKey(intern.college), intern.college.trim()]),
    ),
  ].sort(([, a], [, b]) => a.localeCompare(b));

  const collegeInterns = typeInterns.filter(
    (intern) => !college || collegeKey(intern.college) === college,
  );
  const query = search.trim().toLowerCase();
  const tableInterns = collegeInterns.filter(
    (intern) =>
      intern.name.toLowerCase().includes(query) ||
      intern.internId.toLowerCase().includes(query),
  );
  // A college document needs a chosen college and somebody with attendance.
  const collegeSummary = collegeInterns.filter((intern) => intern.total > 0);

  // ---------- history of the clicked intern ----------
  const selected = typeInterns.find((intern) => intern._id === selectedId);
  const history = selected ? [...selected.records].reverse() : [];
  const totalPages = Math.max(1, Math.ceil(history.length / PAGE_SIZE));
  const pageStart = (page - 1) * PAGE_SIZE;

  const changeType = (id: string) => {
    setType(id);
    setHovered(null);
    setCollege("");
    setSelectedId("");
  };

  return (
    <>
      {/* ATTENDANCE OVERVIEW */}
      <section className={card}>
        <h2 className="mb-5 text-xl font-bold">Attendance Overview</h2>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {TYPES.map((item) => (
              <button
                key={item.id}
                onClick={() => changeType(item.id)}
                aria-pressed={type === item.id}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  type === item.id
                    ? "bg-[#1B1934] text-white"
                    : "bg-[#F6F3EC] text-gray-600 hover:bg-[#FFE4D5] hover:text-[#FF5F2E]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Chart view"
            value={view}
            onChange={(e) => {
              setView(e.target.value as View);
              setHovered(null);
            }}
            className={`${control} font-medium`}
          >
            {VIEWS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            ["Interns", typeInterns.length, "text-[#1B1934]"],
            ["Present", overall.present, "text-green-600"],
            ["Absent", overall.absent, "text-red-600"],
            [
              "Overall Attendance",
              overall.total ? `${overall.percentage}%` : "-",
              "text-blue-600",
            ],
          ].map(([label, value, color]) => (
            <div
              key={label}
              className="rounded-xl border border-gray-100 bg-[#FCFBF8] px-4 py-3"
            >
              <p className="text-xs text-gray-500">{label}</p>
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {periods.length === 0 ? (
          <p className="py-12 text-center text-sm text-gray-500">
            No attendance has been taken for these interns yet.
          </p>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-5 text-sm text-gray-600">
              {[
                ["Present", PRESENT],
                ["Absent", ABSENT],
                ["Attendance %", ATTENDANCE],
              ].map(([label, color]) => (
                <span key={label} className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 rounded-sm"
                    style={{ backgroundColor: color }}
                  />
                  {label}
                </span>
              ))}
            </div>

            <div className="mb-4 min-h-[66px]">
              {details ? (
                <div className="flex flex-wrap items-center gap-6 rounded-xl border border-gray-100 bg-[#FCFBF8] px-4 py-3">
                  <p className="text-sm font-bold">{details.label}</p>
                  {[
                    ["Present", details.present, "text-green-600"],
                    ["Absent", details.absent, "text-red-600"],
                    ["Attendance", `${details.percentage}%`, "text-blue-600"],
                  ].map(([label, value, color]) => (
                    <div key={label}>
                      <p className="text-xs text-gray-500">{label}</p>
                      <p className={`text-lg font-bold ${color}`}>{value}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="flex items-center gap-2 pt-2 text-xs text-gray-500">
                  <Info size={14} />
                  Hover over a bar to view present and absent details.
                </p>
              )}
            </div>

            <div className="w-full overflow-x-auto">
              <svg viewBox="0 0 900 215" className="w-full min-w-[600px]">
                {Array.from({ length: 6 }, (_, index) => {
                  const y = 180 - index * 30;

                  return (
                    <g key={index}>
                      <line
                        x1="65"
                        y1={y}
                        x2="875"
                        y2={y}
                        stroke="#E3E1EA"
                        strokeDasharray="4 5"
                      />
                      <text
                        x="48"
                        y={y + 4}
                        textAnchor="end"
                        fontSize="12"
                        fill="#5F5C72"
                      >
                        {(chartMax / 5) * index}
                      </text>
                    </g>
                  );
                })}

                {periods.map((item, index) => {
                  const groupWidth = 810 / periods.length;
                  const centerX = 65 + groupWidth * (index + 0.5);
                  const barWidth = Math.min(22, groupWidth * 0.25);
                  const presentHeight = (item.present / chartMax) * 150;
                  const absentHeight = (item.absent / chartMax) * 150;

                  return (
                    <g
                      key={item.key}
                      onMouseEnter={() => setHovered(index)}
                      onMouseLeave={() => setHovered(null)}
                      opacity={hovered === null || hovered === index ? 1 : 0.5}
                    >
                      <rect
                        x={centerX - barWidth - 2}
                        y={180 - presentHeight}
                        width={barWidth}
                        height={presentHeight}
                        rx="4"
                        fill={PRESENT}
                      />
                      <rect
                        x={centerX + 2}
                        y={180 - absentHeight}
                        width={barWidth}
                        height={absentHeight}
                        rx="4"
                        fill={ABSENT}
                      />
                      <text
                        x={centerX}
                        y={174 - Math.max(presentHeight, absentHeight)}
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="700"
                        fill={ATTENDANCE}
                      >
                        {item.percentage}%
                      </text>
                      <text
                        x={centerX}
                        y="202"
                        textAnchor="middle"
                        fontSize="12"
                        fill="#5F5C72"
                      >
                        {item.label}
                      </text>
                      {/* Invisible hover target */}
                      <rect
                        x={centerX - groupWidth / 2}
                        y="0"
                        width={groupWidth}
                        height="210"
                        fill="transparent"
                      />
                    </g>
                  );
                })}
              </svg>
            </div>
          </>
        )}
      </section>

      {/* INDIVIDUAL ATTENDANCE */}
      <section className={card}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-bold">Individual Attendance</h2>

          <div className="flex flex-wrap gap-3">
            <div className="relative">
              <Search
                size={17}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search intern name or ID..."
                aria-label="Search intern name or ID"
                className={`${control} w-60 pl-10`}
              />
            </div>

            <select
              aria-label="College"
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              className={`${control} max-w-60`}
            >
              <option value="">All Colleges</option>
              {colleges.map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={!college || collegeSummary.length === 0}
              title={college ? undefined : "Choose a college first"}
              onClick={() => setSummary(collegeSummary)}
              className="flex h-11 items-center gap-2 rounded-xl bg-[#FF5F2E] px-4 text-sm font-bold text-white transition hover:bg-[#E94F22] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FileText size={16} />
              College Summary
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-gray-100">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-[#F6F3EC]">
                {[
                  "#",
                  "Intern ID",
                  "Name",
                  "Domain",
                  "College",
                  "Present",
                  "Absent",
                  "Attendance",
                  "Document",
                ].map((heading) => (
                  <th key={heading} className="px-5 py-4 text-xs font-bold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableInterns.map((intern, index) => (
                <tr
                  key={intern._id}
                  onClick={() => {
                    setSelectedId(intern._id);
                    setPage(1);
                  }}
                  className={`group cursor-pointer border-b border-gray-100 transition hover:bg-[#FCFBF8] ${
                    selectedId === intern._id ? "bg-[#FFF0E6]" : ""
                  }`}
                >
                  <td className="px-5 py-4 text-gray-600">{index + 1}</td>
                  <td className="px-5 py-4 text-gray-600">
                    {intern.internId || "-"}
                  </td>
                  <td className="px-5 py-4">
                    {/* A real button for the keyboard; its click bubbles up to the row. */}
                    <button
                      type="button"
                      className="cursor-pointer text-left font-bold group-hover:text-[#E94F22] group-hover:underline"
                    >
                      {intern.name}
                    </button>
                  </td>
                  <td
                    className="px-5 py-4"
                    title={getDomainName(intern.domain)}
                  >
                    {intern.domain || "-"}
                  </td>
                  <td className="px-5 py-4 text-gray-600">
                    {intern.college || "-"}
                  </td>
                  <td className="px-5 py-4 font-semibold text-green-700">
                    {intern.present}
                  </td>
                  <td className="px-5 py-4 font-semibold text-red-600">
                    {intern.absent}
                  </td>
                  <td className="px-5 py-4 text-base font-bold text-blue-600">
                    {intern.total ? `${intern.percentage}%` : "-"}
                  </td>
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      disabled={intern.total === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSummary([intern]);
                      }}
                      aria-label={`Attendance summary of ${intern.name}`}
                      className="flex items-center gap-2 rounded-lg bg-[#1B1934] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#FF5F2E] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <FileText size={14} />
                      Summary
                    </button>
                  </td>
                </tr>
              ))}
              {tableInterns.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-10 text-center text-gray-500">
                    No interns found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ATTENDANCE HISTORY */}
      {selected && (
        <section ref={historyRef} className={`${card} scroll-mt-24`}>
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-[#1B1934] p-3 text-white">
              <ClipboardCheck size={22} />
            </div>
            <div>
              <h2 className="text-xl font-bold">{selected.name}</h2>
              <p className="text-sm text-gray-500">
                {selected.internId} · {getTypeLabel(selected.category)} ·{" "}
                {selected.total ? `${selected.percentage}% attendance` : "No attendance yet"}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-gray-100">
            <table className="w-full min-w-[500px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-[#F6F3EC]">
                  {["#", "Date", "Status", "Check-in Time"].map((heading) => (
                    <th key={heading} className="px-5 py-4 text-xs font-bold">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {history
                  .slice(pageStart, pageStart + PAGE_SIZE)
                  .map((record, index) => (
                    <tr key={record.date} className="border-b border-gray-100">
                      <td className="px-5 py-4 text-gray-600">
                        {pageStart + index + 1}
                      </td>
                      <td className="px-5 py-4 font-medium">
                        {formatDay(record.date)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                            record.status === "Present"
                              ? "bg-green-100 text-green-700"
                              : "bg-red-100 text-red-600"
                          }`}
                        >
                          {record.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-gray-600">
                        {record.status === "Present" && record.markedAt
                          ? new Date(record.markedAt).toLocaleTimeString(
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

          {totalPages > 1 && (
            <div className="mt-5 flex items-center justify-end gap-3 text-sm">
              <button
                aria-label="Previous page"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 disabled:opacity-40"
              >
                <ChevronLeft size={17} />
              </button>
              Page {page} of {totalPages}
              <button
                aria-label="Next page"
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 disabled:opacity-40"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          )}
        </section>
      )}

      {summary && (
        <AttendanceSummary
          interns={summary}
          typeLabel={getTypeLabel(
            summary.length === 1 ? summary[0].category : type,
          )}
          onClose={() => setSummary(null)}
        />
      )}
    </>
  );
};

export default AttendanceOverview;
