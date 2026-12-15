// Company domains, with the one internship role that belongs to each.
// Only the code is stored and shown in tables.
export const DOMAINS = [
  { code: "DA", name: "Data Analytics", role: "Data Analyst Intern" },
  { code: "DE", name: "Data Engineering", role: "Data Engineer Intern" },
  {
    code: "PP",
    name: "Power Platform",
    role: "Power Platform Developer Intern",
  },
  {
    code: "FDE",
    name: "AI Full Stack Engineering",
    role: "AI Full Stack Engineer Intern",
  },
];

export const getDomainName = (code?: string) =>
  DOMAINS.find((domain) => domain.code === code)?.name ?? "";

// The only four internship types. `value` is what the database stores.
export const DURATIONS = [
  { value: "full-time intern", label: "Full Time Intern" },
  { value: "45 Days Internship", label: "45 Days Internship" },
  { value: "15 Days Internship", label: "15 Days Internship" },
  { value: "4 Days Internship", label: "4 Days Internship" },
];

// "15 Days" and "15 Days Internship" are the same type; anything that is not
// one of the four types (e.g. "6 Months") returns "".
export const normalizeDuration = (stored?: string) => {
  const value = (stored ?? "").trim().toLowerCase().replace(/[-_]/g, " ");

  if (/^full ?time/.test(value)) return "full-time intern";

  const days = value.match(/^(45|15|4)(\s*days?|$)/);
  return days ? `${days[1]} Days Internship` : "";
};
