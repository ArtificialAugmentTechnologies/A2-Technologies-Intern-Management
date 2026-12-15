import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  RefreshCw,
  Save,
  Search,
} from "lucide-react";
import BASE_URL from "../constant";
import ReportForm, { fromDraft, toDraft } from "./ReportForm";
import ReportOverlay from "./ReportOverlay";
import { addDays, formatDate, type ProgressReport } from "./reportTypes";

interface ReportRow {
  _id: string;
  name: string;
  internId: string;
  category: string;
  domain: string;
  college: string;
  savedOn: string | null;
}

interface WeekReports {
  week: string; // Saturday, YYYY-MM-DD
  latestWeek: string;
  interns: ReportRow[];
}

interface LoadedReport {
  saved: boolean;
  copiedFrom: string | null;
  report: ProgressReport;
}

const TYPES: Record<string, string> = {
  fulltime: "Full Time",
  "45days": "45 Days",
  "15days": "15 Days",
  "4days": "4 Days",
};

const field =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#1B1934] outline-none focus:border-[#FF5F2E] focus:ring-2 focus:ring-[#FF5F2E]/10";

const getMessage = (error: unknown, fallback: string) =>
  (axios.isAxiosError(error) && error.response?.data?.message) || fallback;

export default function ProgressReports() {
  const [data, setData] = useState<WeekReports | null>(null);
  const [week, setWeek] = useState(""); // "" = the latest finished week
  const [error, setError] = useState("");
  const [type, setType] = useState("");
  const [search, setSearch] = useState("");
  const [opening, setOpening] = useState("");
  const [selected, setSelected] = useState<{
    internId: string;
    loaded: LoadedReport;
  } | null>(null);

  const load = useCallback(async () => {
    const res = await axios.get(`${BASE_URL}/getProgressReports`, {
      params: week ? { week } : undefined,
      withCredentials: true,
    });
    return res.data as WeekReports;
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
        console.error("PROGRESS REPORTS ERROR:", err);
        setError(getMessage(err, "Unable to load progress reports."));
      });

    return () => {
      cancelled = true;
    };
  }, [load]);

  const closeReport = useCallback(() => setSelected(null), []);

  if (error || !data) {
    return (
      <p className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500">
        {error || "Loading progress reports..."}
      </p>
    );
  }

  const openReport = async (internId: string) => {
    try {
      setOpening(internId);
      const res = await axios.get(`${BASE_URL}/getProgressReport/${internId}`, {
        params: { week: data.week },
        withCredentials: true,
      });
      setSelected({ internId, loaded: res.data });
    } catch (err) {
      toast.error(getMessage(err, "Unable to open the report."));
    } finally {
      setOpening("");
    }
  };

  const query = search.trim().toLowerCase();
  const interns = data.interns.filter(
    (intern) =>
      (!type || intern.category === type) &&
      [intern.name, intern.internId, intern.college].some((value) =>
        value.toLowerCase().includes(query),
      ),
  );
  const savedCount = data.interns.filter((intern) => intern.savedOn).length;

  return (
    <div className="space-y-6 text-[#1B1934]">
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="text-lg font-bold">Weekly Progress Reports</h2>
            <p className="text-sm text-[#5F5C72]">
              {savedCount} of {data.interns.length} reports saved for this week
            </p>
          </div>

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
              {formatDate(data.week)}
              <span className="block text-xs font-normal text-[#5F5C72]">
                Week ending Saturday
              </span>
            </p>
            <button
              type="button"
              aria-label="Next week"
              disabled={data.week === data.latestWeek}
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
              placeholder="Search name, ID or college..."
              aria-label="Search name, ID or college"
              className={`${field} pl-11`}
            />
          </div>
          <select
            aria-label="Internship type"
            value={type}
            onChange={(e) => setType(e.target.value)}
            className={`${field} md:w-48`}
          >
            <option value="">All Types</option>
            {Object.entries(TYPES).map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-y border-gray-200 bg-[#F6F3EC]">
                {["#", "Intern ID", "Name", "Type", "College", "Report", "Action"].map(
                  (heading) => (
                    <th key={heading} className="px-5 py-4 text-xs font-bold">
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {interns.map((intern, index) => (
                <tr key={intern._id} className="border-b border-gray-100">
                  <td className="px-5 py-4 text-gray-600">{index + 1}</td>
                  <td className="px-5 py-4 text-gray-600">
                    {intern.internId || "-"}
                  </td>
                  <td className="px-5 py-4 font-bold">{intern.name}</td>
                  <td className="whitespace-nowrap px-5 py-4">
                    {TYPES[intern.category]}
                  </td>
                  <td className="px-5 py-4 text-gray-600">
                    {intern.college || "-"}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${
                        intern.savedOn
                          ? "bg-green-100 text-green-700"
                          : "bg-[#FFF0E6] text-[#C2410C]"
                      }`}
                    >
                      {intern.savedOn
                        ? `Saved ${formatDate(intern.savedOn)}`
                        : "Not saved"}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      disabled={Boolean(opening)}
                      onClick={() => openReport(intern._id)}
                      className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#1B1934] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#FF5F2E] disabled:opacity-60"
                    >
                      <FileText size={15} />
                      {opening === intern._id ? "Opening..." : "Open Report"}
                    </button>
                  </td>
                </tr>
              ))}
              {interns.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-gray-500">
                    No interns found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selected && (
        <ReportEditor
          internId={selected.internId}
          initial={selected.loaded}
          onClose={closeReport}
          onSaved={() => {
            load()
              .then(setData)
              .catch(() =>
                toast.error("Saved, but the list could not be reloaded."),
              );
          }}
        />
      )}
    </div>
  );
}

// The open report with the admin's fields beside it.
function ReportEditor({
  internId,
  initial,
  onClose,
  onSaved,
}: {
  internId: string;
  initial: LoadedReport;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [current, setCurrent] = useState(initial);
  const [draft, setDraft] = useState(() => toDraft(initial.report.details));
  const [changed, setChanged] = useState(false);
  const [saving, setSaving] = useState(false);
  const { report, saved, copiedFrom } = current;

  const handleClose = useCallback(() => {
    if (changed && !window.confirm("Close without saving your changes?")) return;
    onClose();
  }, [changed, onClose]);

  const save = async (refresh: boolean) => {
    try {
      setSaving(true);
      const res = await axios.post(
        `${BASE_URL}/saveProgressReport/${internId}`,
        { week: report.weekEnd, details: fromDraft(draft), refresh },
        { withCredentials: true },
      );
      setCurrent(res.data);
      setDraft(toDraft(res.data.report.details));
      setChanged(false);
      toast.success(res.data.message);
      onSaved();
    } catch (err) {
      toast.error(getMessage(err, "Unable to save the report."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ReportOverlay
      report={report}
      printBlocked={!saved || changed ? "Save the report first" : ""}
      onClose={handleClose}
      actions={
        <>
          {saved && (
            <button
              type="button"
              disabled={saving}
              onClick={() => save(true)}
              title="Load the newest attendance, learning, projects and interviews of this week, and save"
              className="flex items-center gap-2 rounded-xl border border-white/30 px-4 py-2.5 text-sm font-bold transition hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw size={16} />
              Update from Portal
            </button>
          )}
          <button
            type="button"
            disabled={saving || (saved && !changed)}
            onClick={() => save(false)}
            className="flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Save size={16} />
            {saving ? "Saving..." : "Save"}
          </button>
        </>
      }
      side={
        // The fields are locked while saving, so nothing typed gets lost.
        <fieldset disabled={saving}>
          <div className="space-y-2 p-5">
            <h2 className="text-lg font-bold">Edit report</h2>
            <p className="text-sm text-[#5F5C72]">
              Attendance, learning, projects and mock interviews come from the
              portal. Fill in the rest here, then save to see it in the report.
            </p>
            {!saved && (
              <p className="rounded-xl bg-[#FFF0E6] px-4 py-3 text-sm">
                {copiedFrom
                  ? `Not saved yet. The fields below are copied from the report of ${formatDate(copiedFrom)}. Please update them for this week.`
                  : "Not saved yet. Please fill in the fields below."}
              </p>
            )}
          </div>
          <ReportForm
            draft={draft}
            onChange={(next) => {
              setDraft(next);
              setChanged(true);
            }}
          />
        </fieldset>
      }
    />
  );
}
