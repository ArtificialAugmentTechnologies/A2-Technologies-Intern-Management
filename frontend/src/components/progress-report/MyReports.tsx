import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { FileText } from "lucide-react";
import BASE_URL from "../constant";
import ReportOverlay from "./ReportOverlay";
import { formatDate, type ProgressReport } from "./reportTypes";

// The intern's own saved reports, read-only.
export default function MyReports() {
  const [reports, setReports] = useState<ProgressReport[] | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<ProgressReport | null>(null);

  useEffect(() => {
    let cancelled = false;

    axios
      .get(`${BASE_URL}/getMyProgressReports`, { withCredentials: true })
      .then((res) => {
        if (!cancelled) setReports(res.data.reports);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("MY REPORTS ERROR:", err);
        setError(
          err.response?.data?.message || "Unable to load your reports.",
        );
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const closeReport = useCallback(() => setSelected(null), []);

  if (error || !reports?.length) {
    return (
      <p className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500">
        {error || (reports ? "No progress report yet." : "Loading reports...")}
      </p>
    );
  }

  return (
    <div className="space-y-4 text-[#1B1934]">
      <h2 className="text-lg font-bold">My Progress Reports</h2>

      {reports.map((report) => (
        <button
          key={report.weekEnd}
          type="button"
          onClick={() => setSelected(report)}
          className="flex w-full items-center gap-4 rounded-2xl border border-[#C9C6D8] bg-white p-5 text-left transition hover:border-orange-300 hover:shadow-lg"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1B1934] text-white">
            <FileText size={21} />
          </span>
          <span className="flex-1">
            <span className="block font-bold">
              Week ending {formatDate(report.weekEnd)}
            </span>
            <span className="block text-sm text-[#5F5C72]">
              {report.scores.rating}
            </span>
          </span>
          <span className="text-2xl font-bold">
            {report.scores.overall}
            <span className="text-sm text-[#5F5C72]"> / 100</span>
          </span>
        </button>
      ))}

      {selected && <ReportOverlay report={selected} onClose={closeReport} />}
    </div>
  );
}
