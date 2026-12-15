import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";
import ProgressReportDocument from "./ProgressReportDocument";
import { formatDate, type ProgressReport } from "./reportTypes";

// Shows one report full screen. Printing hides everything else (index.css).
const ReportOverlay = ({
  report,
  printBlocked = "",
  actions,
  side,
  onClose,
}: {
  report: ProgressReport;
  printBlocked?: string; // why the report cannot be printed yet
  actions?: ReactNode;
  side?: ReactNode;
  onClose: () => void;
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  // The browser uses the page title as the PDF file name.
  const handlePrint = () => {
    const pageTitle = document.title;
    document.title = `A2T Intern Progress Report - ${report.intern.name} - ${formatDate(report.weekEnd)}`;
    window.addEventListener("afterprint", () => (document.title = pageTitle), {
      once: true,
    });
    window.print();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Progress report of ${report.intern.name}`}
      className="report-overlay fixed inset-0 z-[60] flex flex-col bg-[#C9C6D8] print:static print:block print:bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#1B1934] px-5 py-3 text-white print:hidden">
        <div>
          <p className="font-bold">{report.intern.name}</p>
          <p className="text-xs text-[#C9C6D8]">
            Week ending {formatDate(report.weekEnd)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {actions}
          <button
            type="button"
            onClick={handlePrint}
            disabled={Boolean(printBlocked)}
            title={printBlocked}
            className="flex items-center gap-2 rounded-xl bg-[#FF5F2E] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#E94F22] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Printer size={17} />
            Print / Save as PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#1B1934]"
          >
            <X size={17} />
            Close
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row print:block">
        <div className="min-h-0 min-w-0 flex-1 overflow-auto p-5 print:overflow-visible print:p-0">
          <div className="mx-auto w-[794px] print:mx-0">
            <ProgressReportDocument report={report} />
          </div>
        </div>
        {side && (
          <aside className="min-h-0 flex-1 overflow-y-auto border-l border-[#C9C6D8] bg-white text-[#1B1934] lg:max-w-[430px] print:hidden">
            {side}
          </aside>
        )}
      </div>
    </div>,
    document.body,
  );
};

export default ReportOverlay;
