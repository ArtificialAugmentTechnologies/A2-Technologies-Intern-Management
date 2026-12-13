import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  Search,
  Users,
  CheckCircle2,
  XCircle,
  ClipboardCheck,
  Save,
  Star,
  UserRound,
  AlertCircle,
} from "lucide-react";
import { useNavigate } from "react-router";
import { useSelector } from "react-redux";
import type { RootState } from "../store/store";

type Attendance = "Not Marked" | "Present" | "Absent";

type Intern = {
  _id: string;
  fullName: string;
  email: string;
};

type InterviewRecord = {
  attendance: Attendance;
  score: number | null;
  updatedAt: string;
};

type Props = {
  interns?: Intern[];
};

const STORAGE_KEY = "a2-final-mock-interviews";

// MOCK INTERN DATA
const MOCK_INTERNS: Intern[] = [
  {
    _id: "intern001",
    fullName: "Arun Kumar",
    email: "arun@gmail.com",
  },
  {
    _id: "intern002",
    fullName: "Priya S",
    email: "priya@gmail.com",
  },
  {
    _id: "intern003",
    fullName: "Karthik M",
    email: "karthik@gmail.com",
  },
  {
    _id: "intern004",
    fullName: "Divya R",
    email: "divya@gmail.com",
  },
  {
    _id: "intern005",
    fullName: "Vijay Kumar",
    email: "vijay@gmail.com",
  },
];

const EMPTY_RECORD: InterviewRecord = {
  attendance: "Not Marked",
  score: null,
  updatedAt: "",
};

export default function ManageMockInterview({ interns = MOCK_INTERNS }: Props) {
  const [records, setRecords] = useState<Record<string, InterviewRecord>>({});

  const navigate = useNavigate();
  const user = useSelector((state: RootState) => state?.user?.user);

  useEffect(() => {
    if (user === null) {
      navigate("/login", { replace: true });
    }
  }, [user, navigate]);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [message, setMessage] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);

  // LOAD SAVED DATA
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved) {
        setRecords(JSON.parse(saved));
      }
    } catch (error) {
      console.error("Unable to load interview records:", error);
    }
  }, []);

  // GET INTERN RECORD
  const getRecord = (internId: string): InterviewRecord => {
    return records[internId] || EMPTY_RECORD;
  };

  // SEARCH AND FILTER
  const filteredInterns = useMemo(() => {
    return interns.filter((intern) => {
      const matchesSearch = `${intern.fullName} ${intern.email}`
        .toLowerCase()
        .includes(search.toLowerCase());

      const attendance = records[intern._id]?.attendance || "Not Marked";

      const matchesFilter = filter === "All" || attendance === filter;

      return matchesSearch && matchesFilter;
    });
  }, [interns, search, filter, records]);

  // SUMMARY
  const presentCount = interns.filter(
    (intern) => records[intern._id]?.attendance === "Present",
  ).length;

  const absentCount = interns.filter(
    (intern) => records[intern._id]?.attendance === "Absent",
  ).length;

  const markedCount = presentCount + absentCount;

  // UPDATE ATTENDANCE
  const handleAttendanceChange = (internId: string, attendance: Attendance) => {
    setRecords((previous) => {
      const current = previous[internId] || EMPTY_RECORD;

      return {
        ...previous,
        [internId]: {
          ...current,
          attendance,
          score: attendance === "Absent" ? null : current.score,
        },
      };
    });

    setMessage("");
  };

  // UPDATE SCORE
  const handleScoreChange = (internId: string, value: string) => {
    const score = value === "" ? null : Number(value);

    setRecords((previous) => {
      const current = previous[internId] || EMPTY_RECORD;

      return {
        ...previous,
        [internId]: {
          ...current,
          score,
        },
      };
    });

    setMessage("");
  };

  // SAVE INTERVIEW
  const handleSave = (internId: string) => {
    const record = getRecord(internId);

    if (record.attendance === "Not Marked") {
      setMessage("Please select attendance status.");
      return;
    }

    if (
      record.attendance === "Present" &&
      (record.score === null ||
        !Number.isFinite(record.score) ||
        record.score < 0 ||
        record.score > 10)
    ) {
      setMessage("Please enter a valid score between 0 and 10.");
      return;
    }

    setSavingId(internId);

    const updatedRecords = {
      ...records,
      [internId]: {
        ...record,
        score: record.attendance === "Absent" ? null : record.score,
        updatedAt: new Date().toISOString(),
      },
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedRecords));

      setRecords(updatedRecords);
      setMessage("Interview details saved successfully!");
    } catch (error) {
      console.error(error);
      setMessage("Unable to save interview details.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F3EC] p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* HEADER */}
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#FF5F2E]">
            Admin / Evaluation
          </p>

          <h1 className="mt-2 text-2xl font-bold text-[#1B1934] md:text-3xl">
            Final Mock Interview
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Manage final interview attendance and evaluate interns.
          </p>
        </div>

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            title="Total Interns"
            value={interns.length}
            icon={<Users size={21} />}
          />

          <SummaryCard
            title="Attended"
            value={presentCount}
            icon={<CheckCircle2 size={21} />}
          />

          <SummaryCard
            title="Absent"
            value={absentCount}
            icon={<XCircle size={21} />}
          />

          <SummaryCard
            title="Attendance Marked"
            value={markedCount}
            icon={<ClipboardCheck size={21} />}
          />
        </div>

        {/* SEARCH AND FILTER */}
        <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 md:flex-row">
          <div className="flex flex-1 items-center gap-3 rounded-xl border border-gray-200 px-4 py-3">
            <Search size={18} className="text-gray-400" />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search intern name or email..."
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#FF5F2E]"
          >
            <option value="All">All Interns</option>
            <option value="Present">Attended</option>
            <option value="Absent">Absent</option>
            <option value="Not Marked">Not Marked</option>
          </select>
        </div>

        {/* MESSAGE */}
        {message && (
          <div className="flex items-center gap-3 rounded-xl border border-orange-100 bg-orange-50 p-4 text-sm text-[#1B1934]">
            <AlertCircle size={19} className="shrink-0 text-[#FF5F2E]" />
            {message}
          </div>
        )}

        {/* INTERN LIST */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          <div className="flex items-center gap-3 border-b border-gray-100 p-5">
            <div className="rounded-xl bg-orange-50 p-3 text-[#FF5F2E]">
              <ClipboardCheck size={22} />
            </div>

            <div>
              <h2 className="font-bold text-[#1B1934]">Intern Evaluation</h2>

              <p className="mt-1 text-xs text-gray-500">
                Mark attendance and enter interview score.
              </p>
            </div>
          </div>

          {/* TABLE HEADER */}
          <div className="hidden grid-cols-[1.5fr_1fr_1fr_auto] gap-5 bg-[#FAF9FC] px-5 py-4 text-xs font-bold uppercase tracking-wide text-gray-500 lg:grid">
            <span>Intern Details</span>
            <span>Attendance</span>
            <span>Score / 10</span>
            <span>Action</span>
          </div>

          {/* INTERN ROWS */}
          <div className="divide-y divide-gray-100">
            {filteredInterns.map((intern) => {
              const record = getRecord(intern._id);

              return (
                <div
                  key={intern._id}
                  className="grid grid-cols-1 items-center gap-5 p-5 lg:grid-cols-[1.5fr_1fr_1fr_auto]"
                >
                  {/* INTERN DETAILS */}
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F0EEF7] text-[#1B1934]">
                      <UserRound size={20} />
                    </div>

                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-[#1B1934]">
                        {intern.fullName}
                      </h3>

                      <p className="truncate text-xs text-gray-500">
                        {intern.email}
                      </p>
                    </div>
                  </div>

                  {/* ATTENDANCE */}
                  <div>
                    <label className="mb-2 block text-xs font-semibold text-gray-500 lg:hidden">
                      Attendance
                    </label>

                    <select
                      value={record.attendance}
                      onChange={(event) =>
                        handleAttendanceChange(
                          intern._id,
                          event.target.value as Attendance,
                        )
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#FF5F2E]"
                    >
                      <option value="Not Marked">Not Marked</option>

                      <option value="Present">Present</option>

                      <option value="Absent">Absent</option>
                    </select>
                  </div>

                  {/* SCORE */}
                  <div>
                    <label className="mb-2 block text-xs font-semibold text-gray-500 lg:hidden">
                      Score / 10
                    </label>

                    <div className="relative">
                      <Star
                        size={17}
                        className="absolute left-3 top-3.5 text-[#FF5F2E]"
                      />

                      <input
                        type="number"
                        min="0"
                        max="10"
                        step="0.5"
                        disabled={record.attendance !== "Present"}
                        value={record.score ?? ""}
                        onChange={(event) =>
                          handleScoreChange(intern._id, event.target.value)
                        }
                        placeholder="0 - 10"
                        className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-[#FF5F2E] disabled:cursor-not-allowed disabled:bg-gray-100"
                      />
                    </div>
                  </div>

                  {/* SAVE */}
                  <button
                    type="button"
                    disabled={savingId === intern._id}
                    onClick={() => handleSave(intern._id)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-[#1B1934] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#302B55] disabled:opacity-60"
                  >
                    <Save size={16} />

                    {savingId === intern._id ? "Saving..." : "Save"}
                  </button>
                </div>
              );
            })}

            {filteredInterns.length === 0 && (
              <div className="p-12 text-center">
                <Users size={32} className="mx-auto text-gray-300" />

                <p className="mt-3 font-semibold text-[#1B1934]">
                  No interns found
                </p>

                <p className="mt-1 text-sm text-gray-500">
                  Try changing your search or filter.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: number;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{title}</p>

        <span className="rounded-xl bg-orange-50 p-2.5 text-[#FF5F2E]">
          {icon}
        </span>
      </div>

      <h2 className="mt-3 text-3xl font-bold text-[#1B1934]">{value}</h2>
    </div>
  );
}
