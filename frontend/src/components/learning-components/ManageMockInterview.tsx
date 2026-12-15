import { useCallback, useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import {
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Search,
  UserRoundCheck,
} from "lucide-react";
import BASE_URL from "../constant";
import { getDomainName } from "../internOptions";

type Attendance = "Present" | "Absent";

interface InterviewIntern {
  _id: string;
  name: string;
  internId: string;
  category: string;
  domain: string;
  completedCount: number; // all weeks
  interview: {
    attendance: Attendance;
    score: number | null;
    feedback: string;
  } | null;
}

interface WeekData {
  week: string; // Monday, YYYY-MM-DD
  currentWeek: string;
  completedByCategory: Record<string, number>;
  interns: InterviewIntern[];
}

const TYPES = [
  { id: "fulltime", title: "Full Time Interns", icon: UserRoundCheck },
  { id: "45days", title: "45 Days Internship", icon: CalendarDays },
  { id: "15days", title: "15 Days Internship", icon: CalendarCheck },
  { id: "4days", title: "4 Days Internship", icon: CalendarClock },
];

// Optional scores shown in the college progress report.
const SKILLS = [
  "Communication",
  "Coding",
  "SQL",
  "AI / LLM Concepts",
  "Problem Solving",
  "Project Explanation",
];

const STATUS_STYLES: Record<string, string> = {
  Completed: "bg-green-100 text-green-700",
  Absent: "bg-red-100 text-red-600",
  Pending: "bg-[#FFF0E6] text-[#C2410C]",
};

const getStatus = ({ interview }: InterviewIntern) =>
  !interview
    ? "Pending"
    : interview.attendance === "Present"
      ? "Completed"
      : "Absent";

const addDays = (date: string, days: number) => {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
};

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  });

const formatWeek = (week: string) =>
  `${formatDate(week)} - ${formatDate(addDays(week, 6))}`;

const field =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#1B1934] outline-none focus:border-[#FF5F2E] focus:ring-2 focus:ring-[#FF5F2E]/10";

export default function ManageMockInterview() {
  const [data, setData] = useState<WeekData | null>(null);
  const [week, setWeek] = useState(""); // "" = this week
  const [error, setError] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("All");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<InterviewIntern | null>(null);

  const load = useCallback(async () => {
    const res = await axios.get(`${BASE_URL}/getMockInterviews`, {
      params: week ? { week } : undefined,
      withCredentials: true,
    });
    return res.data as WeekData;
  }, [week]);

  useEffect(() => {
    let cancelled = false;

    load()
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError("");
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("MOCK INTERVIEW ERROR:", err);
        setError(
          err.response?.data?.message || "Unable to load mock interviews.",
        );
      });

    return () => {
      cancelled = true;
    };
  }, [load]);

  if (error || !data) {
    return (
      <p className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500">
        {error || "Loading mock interviews..."}
      </p>
    );
  }

  const query = search.trim().toLowerCase();
  const interns = data.interns.filter(
    (intern) =>
      (!type || intern.category === type) &&
      (status === "All" || getStatus(intern) === status) &&
      (intern.name.toLowerCase().includes(query) ||
        intern.internId.toLowerCase().includes(query)),
  );
  const isCurrentWeek = data.week === data.currentWeek;

  return (
    <div className="space-y-6 text-[#1B1934]">
      {/* THE FOUR INTERNSHIP TYPES */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {TYPES.map(({ id, title, icon: Icon }) => {
          const members = data.interns.filter((item) => item.category === id);
          const completed = members.filter(
            (item) => getStatus(item) === "Completed",
          ).length;

          return (
            <button
              key={id}
              type="button"
              aria-pressed={type === id}
              title={type === id ? "Show all types" : `Show only ${title}`}
              onClick={() => setType(type === id ? "" : id)}
              className={`rounded-2xl border bg-white p-5 text-left transition hover:border-orange-300 hover:shadow-lg ${
                type === id
                  ? "border-[#FF5F2E] ring-2 ring-[#FF5F2E]/20"
                  : "border-[#C9C6D8]"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1B1934] text-white">
                  <Icon size={21} />
                </span>
                <h3 className="font-bold">{title}</h3>
              </div>

              <p className="mt-4 text-3xl font-bold">
                {completed}
                <span className="text-lg text-[#5F5C72]">
                  {" "}
                  / {members.length}
                </span>
              </p>
              <p className="text-sm text-[#5F5C72]">
                completed {isCurrentWeek ? "this week" : formatWeek(data.week)}
              </p>

              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#F0EEF7]">
                <div
                  className="h-full rounded-full bg-green-600"
                  style={{
                    width: `${members.length ? (completed / members.length) * 100 : 0}%`,
                  }}
                />
              </div>

              <p className="mt-3 text-sm">
                Total completed: <b>{data.completedByCategory[id] ?? 0}</b>
              </p>
            </button>
          );
        })}
      </div>

      {/* WEEKLY INTERVIEWS */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <h2 className="text-lg font-bold">Weekly Mock Interview</h2>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous week"
              onClick={() => setWeek(addDays(data.week, -7))}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B1934] text-white transition hover:bg-[#FF5F2E]"
            >
              <ChevronLeft size={18} />
            </button>
            <p className="min-w-40 text-center text-sm font-bold">
              {formatWeek(data.week)}
              <span className="block text-xs font-normal text-[#5F5C72]">
                {isCurrentWeek ? "This week" : data.week.slice(0, 4)}
              </span>
            </p>
            <button
              type="button"
              aria-label="Next week"
              disabled={isCurrentWeek}
              onClick={() => setWeek(addDays(data.week, 7))}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B1934] text-white transition hover:bg-[#FF5F2E] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 px-5 pb-5 md:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search intern name or ID..."
              aria-label="Search intern name or ID"
              className={`${field} pl-11`}
            />
          </div>
          <select
            aria-label="Interview status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={`${field} md:w-48`}
          >
            <option value="All">All Status</option>
            <option>Completed</option>
            <option>Pending</option>
            <option>Absent</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-sm">
            <thead>
              <tr className="border-y border-gray-200 bg-[#F6F3EC]">
                {[
                  "#",
                  "Intern ID",
                  "Name",
                  "Domain",
                  "Status",
                  "Score",
                  "Feedback",
                  "Total Completed",
                  "Action",
                ].map((heading) => (
                  <th key={heading} className="px-5 py-4 text-xs font-bold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {interns.map((intern, index) => {
                const internStatus = getStatus(intern);

                return (
                  <tr key={intern._id} className="border-b border-gray-100">
                    <td className="px-5 py-4 text-gray-600">{index + 1}</td>
                    <td className="px-5 py-4 text-gray-600">
                      {intern.internId || "-"}
                    </td>
                    <td className="px-5 py-4 font-bold">{intern.name}</td>
                    <td
                      className="px-5 py-4"
                      title={getDomainName(intern.domain)}
                    >
                      {intern.domain || "-"}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${STATUS_STYLES[internStatus]}`}
                      >
                        {internStatus}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-bold">
                      {internStatus === "Completed"
                        ? `${intern.interview?.score} / 10`
                        : "-"}
                    </td>
                    <td className="max-w-72 whitespace-pre-line break-words px-5 py-4 text-gray-600">
                      {intern.interview?.feedback || "-"}
                    </td>
                    <td className="px-5 py-4 font-bold">
                      {intern.completedCount}
                    </td>
                    <td className="px-5 py-4">
                      {internStatus === "Completed" ? (
                        "-"
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelected(intern)}
                          className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#1B1934] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#FF5F2E]"
                        >
                          <ClipboardCheck size={15} />
                          Give Feedback
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {interns.length === 0 && (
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

      {selected && (
        <InterviewForm
          intern={selected}
          week={data.week}
          onClose={() => setSelected(null)}
          onSaved={async () => {
            setSelected(null);
            try {
              setData(await load());
            } catch {
              toast.error("Saved, but the list could not be reloaded.");
            }
          }}
        />
      )}
    </div>
  );
}

// Score and feedback are saved once; the server refuses a second time.
function InterviewForm({
  intern,
  week,
  onClose,
  onSaved,
}: {
  intern: InterviewIntern;
  week: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [attendance, setAttendance] = useState<Attendance>("Present");
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  const [focus, setFocus] = useState("");
  const [skillScores, setSkillScores] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    try {
      setSaving(true);
      const res = await axios.post(
        `${BASE_URL}/saveMockInterview`,
        {
          internId: intern._id,
          week,
          attendance,
          score,
          feedback,
          focus,
          breakdown: SKILLS.filter((skill) => skillScores[skill]).map(
            (skill) => ({ skill, score: skillScores[skill] }),
          ),
        },
        { withCredentials: true },
      );
      toast.success(res.data.message);
      onSaved();
    } catch (err) {
      toast.error(
        (axios.isAxiosError(err) && err.response?.data?.message) ||
          "Unable to save the interview.",
      );
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="interview-title"
      onKeyDown={(e) => {
        if (e.key === "Escape" && !saving) onClose();
      }}
      className="fixed inset-0 z-[60] flex overflow-y-auto bg-[#1B1934]/60 p-4 backdrop-blur-sm"
    >
      <form
        onSubmit={handleSubmit}
        className="m-auto w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="bg-[#1B1934] px-6 py-4 text-white">
          <h2 id="interview-title" className="text-lg font-bold">
            {intern.name}
          </h2>
          <p className="text-sm text-[#C9C6D8]">
            Mock interview, {formatWeek(week)}
          </p>
        </div>

        <div className="space-y-4 p-6">
          <label className="block text-sm font-semibold">
            Attendance
            <select
              autoFocus
              value={attendance}
              onChange={(e) => setAttendance(e.target.value as Attendance)}
              className={`${field} mt-2 font-normal`}
            >
              <option>Present</option>
              <option>Absent</option>
            </select>
          </label>

          {attendance === "Present" && (
            <>
              <label className="block text-sm font-semibold">
                Score / 10
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.1"
                  required
                  value={score}
                  onChange={(e) => setScore(e.target.value)}
                  placeholder="0 - 10"
                  className={`${field} mt-2 font-normal`}
                />
              </label>

              <label className="block text-sm font-semibold">
                Feedback
                <textarea
                  rows={4}
                  required
                  maxLength={1000}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Enter interview feedback"
                  className={`${field} mt-2 font-normal`}
                />
              </label>

              <label className="block text-sm font-semibold">
                Interview topic (optional)
                <input
                  value={focus}
                  maxLength={80}
                  onChange={(e) => setFocus(e.target.value)}
                  placeholder="Example: React and APIs"
                  className={`${field} mt-2 font-normal`}
                />
              </label>

              <fieldset>
                <legend className="text-sm font-semibold">
                  Skill scores / 10 for the college report (optional)
                </legend>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  {SKILLS.map((skill) => (
                    <label key={skill} className="text-xs text-[#5F5C72]">
                      {skill}
                      <input
                        type="number"
                        min="0"
                        max="10"
                        step="0.1"
                        value={skillScores[skill] ?? ""}
                        onChange={(e) =>
                          setSkillScores({
                            ...skillScores,
                            [skill]: e.target.value,
                          })
                        }
                        className={`${field} mt-1`}
                      />
                    </label>
                  ))}
                </div>
              </fieldset>

              <p className="rounded-xl bg-[#FFF0E6] px-4 py-3 text-sm">
                Please check before saving. Score and feedback can be given only
                once and cannot be changed later.
              </p>
            </>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-gray-300 px-4 py-3 text-sm font-bold transition hover:bg-[#F6F3EC] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#FF5F2E] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#E94F22] disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
