// Types and grouping for the admin attendance report (GET /getAttendanceReport).
// Which days count is decided in backend/src/utils/attendanceStats.js.

export interface AttendanceRecord {
  date: string; // YYYY-MM-DD
  status: "Present" | "Absent";
  markedAt: string | null;
}

export interface ReportIntern {
  _id: string;
  name: string;
  internId: string;
  category: string;
  domain: string;
  college: string;
  degree: string;
  department: string;
  joiningDate: string | null;
  present: number;
  absent: number;
  total: number;
  percentage: number;
  records: AttendanceRecord[]; // oldest first
}

export type View = "day" | "week" | "month";

export const formatDay = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

const percent = (part: number, total: number) =>
  total ? Math.round((part / total) * 100) : 0;

export const sumAttendance = (interns: ReportIntern[]) => {
  const present = interns.reduce((sum, intern) => sum + intern.present, 0);
  const total = interns.reduce((sum, intern) => sum + intern.total, 0);

  return {
    present,
    absent: total - present,
    total,
    percentage: percent(present, total),
  };
};

const shortDate = (date: Date, withYear = false) =>
  date.toLocaleDateString("en-IN", {
    day: withYear ? undefined : "2-digit",
    month: "short",
    year: withYear ? "numeric" : undefined,
    timeZone: "UTC",
  });

// The period a date belongs to: the day, its Monday-Sunday week, or its month.
const getPeriod = (day: string, view: View) => {
  const date = new Date(`${day}T00:00:00Z`);

  if (view === "day") return { key: day, label: shortDate(date) };
  if (view === "month") {
    return { key: day.slice(0, 7), label: shortDate(date, true) };
  }

  const monday = new Date(date);
  monday.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);

  return {
    key: monday.toISOString().slice(0, 10),
    label: `${shortDate(monday)} - ${shortDate(sunday)}`,
  };
};

// How many of the latest periods fit the chart.
const MAX_PERIODS: Record<View, number> = { day: 15, week: 6, month: 12 };

export const groupAttendance = (interns: ReportIntern[], view: View) => {
  const periods = new Map<
    string,
    { label: string; present: number; absent: number }
  >();

  for (const record of interns.flatMap((intern) => intern.records)) {
    const { key, label } = getPeriod(record.date, view);
    const period = periods.get(key) ?? { label, present: 0, absent: 0 };

    if (record.status === "Present") period.present += 1;
    else period.absent += 1;

    periods.set(key, period);
  }

  return [...periods.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-MAX_PERIODS[view])
    .map(([key, period]) => ({
      key,
      ...period,
      percentage: percent(period.present, period.present + period.absent),
    }));
};
