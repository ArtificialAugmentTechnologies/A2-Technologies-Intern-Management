import { useId, type ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { PortfolioDetails, ReportDetails } from "./reportTypes";

// The admin's part of a report while it is being edited. Numbers are kept as
// typed and lists as text; the server checks and cleans everything.
type TextLists = "techBefore" | "techAdded" | "nextFocus";
export type ReportDraft = Omit<ReportDetails<number | string>, TextLists> &
  Record<TextLists, string>;

export const toDraft = (details: ReportDetails): ReportDraft => ({
  ...details,
  techBefore: details.techBefore.join(", "),
  techAdded: details.techAdded.join(", "),
  nextFocus: details.nextFocus.join("\n"),
});

export const fromDraft = (draft: ReportDraft) => ({
  ...draft,
  techBefore: draft.techBefore.split(","),
  techAdded: draft.techAdded.split(","),
  nextFocus: draft.nextFocus.split("\n"),
});

const box =
  "w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-normal text-[#1B1934] outline-none focus:border-[#FF5F2E] focus:ring-2 focus:ring-[#FF5F2E]/10";

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-3 border-t border-gray-200 p-5">
    <h3 className="font-bold">{title}</h3>
    {children}
  </section>
);

const Field = ({
  label,
  value,
  onChange,
  max,
  rows,
  numeric = false,
}: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  max?: number; // longest text, or highest number
  rows?: number;
  numeric?: boolean;
}) => {
  const id = useId();

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold">
        {label}
      </label>
      {rows ? (
        <textarea
          id={id}
          rows={rows}
          maxLength={max}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={box}
        />
      ) : (
        <input
          id={id}
          type={numeric ? "number" : "text"}
          min={numeric ? 0 : undefined}
          max={numeric ? max : undefined}
          maxLength={numeric ? undefined : max}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={box}
        />
      )}
    </div>
  );
};

interface Column {
  key: string;
  label: string;
  width: string;
  max: number;
  numeric?: boolean;
}

// A small table of editable rows.
const Rows = <T extends object>({
  columns,
  rows,
  limit,
  empty,
  addLabel,
  onChange,
}: {
  columns: (Column & { key: keyof T & string })[];
  rows: T[];
  limit: number;
  empty: T;
  addLabel: string;
  onChange: (rows: T[]) => void;
}) => {
  const grid = {
    gridTemplateColumns: `${columns.map((column) => column.width).join(" ")} 28px`,
  };

  return (
    <div className="space-y-2">
      {rows.length > 0 && (
        <div className="grid gap-2 text-xs font-semibold" style={grid}>
          {columns.map((column) => (
            <span key={column.key}>{column.label}</span>
          ))}
        </div>
      )}
      {rows.map((row, index) => (
        <div key={index} className="grid items-center gap-2" style={grid}>
          {columns.map(({ key, label, max, numeric }) => (
            <input
              key={key}
              aria-label={`${label}, row ${index + 1}`}
              type={numeric ? "number" : "text"}
              min={numeric ? 0 : undefined}
              max={numeric ? max : undefined}
              step={numeric ? "any" : undefined}
              maxLength={numeric ? undefined : max}
              value={String(row[key])}
              onChange={(e) =>
                onChange(
                  rows.map((item, position) =>
                    position === index
                      ? { ...item, [key]: e.target.value }
                      : item,
                  ),
                )
              }
              className={`${box} px-2`}
            />
          ))}
          <button
            type="button"
            aria-label={`Remove row ${index + 1}`}
            onClick={() =>
              onChange(rows.filter((_, position) => position !== index))
            }
            className="flex h-8 items-center justify-center rounded-lg text-red-500 hover:bg-red-50"
          >
            <Trash2 size={15} />
          </button>
        </div>
      ))}
      {rows.length < limit && (
        <button
          type="button"
          onClick={() => onChange([...rows, { ...empty }])}
          className="flex items-center gap-1 text-sm font-bold text-[#C2410C]"
        >
          <Plus size={15} />
          {addLabel}
        </button>
      )}
    </div>
  );
};

const PortfolioFields = ({
  value,
  onChange,
}: {
  value: PortfolioDetails;
  onChange: (value: PortfolioDetails) => void;
}) => (
  <>
    <div className="grid grid-cols-[1fr_130px] gap-2">
      <Field
        label="Profile link"
        value={value.url}
        max={120}
        onChange={(url) => onChange({ ...value, url })}
      />
      <Field
        label="Status"
        value={value.status}
        max={30}
        onChange={(status) => onChange({ ...value, status })}
      />
    </div>
    <Rows
      columns={[
        { key: "label", label: "Item", width: "1fr", max: 60 },
        { key: "value", label: "Result", width: "90px", max: 30 },
      ]}
      rows={value.items}
      limit={7}
      empty={{ label: "", value: "" }}
      addLabel="Add item"
      onChange={(items) => onChange({ ...value, items })}
    />
  </>
);

const ReportForm = ({
  draft,
  onChange,
}: {
  draft: ReportDraft;
  onChange: (draft: ReportDraft) => void;
}) => {
  const set = (change: Partial<ReportDraft>) =>
    onChange({ ...draft, ...change });
  const setGithub = (change: Partial<ReportDraft["github"]>) =>
    set({ github: { ...draft.github, ...change } });

  return (
    <>
      <Section title="Program and attendance">
        <Field
          label="Program"
          value={draft.program}
          max={80}
          onChange={(program) => set({ program })}
        />
        <Field
          label="Approved leave days"
          numeric
          value={draft.leaveDays}
          onChange={(leaveDays) => set({ leaveDays })}
        />
        <Field
          label="Attendance note"
          rows={3}
          max={220}
          value={draft.attendanceNote}
          onChange={(attendanceNote) => set({ attendanceNote })}
        />
      </Section>

      <Section title="Skills (0 - 10)">
        <Rows
          columns={[
            { key: "name", label: "Skill", width: "1fr", max: 40 },
            { key: "before", label: "Before", width: "66px", max: 10, numeric: true },
            { key: "now", label: "Now", width: "66px", max: 10, numeric: true },
          ]}
          rows={draft.skills}
          limit={10}
          empty={{ name: "", before: 0, now: 0 } as ReportDraft["skills"][number]}
          addLabel="Add skill"
          onChange={(skills) => set({ skills })}
        />
      </Section>

      <Section title="Tech stack (separate with commas)">
        <Field
          label="Knew before joining"
          rows={2}
          value={draft.techBefore}
          onChange={(techBefore) => set({ techBefore })}
        />
        <Field
          label="Added during internship"
          rows={3}
          value={draft.techAdded}
          onChange={(techAdded) => set({ techAdded })}
        />
      </Section>

      <Section title="LinkedIn">
        <PortfolioFields
          value={draft.linkedin}
          onChange={(linkedin) => set({ linkedin })}
        />
      </Section>
      <Section title="Naukri">
        <PortfolioFields
          value={draft.naukri}
          onChange={(naukri) => set({ naukri })}
        />
        <Field
          label="Portfolio score / 100 (empty = not scored)"
          numeric
          max={100}
          value={draft.portfolioScore ?? ""}
          onChange={(portfolioScore) => set({ portfolioScore })}
        />
      </Section>

      <Section title="GitHub">
        <Field
          label="Profile link"
          value={draft.github.url}
          max={120}
          onChange={(url) => setGithub({ url })}
        />
        <div className="grid grid-cols-3 gap-2">
          <Field
            label="Contributions"
            numeric
            value={draft.github.contributions}
            onChange={(contributions) => setGithub({ contributions })}
          />
          <Field
            label="Commits"
            numeric
            value={draft.github.commits}
            onChange={(commits) => setGithub({ commits })}
          />
          <Field
            label="Pull requests"
            numeric
            value={draft.github.pullRequests}
            onChange={(pullRequests) => setGithub({ pullRequests })}
          />
        </div>
        <Rows
          columns={[
            { key: "name", label: "Repository", width: "1fr", max: 40 },
            { key: "stack", label: "Stack", width: "1fr", max: 40 },
            { key: "access", label: "Access", width: "70px", max: 40 },
            { key: "commits", label: "Commits", width: "60px", max: 1000000, numeric: true },
          ]}
          rows={draft.github.repos}
          limit={6}
          empty={
            { name: "", stack: "", access: "", commits: 0 } as ReportDraft["github"]["repos"][number]
          }
          addLabel="Add repository"
          onChange={(repos) => setGithub({ repos })}
        />
      </Section>

      <Section title="Remarks">
        <Field
          label="Mentor remarks"
          rows={7}
          max={900}
          value={draft.remarks}
          onChange={(remarks) => set({ remarks })}
        />
        <Field
          label="Next sprint focus (one per line, up to 6)"
          rows={5}
          value={draft.nextFocus}
          onChange={(nextFocus) => set({ nextFocus })}
        />
      </Section>
    </>
  );
};

export default ReportForm;
