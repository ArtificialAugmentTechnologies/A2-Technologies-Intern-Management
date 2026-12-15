import type { ReactNode } from "react";
import "@fontsource-variable/inter";
import "@fontsource-variable/bricolage-grotesque/opsz.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "./progressReport.css";
import {
  formatDate,
  type PortfolioDetails,
  type ProgressReport,
  type ReportProject,
  type WorkStatus,
} from "./reportTypes";

// The report sent to the college, as A4 pages of 794 x 1123 px.

const DEPARTMENT_NAMES: Record<string, string> = {
  CSE: "Computer Science and Engineering",
  IT: "Information Technology",
  ECE: "Electronics and Communication Engineering",
  EEE: "Electrical and Electronics Engineering",
  MECH: "Mechanical Engineering",
  "AI&DS": "Artificial Intelligence and Data Science",
};

// Degrees whose full name already contains the subject.
const DEGREE_NAMES: Record<string, string> = {
  MCA: "MCA – Master of Computer Applications",
  BCA: "BCA – Bachelor of Computer Applications",
};

const SIGNATURES = [
  ["Gokul Ramesh", "Global AI Mentor & Solutions Engineer"],
  ["Gowtham J", "Team Lead · Industry Expert Mentor"],
  ["Authorised Signatory", "For Artificial Augment Technologies"],
];

const STATUSES: WorkStatus[] = ["Completed", "In Progress", "Not Started"];
const STATUS_CLASS: Record<WorkStatus, string> = {
  Completed: "is-done",
  "In Progress": "is-active",
  "Not Started": "is-open",
};

const WEEKS_SHOWN = 8;
const ROUNDS_SHOWN = 4;

// Where content moves to an extra page, in px.
const PAGE_START = 129;
const PAGE_END = 1062;
const MODULES_WITH_INTERVIEWS = 17;
const MODULES_PER_PAGE = 28;

const percent = (part: number, total: number) =>
  total ? (part / total) * 100 : 0;

const countStatus = (items: { status: WorkStatus }[], status: WorkStatus) =>
  items.filter((item) => item.status === status).length;

const joinText = (parts: (string | false | null)[], separator: string) =>
  parts.filter(Boolean).join(separator);

// Rows a list of chips takes in one column (about 5.6 px per letter).
const countChipRows = (chips: string[]) => {
  let rows = 0;
  let used = Infinity;

  for (const chip of chips) {
    const size = chip.length * 5.6 + 28;
    if (used + size > 318) {
      rows += 1;
      used = 0;
    }
    used += size;
  }

  return rows;
};

const splitProjects = ({ details, projects }: ProgressReport) => {
  const rows = Math.max(
    2,
    countChipRows(details.techBefore),
    countChipRows(details.techAdded),
  );
  const pages: ReportProject[][] = [[]];
  let y = 356 + rows * 28.2;

  for (const project of projects) {
    const height = 57 + project.tasks.length * 26.1;
    if (y + height > PAGE_END && pages[pages.length - 1].length) {
      pages.push([]);
      y = PAGE_START;
    }
    pages[pages.length - 1].push(project);
    y += height + 9.5;
  }

  return pages;
};

const splitModules = (modules: ProgressReport["learning"]) => {
  const pages = [];
  let rest = modules;

  while (rest.length > MODULES_WITH_INTERVIEWS) {
    pages.push(rest.slice(0, MODULES_PER_PAGE));
    rest = rest.slice(MODULES_PER_PAGE);
  }

  return [...pages, rest];
};

const Logo = ({ dark = false }: { dark?: boolean }) => (
  <div className={`pr-logo ${dark ? "pr-logo-dark" : ""}`}>
    <svg viewBox="215 200 586 586" aria-hidden="true">
      <path
        d="M550 240H314Q240 240 240 314V686Q240 760 314 760H686Q760 760 760 686V470"
        fill="none"
        stroke="currentColor"
        strokeWidth="44"
      />
      <path
        d="M363 673 500 363 637 673M415 587H585"
        fill="none"
        stroke="currentColor"
        strokeWidth="55"
      />
      <path
        d="M661 388 717 252 773 388"
        fill="none"
        stroke="#ff5f2e"
        strokeWidth="37"
      />
      <path d="M723 475 760 419 798 475Z" fill="#ff5f2e" />
    </svg>
    <div>
      <p className="pr-logo-name">
        <b>A</b>
        <sup>2</sup> Technologies
      </p>
      <p className="pr-logo-tag">Artificial Augment</p>
    </div>
  </div>
);

const Page = ({
  title,
  report,
  number,
  total,
  children,
}: {
  title?: string; // the first page has its own header
  report: ProgressReport;
  number: number;
  total: number;
  children: ReactNode;
}) => (
  <section className="pr-page">
    {title && (
      <header className="pr-head">
        <Logo />
        <div>
          <p className="pr-eyebrow">{title}</p>
          <p className="pr-head-intern">
            {joinText([report.intern.name, report.intern.internId], " · ")}
          </p>
        </div>
      </header>
    )}
    {children}
    <footer className="pr-foot">
      <p>
        Artificial Augment Technologies · Koramangala 8th Block, Bengaluru
        560095 · Branch: Swarnapuri, Salem
        <br />
        admin@artificialaugmenttechnologies.com · +91 93443 52823 ·
        www.artificialaugmenttechnologies.com
      </p>
      <span>
        {String(number).padStart(2, "0")} / {String(total).padStart(2, "0")}
      </span>
    </footer>
  </section>
);

const Heading = ({
  number,
  title,
  text,
}: {
  number: string;
  title: string;
  text: string;
}) => (
  <div className="pr-heading">
    <span>{number}</span>
    <div>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  </div>
);

const StatusStrip = ({
  items,
  note,
}: {
  items: { status: WorkStatus }[];
  note: string;
}) => (
  <div className="pr-strip">
    {STATUSES.map((status) => (
      <p key={status} className={STATUS_CLASS[status]}>
        <b>{countStatus(items, status)}</b>{" "}
        {status[0] + status.slice(1).toLowerCase()}
      </p>
    ))}
    <span>{note}</span>
  </div>
);

const Pill = ({ status }: { status: WorkStatus }) => (
  <span className={`pr-pill ${STATUS_CLASS[status]}`}>{status}</span>
);

const Empty = ({ children }: { children: ReactNode }) => (
  <p className="pr-empty">{children}</p>
);

const Portfolio = ({
  title,
  details,
}: {
  title: string;
  details: PortfolioDetails;
}) => (
  <div className="pr-box pr-portfolio">
    <div className="pr-portfolio-title">
      <h4>{title}</h4>
      {details.status && (
        <span className="pr-pill is-done">{details.status}</span>
      )}
    </div>
    <p className="pr-link">{details.url || "—"}</p>
    {details.items.map((item, index) => (
      <p key={index} className="pr-portfolio-row">
        {item.label}
        <b>{item.value || "—"}</b>
      </p>
    ))}
  </div>
);

const Project = ({ project }: { project: ReportProject }) => (
  <div className="pr-project">
    <header>
      <div>
        <h4>{project.name}</h4>
        <p>{project.subtitle}</p>
      </div>
      <div className="pr-project-bar">
        {STATUSES.map((status) => (
          <i
            key={status}
            className={STATUS_CLASS[status]}
            style={{ flexGrow: countStatus(project.tasks, status) }}
          />
        ))}
      </div>
      <b>
        {countStatus(project.tasks, "Completed")}/{project.tasks.length}
      </b>
    </header>
    {project.tasks.map((task, index) => (
      <p key={index}>
        <span>{task.title}</span>
        <Pill status={task.status} />
      </p>
    ))}
  </div>
);

const ProgressReportDocument = ({ report }: { report: ProgressReport }) => {
  const {
    intern,
    attendance,
    projects,
    learning,
    interviews,
    details,
    scores,
    sprint,
  } = report;
  const { github } = details;

  const department = DEPARTMENT_NAMES[intern.department] ?? intern.department;
  const degree =
    DEGREE_NAMES[intern.degree] ??
    joinText(
      [intern.degree.replace(/^([BM]\.\w+)$/, "$1."), department],
      " – ",
    );
  const graduated = intern.year === "Graduated";
  const studyYear = graduated
    ? intern.graduationYear && `Batch of ${intern.graduationYear}`
    : intern.year;
  const initials = intern.name
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const tasks = projects.flatMap((project) => project.tasks);
  const learningScore =
    scores.areas.find((area) => area.name === "Learning plan")?.score ?? 0;

  const growth = scores.skillsBefore
    ? Math.round((scores.skillsNow / scores.skillsBefore - 1) * 100)
    : null;
  const gains = details.skills
    .map(({ name, before, now }) => ({
      name,
      gain: Math.round((now - before) * 10) / 10,
    }))
    .filter((skill) => skill.gain > 0)
    .sort((a, b) => b.gain - a.gain)
    .slice(0, 3);

  const firstRound = interviews[0];
  const latestRound = interviews[interviews.length - 1];

  const sprintDays = attendance.periods.find(
    (period) => period.sprint && period.sprint === sprint?.number,
  )?.total;
  // "7–19 Dec" or "21 Dec – 2 Jan"
  const sprintDates = (start: string, end: string) => {
    const [from, to] = [start, end].map((date) => formatDate(date).split(" "));
    return from[1] === to[1]
      ? `${from[0]}–${to[0]} ${to[1]}`
      : `${from[0]} ${from[1]} – ${to[0]} ${to[1]}`;
  };

  const projectPages = splitProjects(report);
  const modulePages = splitModules(learning);
  const total = 3 + projectPages.length + modulePages.length;

  const cards = [
    {
      value: attendance.total
        ? `${Math.round(percent(attendance.present, attendance.total))}%`
        : "—",
      label: "Attendance",
      note: `${attendance.present}/${attendance.total} working days`,
    },
    {
      value: details.skills.length
        ? `${scores.skillsBefore.toFixed(1)}→${scores.skillsNow.toFixed(1)}`
        : "—",
      label: "Skill index /10",
      note:
        growth === null
          ? "not assessed yet"
          : `${growth >= 0 ? "+" : ""}${growth}% growth`,
    },
    {
      value: `${countStatus(tasks, "Completed")}/${tasks.length}`,
      label: "Project tasks done",
      note: `${countStatus(tasks, "In Progress")} in progress`,
    },
    {
      value: `${countStatus(learning, "Completed")}/${learning.length}`,
      label: "Learning modules",
      note: `${learningScore}% plan covered`,
    },
    {
      value: latestRound ? String(latestRound.score) : "—",
      label: "Mock interview /100",
      note: !latestRound
        ? "not held yet"
        : interviews.length === 1
          ? "baseline round"
          : `${latestRound.score >= firstRound.score ? "up" : "down"} from ${firstRound.score}`,
    },
  ];

  return (
    <div className="pr-document">
      {/* SUMMARY */}
      <Page report={report} number={1} total={total}>
        <header className="pr-cover">
          <div className="pr-cover-top">
            <Logo dark />
            <p>
              Ref {report.reference}
              <br />
              {formatDate(report.reportDate, "long")}
            </p>
          </div>
          <p className="pr-eyebrow">
            Summary report for the Head of Department / Principal
          </p>
          <h1>Internship Progress Report</h1>
          <h2>{joinText([intern.name, intern.role], " · ")}</h2>
          <p className="pr-cover-period">
            Reporting period: {formatDate(intern.joined)} –{" "}
            {formatDate(report.periodEnd)}
          </p>

          <div className="pr-intern">
            <span className="pr-avatar">{initials}</span>
            <dl>
              {[
                ["Intern", intern.name],
                ["Intern ID", intern.internId],
                ["Role", intern.role],
                ["Program", details.program],
                ["Date of joining", formatDate(intern.joined)],
                ["Degree", degree],
                ["College", intern.college],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>
                    {value || "—"}
                    {label === "Degree" && studyYear && (
                      <small>{studyYear}</small>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </header>

        <div className="pr-body">
          <div className="pr-letter">
            <div>
              <p className="pr-to">To</p>
              The Head of the Department / The Principal
              <br />
              {joinText(
                [department && `Department of ${department}`, intern.college],
                ", ",
              )}
            </div>
            <p>
              Dear Sir / Madam, we are pleased to share the progress of your{" "}
              {graduated ? "alumnus" : "student"} <b>{intern.name}</b>, who is
              working with Artificial Augment Technologies (A² Technologies) as
              an <b>{intern.role || "Intern"}</b>. A² Technologies is an
              AI-based startup that builds AI solutions and process automation
              for businesses. Our interns work on real client projects under the
              guidance of industry mentors. This report summarises attendance,
              skill growth, project work, learning, interview readiness and
              portfolio.
            </p>
          </div>

          <div className="pr-cards">
            {cards.map((card) => (
              <div key={card.label}>
                <b>{card.value}</b>
                <p>{card.label}</p>
                <small>{card.note}</small>
              </div>
            ))}
          </div>

          <div className="pr-box pr-overall">
            <div className="pr-ring">
              <div>
                <svg viewBox="0 0 132 132" aria-hidden="true">
                  <circle cx="66" cy="66" r="60" className="pr-ring-track" />
                  <circle
                    cx="66"
                    cy="66"
                    r="60"
                    pathLength="100"
                    strokeDasharray={`${scores.overall} 100`}
                    className="pr-ring-value"
                  />
                </svg>
                <b>{scores.overall}</b>
                <span>Overall / 100</span>
              </div>
              <p>{scores.rating}</p>
            </div>

            <div className="pr-areas">
              <p className="pr-eyebrow">Overall progress · score / weight</p>
              {scores.areas.map((area) => (
                <div key={area.name}>
                  <span>{area.name}</span>
                  <i>
                    <i style={{ width: `${area.score ?? 0}%` }} />
                  </i>
                  <b>{area.score ?? "—"}</b>
                  <small>{area.weight}%</small>
                </div>
              ))}
              <p className="pr-note">
                Overall score is the weighted average of the six areas. Project
                delivery counts in-progress tasks at half value.
              </p>
            </div>
          </div>
        </div>
      </Page>

      {/* ATTENDANCE AND SKILLS */}
      <Page
        title="Attendance & skill growth"
        report={report}
        number={2}
        total={total}
      >
        <div className="pr-body">
          <Heading
            number="01"
            title="Attendance by week and sprint"
            text="Mon–Sat working days. Navy = weekly, orange = 12-day sprint."
          />
          <div className="pr-box pr-attendance">
            <div className="pr-chart">
              <span style={{ top: 18 }}>100%</span>
              <span style={{ top: 72.5 }}>50%</span>
              <div>
                {attendance.periods.slice(-WEEKS_SHOWN).map((period) => {
                  const value = percent(period.present, period.total);

                  return (
                    <div key={period.label}>
                      <b style={{ bottom: value * 1.09 + 4 }}>
                        {Math.round(value)}%
                      </b>
                      <i
                        className={period.sprint ? "is-sprint" : ""}
                        style={{ height: value * 1.09 }}
                      />
                      <p>
                        {period.label}
                        <small>
                          {period.present}/{period.total} days
                        </small>
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pr-totals">
              <p>
                <b>
                  {percent(attendance.present, attendance.total).toFixed(1)}%
                </b>
                overall attendance
              </p>
              <p>
                <b>
                  {attendance.present} / {attendance.total}
                </b>
                days present
              </p>
              <p>
                <b>{details.leaveDays}</b>
                approved leave days
              </p>
            </div>

            <p className="pr-note">
              {details.attendanceNote}
              {sprint &&
                sprintDays &&
                ` *Sprint ${sprint.number} runs ${sprintDates(sprint.start, sprint.end)} in 12-day Mon–Sat cycles${
                  sprintDays < 12
                    ? `; first ${sprintDays} ${sprintDays === 1 ? "day" : "days"} shown`
                    : ""
                }.`}
            </p>
          </div>

          <Heading
            number="02"
            title="Skills: before and after joining"
            text="Self-assessment at onboarding vs mentor assessment now, on a 0–10 scale."
          />
          <div className="pr-box pr-skills">
            <p className="pr-legend">
              <i /> Before internship <i className="is-now" /> Now
              <span>Gain</span>
            </p>
            {details.skills.map((skill, index) => {
              const gain = Math.round((skill.now - skill.before) * 10) / 10;

              return (
                <div key={index} className="pr-skill">
                  <span>{skill.name}</span>
                  <div>
                    <i>
                      <i style={{ width: `${skill.before * 10}%` }} />
                    </i>
                    <i className="is-now">
                      <i style={{ width: `${skill.now * 10}%` }} />
                    </i>
                  </div>
                  <small>
                    {skill.before}
                    <br />
                    {skill.now}
                  </small>
                  <b>{gain >= 0 ? `+${gain}` : gain}</b>
                </div>
              );
            })}
            {details.skills.length === 0 ? (
              <Empty>Skills have not been assessed yet.</Empty>
            ) : (
              <div className="pr-averages">
                <p>
                  <span>Before · avg</span>
                  <b>{scores.skillsBefore.toFixed(1)}</b>/10
                </p>
                <em>→</em>
                <p className="is-now">
                  <span>Now · avg</span>
                  <b>{scores.skillsNow.toFixed(1)}</b>/10
                </p>
                <div>
                  {gains.length > 0 && "Biggest gains: "}
                  {gains.map((skill, index) => (
                    <span key={skill.name}>
                      <b>{skill.name}</b> (+{skill.gain})
                      {index < gains.length - 1 ? ", " : "."}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </Page>

      {/* TECH STACK AND PROJECTS */}
      {projectPages.map((pageProjects, index) => (
        <Page
          key={`projects-${index}`}
          title="Tech stack & projects"
          report={report}
          number={3 + index}
          total={total}
        >
          <div className="pr-body">
            {index === 0 && (
              <>
                <Heading
                  number="03"
                  title="Tech stack: what was added"
                  text="Tools and technologies used hands-on in project work since joining."
                />
                <div className="pr-box pr-tech">
                  <div>
                    <p className="pr-eyebrow is-grey">Knew before joining</p>
                    {details.techBefore.map((tech) => (
                      <span key={tech}>{tech}</span>
                    ))}
                  </div>
                  <div className="is-added">
                    <p className="pr-eyebrow">
                      Added during internship · {details.techAdded.length} new
                    </p>
                    {details.techAdded.map((tech) => (
                      <span key={tech}>{tech}</span>
                    ))}
                  </div>
                </div>

                <Heading
                  number="04"
                  title="Projects and task status"
                  text="Real client and internal projects the intern is assigned to."
                />
                <StatusStrip
                  items={tasks}
                  note={`${tasks.length} tasks · ${projects.length} ${projects.length === 1 ? "project" : "projects"}`}
                />
                {projects.length === 0 && (
                  <Empty>No project has been assigned yet.</Empty>
                )}
              </>
            )}
            {pageProjects.map((project, projectIndex) => (
              <Project key={projectIndex} project={project} />
            ))}
          </div>
        </Page>
      ))}

      {/* LEARNING AND INTERVIEWS */}
      {modulePages.map((modules, index) => (
        <Page
          key={`learning-${index}`}
          title="Learning & interview readiness"
          report={report}
          number={3 + projectPages.length + index}
          total={total}
        >
          <div className="pr-body">
            {index === 0 && (
              <>
                <Heading
                  number="05"
                  title="Learning plan assigned by the Team Lead"
                  text={`${learning.length} modules · ${learningScore}% of the plan covered`}
                />
                <StatusStrip
                  items={learning}
                  note={`${learning.length} modules`}
                />
                {learning.length === 0 && (
                  <Empty>No learning plan has been assigned yet.</Empty>
                )}
              </>
            )}

            {modules.length > 0 && (
              <div className="pr-box pr-modules">
                {modules.map((module, moduleIndex) => (
                  <p key={moduleIndex} className={STATUS_CLASS[module.status]}>
                    <span>{module.title}</span>
                    <i>
                      <i style={{ width: `${module.progress}%` }} />
                    </i>
                    <small>{module.progress}%</small>
                    <Pill status={module.status} />
                  </p>
                ))}
              </div>
            )}

            {index === modulePages.length - 1 && (
              <>
                <Heading
                  number="06"
                  title="Mock interview scores"
                  text="Conducted by A² industry mentors working at MNCs; scored out of 100."
                />
                {latestRound ? (
                  <div className="pr-box pr-interviews">
                    <div className="pr-rounds">
                      {interviews.slice(-ROUNDS_SHOWN).map((round) => (
                        <div key={round.name}>
                          <b
                            className={round === latestRound ? "is-latest" : ""}
                            style={{ height: Math.max(32, round.score * 1.17) }}
                          >
                            {round.score}
                          </b>
                          <p>
                            {round.name}
                            <span>{round.period}</span>
                            <small>{round.focus}</small>
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="pr-breakdown">
                      <p className="pr-eyebrow is-grey">
                        Latest round · breakdown
                      </p>
                      {latestRound.breakdown.map(({ skill, score }) => (
                        <div key={skill}>
                          <span>{skill}</span>
                          {Array.from({ length: 10 }, (_, dot) => (
                            <i
                              key={dot}
                              className={dot < Math.round(score) ? "is-on" : ""}
                            />
                          ))}
                          <b>{score}/10</b>
                        </div>
                      ))}
                      {latestRound.breakdown.length === 0 && (
                        <Empty>No skill scores were given for this round.</Empty>
                      )}
                    </div>
                  </div>
                ) : (
                  <Empty>No mock interview has been held yet.</Empty>
                )}
              </>
            )}
          </div>
        </Page>
      ))}

      {/* PORTFOLIO AND REMARKS */}
      <Page
        title="Portfolio, code & remarks"
        report={report}
        number={total}
        total={total}
      >
        <div className="pr-body">
          <Heading
            number="07"
            title="Professional portfolio"
            text="Profiles built and reviewed with the mentor."
          />
          <div className="pr-portfolios">
            <Portfolio title="LinkedIn" details={details.linkedin} />
            <Portfolio title="Naukri" details={details.naukri} />
          </div>

          <Heading
            number="08"
            title="GitHub: code for review"
            text="The college can review the student's code and commit history here."
          />
          <div className="pr-box pr-github">
            <header>
              <div>
                <p className="pr-eyebrow is-grey">Profile</p>
                <h4>{github.url || "Not added yet"}</h4>
              </div>
              <p>
                <b>{github.contributions}</b>contributions
              </p>
              <p>
                <b>{github.commits}</b>commits
              </p>
              <p>
                <b>{github.pullRequests}</b>pull requests
              </p>
            </header>
            <table>
              <tbody>
                {github.repos.map((repo, index) => (
                  <tr key={index}>
                    <th>{repo.name}</th>
                    <td>{repo.stack}</td>
                    <td>{repo.access}</td>
                    <td>{repo.commits} commits</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pr-remarks">
            <div>
              <p className="pr-eyebrow">Mentor remarks</p>
              <p>{details.remarks || "—"}</p>
            </div>
            <div>
              <p className="pr-eyebrow">Next sprint focus</p>
              <ul>
                {details.nextFocus.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pr-signatures">
            {SIGNATURES.map(([name, role]) => (
              <p key={name}>
                <b>{name}</b>
                {role}
              </p>
            ))}
          </div>
        </div>
      </Page>
    </div>
  );
};

export default ProgressReportDocument;
