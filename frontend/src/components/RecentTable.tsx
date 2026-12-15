import { useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const PAGE_SIZE = 10;
const PAGES_AROUND = 2; // page numbers shown on each side of the current page

const pageButton =
  "flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-sm font-bold transition";

// A table with 10 rows per page and page numbers. `rows` come sorted, newest
// first, so the first page has the latest work.
const RecentTable = <T,>({
  name,
  headings,
  rows,
  onRowClick,
  renderCells,
}: {
  name: string;
  headings: string[];
  rows: T[];
  onRowClick: (row: T) => void;
  renderCells: (row: T) => ReactNode;
}) => {
  const [selectedPage, setSelectedPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  // The list can get shorter after a refresh.
  const page = Math.min(selectedPage, totalPages);
  const start = (page - 1) * PAGE_SIZE;

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (number) => Math.abs(number - page) <= PAGES_AROUND,
  );

  return (
    <div>
      <div className="overflow-x-auto rounded-xl border border-gray-200">
        <table className="data-table w-full min-w-[900px] text-left">
          <thead>
            <tr>
              {["#", ...headings].map((heading) => (
                <th
                  key={heading}
                  className="px-5 py-3.5"
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(start, start + PAGE_SIZE).map((row, index) => (
              <tr
                key={start + index}
                onClick={() => onRowClick(row)}
                className="group cursor-pointer border-t border-gray-200 hover:bg-card"
              >
                <td className="px-5 py-3.5">
                  {start + index + 1}
                </td>
                {renderCells(row)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <nav
          aria-label={`${name} pages`}
          className="mt-4 flex items-center justify-end gap-2"
        >
          {page > 1 && (
            <button
              type="button"
              aria-label="Previous page"
              onClick={() => setSelectedPage(page - 1)}
              className={`${pageButton} border border-line bg-surface text-ink`}
            >
              <ChevronLeft size={18} />
            </button>
          )}
          {pages.map((number) => (
            <button
              key={number}
              type="button"
              aria-current={number === page ? "page" : undefined}
              onClick={() => setSelectedPage(number)}
              className={`${pageButton} ${
                number === page
                  ? "bg-navy text-white"
                  : "bg-surface text-ink"
              }`}
            >
              {number}
            </button>
          ))}
          {page < totalPages && (
            <button
              type="button"
              aria-label="Next page"
              onClick={() => setSelectedPage(page + 1)}
              className={`${pageButton} border border-line bg-surface text-ink`}
            >
              <ChevronRight size={18} />
            </button>
          )}
        </nav>
      )}
    </div>
  );
};

export default RecentTable;
