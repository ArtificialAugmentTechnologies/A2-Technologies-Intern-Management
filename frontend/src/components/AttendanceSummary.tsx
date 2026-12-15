import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";
import { getDomainName } from "./internOptions";
import { formatDay, sumAttendance, type ReportIntern } from "./attendanceReport";

const cell = "border border-[#C9C6D8] px-3 py-2";

// The document sent to a college: one intern with the day-by-day record, or
// all interns of one college. Printing hides the rest of the page (index.css).
const AttendanceSummary = ({
  interns,
  typeLabel,
  onClose,
}: {
  interns: ReportIntern[];
  typeLabel: string;
  onClose: () => void;
}) => {
  const single = interns.length === 1 ? interns[0] : null;
  const total = sumAttendance(interns);
  const college = interns[0].college || "Not provided";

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
    document.title = `Attendance Summary - ${single ? `${single.name} ${single.internId}` : college}`;
    window.addEventListener("afterprint", () => (document.title = pageTitle), {
      once: true,
    });
    window.print();
  };

  const details: [string, string][] = single
    ? [
        ["Intern Name", single.name],
        ["Intern ID", single.internId || "-"],
        ["College", college],
        [
          "Degree / Department",
          [single.degree, single.department].filter(Boolean).join(" - ") || "-",
        ],
        ["Domain", getDomainName(single.domain) || "-"],
        ["Internship", typeLabel],
        ["Joining Date", single.joiningDate ? formatDay(single.joiningDate) : "-"],
      ]
    : [
        ["College", college],
        ["Internship", typeLabel],
      ];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Attendance summary"
      className="attendance-summary fixed inset-0 z-[60] overflow-y-auto bg-[#1B1934]/60 p-4 print:static print:overflow-visible print:bg-white print:p-0"
    >
      <div className="mx-auto max-w-3xl">
        <div className="mb-3 flex justify-end gap-3 print:hidden">
          <button
            type="button"
            autoFocus
            onClick={handlePrint}
            className="flex items-center gap-2 rounded-xl bg-[#FF5F2E] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#E94F22]"
          >
            <Printer size={17} />
            Print / Save as PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#1B1934]"
          >
            <X size={17} />
            Close
          </button>
        </div>

        <article className="rounded-2xl bg-white p-8 text-sm text-[#1B1934] print:rounded-none print:p-0">
          <header className="flex items-end justify-between gap-4 border-b-4 border-[#FF5F2E] pb-4">
            <div>
              <p className="text-2xl font-bold">
                A<sup className="text-[#FF5F2E]">2</sup> Technologies
              </p>
              <h2 className="mt-1 text-base font-semibold">
                Internship Attendance Summary
              </h2>
            </div>
            <p>As of {formatDay(new Date().toISOString())}</p>
          </header>

          <dl className="mt-5 grid grid-cols-[170px_1fr] gap-y-2">
            {details.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-[#5F5C72]">{label}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 grid grid-cols-4 gap-3 text-center">
            {[
              single
                ? ["Attendance Days", total.total, ""]
                : ["Interns", interns.length, ""],
              ["Present", total.present, "text-green-700"],
              ["Absent", total.absent, "text-red-600"],
              [
                single ? "Attendance" : "Overall Attendance",
                `${total.percentage}%`,
                "text-blue-700",
              ],
            ].map(([label, value, color]) => (
              <div key={label} className="rounded-lg border border-[#C9C6D8] p-3">
                <p className="text-xs text-[#5F5C72]">{label}</p>
                <p className={`mt-1 text-xl font-bold ${color}`}>{value}</p>
              </div>
            ))}
          </div>

          <table className="mt-6 w-full border-collapse text-left">
            <thead>
              <tr>
                {(single
                  ? ["#", "Date", "Status"]
                  : ["#", "Intern ID", "Name", "Present", "Absent", "Attendance"]
                ).map((heading) => (
                  <th key={heading} className={cell}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {single
                ? single.records.map((record, index) => (
                    <tr key={record.date} className="break-inside-avoid">
                      <td className={cell}>{index + 1}</td>
                      <td className={cell}>{formatDay(record.date)}</td>
                      <td
                        className={`${cell} font-semibold ${record.status === "Present" ? "text-green-700" : "text-red-600"}`}
                      >
                        {record.status}
                      </td>
                    </tr>
                  ))
                : interns.map((intern, index) => (
                    <tr key={intern._id} className="break-inside-avoid">
                      <td className={cell}>{index + 1}</td>
                      <td className={cell}>{intern.internId || "-"}</td>
                      <td className={`${cell} font-semibold`}>{intern.name}</td>
                      <td className={cell}>{intern.present}</td>
                      <td className={cell}>{intern.absent}</td>
                      <td className={`${cell} font-bold text-blue-700`}>
                        {intern.percentage}%
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </article>
      </div>
    </div>,
    document.body,
  );
};

export default AttendanceSummary;
