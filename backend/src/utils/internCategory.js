// The four intern categories come from the "Duration" options of the
// Add Intern form (frontend/src/components/AddIntern.tsx), stored in
// users.internshipDuration.
const INTERN_CATEGORIES = [
  { id: "fulltime", title: "Full Time Interns", duration: "full-time intern" },
  { id: "45days", title: "45 Days Internship", duration: "45 Days Internship" },
  { id: "15days", title: "15 Days Internship", duration: "15 Days Internship" },
  { id: "4days", title: "4 Days Internship", duration: "4 Days Internship" },
];

const CATEGORY_IDS = INTERN_CATEGORIES.map((category) => category.id);

// Maps a stored duration to a category id, or null when it matches none of
// the four categories (e.g. older free-text values like "6 Months").
// "15 Days" / "15 days internship" are treated as the 15 Days category.
const getInternCategory = (duration) => {
  const value = String(duration || "").trim().toLowerCase();
  if (!value) return null;
  if (value === "full-time intern" || value === "full time intern" || value === "fulltime intern") {
    return "fulltime";
  }
  const match = value.match(/^(45|15|4)\s*days?(\s+internship)?$/);
  if (match) return `${match[1]}days`;
  return null;
};

module.exports = { INTERN_CATEGORIES, CATEGORY_IDS, getInternCategory };
