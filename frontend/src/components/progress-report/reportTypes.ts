// The progress report as the server sends it (backend/src/utils/progressReport.js).

export interface PortfolioDetails {
  status: string;
  url: string;
  items: { label: string; value: string }[];
}

// N is number, or also string while the admin is typing.
export interface ReportDetails<N = number> {
  program: string;
  leaveDays: N;
  attendanceNote: string;
  skills: { name: string; before: N; now: N }[];
  techBefore: string[];
  techAdded: string[];
  linkedin: PortfolioDetails;
  naukri: PortfolioDetails;
  portfolioScore: N | null;
  github: {
    url: string;
    contributions: N;
    commits: N;
    pullRequests: N;
    repos: { name: string; stack: string; access: string; commits: N }[];
  };
  remarks: string;
  nextFocus: string[];
}

export type WorkStatus = "Completed" | "In Progress" | "Not Started";

export interface ReportProject {
  name: string;
  subtitle: string;
  tasks: { title: string; status: WorkStatus }[];
}

export interface ProgressReport {
  weekEnd: string;
  reportDate: string;
  reference: string;
  sprint: { number: number; start: string; end: string } | null;
  intern: {
    name: string;
    internId: string;
    role: string;
    joined: string;
    college: string;
    degree: string;
    department: string;
    year: string;
    graduationYear: number | null;
  };
  periodEnd: string;
  attendance: {
    present: number;
    total: number;
    periods: {
      label: string;
      sprint: number | null;
      present: number;
      total: number;
    }[];
  };
  projects: ReportProject[];
  learning: { title: string; progress: number; status: WorkStatus }[];
  interviews: {
    name: string;
    period: string;
    focus: string;
    score: number;
    breakdown: { skill: string; score: number }[];
  }[];
  details: ReportDetails;
  scores: {
    areas: { name: string; weight: number; score: number | null }[];
    overall: number;
    rating: string;
    skillsBefore: number;
    skillsNow: number;
  };
}

// "12 Dec 2026"
export const formatDate = (date: string, month: "short" | "long" = "short") =>
  new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month,
    year: "numeric",
    timeZone: "UTC",
  });

export const addDays = (date: string, days: number) => {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
};
