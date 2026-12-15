import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import axios from "axios";

import type { RootState } from "../store/store";
import BASE_URL from "../constant";

import {
  CheckCircle2,
  ClipboardCheck,
  MessageSquare,
  Activity,
  UserRound,
  Mail,
  Phone,
  CalendarDays,
  MapPin,
  BriefcaseBusiness,
  Clock3,
  Target,
  Code2,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";

interface AttendanceData {
  presentDays: number;
  absentDays: number;
  totalWorkingDays: number;
  percentage: number;
}

// INFORMATION ITEM

const InfoItem = ({
  label,
  value,
  icon: Icon,
  variant = "orange",
}: {
  label: string;
  value?: string;
  icon?: React.ElementType;
  variant?: "navy" | "orange";
}) => {
  const isNavy = variant === "navy";

  return (
    <div
      className={`group flex min-w-0 items-start gap-3 rounded-xl p-2.5 transition-all duration-300 ${
        isNavy ? "hover:bg-[#F6F3EC]" : "hover:bg-[#FFF8F4]"
      }`}
    >
      {Icon && (
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl
  border border-[#1B1934]/20
  bg-[#1B1934]
  text-white
  shadow-sm
  transition-all duration-300
  group-hover:bg-[#2E2B4A]"
        >
          <Icon size={16} />
        </div>
      )}

      <div className="min-w-0 flex-1 pt-0.5">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#5F5C72]">
          {label}
        </p>

        <p className="break-words text-xs font-semibold text-[#1B1934]">
          {value || "Not provided"}
        </p>
      </div>
    </div>
  );
};

// REUSABLE CARD

const Card = ({
  title,
  subtitle,
  icon: Icon,
  children,
  action,
}: {
  title: string;
  subtitle?: string;
  icon: React.ElementType;
  children: React.ReactNode;
  action?: React.ReactNode;
}) => (
  <div className="group relative overflow-hidden rounded-2xl border border-[#1B1934]/[0.08] bg-white p-5 shadow-[0_5px_25px_rgba(27,25,52,0.035)] transition-all duration-300 hover:-translate-y-1 hover:border-[#FF5F2E]/20 hover:shadow-[0_12px_30px_rgba(27,25,52,0.07)] sm:p-6">
    <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#FF5F2E]/[0.035] blur-3xl transition-all group-hover:bg-[#FF5F2E]/[0.07]" />

    <div className="relative flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {/* ALL CARD HEADING ICONS - ORANGE */}

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#FF5F2E]/15 bg-[#FF5F2E]/[0.07] text-[#FF5F2E]">
          <Icon size={20} />
        </div>

        <div className="min-w-0">
          <h2 className="text-sm font-extrabold text-[#1B1934]">{title}</h2>

          {subtitle && (
            <p className="mt-1 text-[11px] text-[#5F5C72]">{subtitle}</p>
          )}
        </div>
      </div>

      {action}
    </div>

    <div className="relative mt-5 border-t border-[#1B1934]/[0.07] pt-5">
      {children}
    </div>
  </div>
);

const Overview = () => {
  const user = useSelector((state: RootState) => state.user.user);

  const [attendance, setAttendance] = useState<AttendanceData>({
    presentDays: 0,
    absentDays: 0,
    totalWorkingDays: 0,
    percentage: 0,
  });

  const [attendanceLoading, setAttendanceLoading] = useState(true);
  const [attendanceError, setAttendanceError] = useState(false);

  const personal = user?.personalDetails || {};
  const internship = user?.internshipDetails || {};

  const isIntern = user?.role === "intern";

  const duration = internship.duration || "Not provided";

  // FETCH ATTENDANCE

  useEffect(() => {
    let isMounted = true;

    const fetchAttendance = async () => {
      try {
        setAttendanceLoading(true);
        setAttendanceError(false);

        const res = await axios.get(`${BASE_URL}/myAttendance`, {
          withCredentials: true,
        });

        if (res.data.success && isMounted) {
          setAttendance({
            presentDays: res.data.stats.presentDays,
            absentDays: res.data.stats.absentDays,
            totalWorkingDays: res.data.stats.totalWorkingDays,
            percentage: res.data.stats.attendancePercentage,
          });
        }
      } catch (error) {
        console.error("Attendance Fetch Error:", error);

        if (isMounted) {
          setAttendanceError(true);
        }
      } finally {
        if (isMounted) {
          setAttendanceLoading(false);
        }
      }
    };

    if (isIntern) {
      fetchAttendance();
    }

    return () => {
      isMounted = false;
    };
  }, [isIntern]);

  // DATE FORMATTER

  const formatDate = (date?: string) => {
    if (!date) return "Not provided";

    const parsedDate = new Date(date);

    if (isNaN(parsedDate.getTime())) return "Not provided";

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // SKILLS

  // All five groups: languages, frameworks, databases, tools and soft skills.
  const skills = Object.values(user?.skills ?? {}).flat() as string[];

  // RECENT ACTIVITIES

  const activities = Array.isArray(user?.activities) ? user.activities : [];

  const activityIcons = [CheckCircle2, ClipboardCheck, MessageSquare];

  const activityColors = [
    "text-emerald-600 bg-emerald-50 border-emerald-200",
    "text-[#FF5F2E] bg-[#FFF0EA] border-[#FF5F2E]/20",
    "text-[#5F5C72] bg-[#F0EFF7] border-[#C9C6D8]",
  ];

  // LOADING

  if (!user) {
    return (
      <div className="flex min-h-60 flex-col items-center justify-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#FF5F2E]/20 border-t-[#FF5F2E]" />

        <p className="text-sm font-medium text-[#5F5C72]">
          Loading overview...
        </p>
      </div>
    );
  }

  const attendancePercentage = Math.min(
    100,
    Math.max(0, attendance.percentage),
  );

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      {/* ABOUT INTERN */}

      <Card
        title={isIntern ? "About Intern" : "About"}
        subtitle={user.about || "Personal information and profile details."}
        icon={UserRound}
        action={
          <span className="flex items-center gap-1.5 rounded-full border border-[#FF5F2E]/15 bg-[#FFF0EA] px-3 py-1.5 text-[10px] font-bold text-[#FF5F2E]">
            <Sparkles size={12} />
            Profile
          </span>
        }
      >
        {/* PERSONAL INFORMATION HEADING */}

        <div className="mb-4 flex items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-[#FF5F2E]" />

          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#1B1934]">
            Personal Information
          </p>
        </div>

        {/* PERSONAL INFORMATION - NAVY ICONS */}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <InfoItem
            label="Full Name"
            value={user.fullName}
            icon={UserRound}
            variant="navy"
          />

          <InfoItem
            label="Email Address"
            value={personal.personalEmail || user.email}
            icon={Mail}
            variant="navy"
          />

          <InfoItem
            label="Phone Number"
            value={personal.phone}
            icon={Phone}
            variant="navy"
          />

          <InfoItem
            label="Date of Birth"
            value={formatDate(personal.dateOfBirth)}
            icon={CalendarDays}
            variant="navy"
          />

          <InfoItem
            label="Gender"
            value={personal.gender}
            icon={UserRound}
            variant="navy"
          />

          <InfoItem
            label="Location"
            value={personal.address}
            icon={MapPin}
            variant="navy"
          />
        </div>
      </Card>

      {/* ATTENDANCE SNAPSHOT */}

      {isIntern && (
        <Card
          title="Attendance Snapshot"
          subtitle="Your attendance progress at a glance."
          icon={BriefcaseBusiness}
          action={
            <span className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              {internship.status || "Status unavailable"}
            </span>
          }
        >
          {/* ATTENDANCE PERCENTAGE */}

          <div className="rounded-2xl border border-[#1B1934]/15 bg-gradient-to-r from-[#F0EFF4] via-[#F0EFF4] to-[#F0EFF4] p-4">
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              {/* CIRCULAR PROGRESS */}

              <div
                className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full transition-all duration-700"
                style={{
                  background: `conic-gradient(#1B1934 ${attendancePercentage * 3.6}deg, #E3E1EA 0deg)`,
                }}
              >
                <div className="absolute inset-[9px] flex flex-col items-center justify-center rounded-full bg-white">
                  <span className="text-2xl font-extrabold text-[#1B1934]">
                    {attendanceLoading ? "..." : `${attendancePercentage}%`}
                  </span>

                  <span className="mt-0.5 text-[9px] font-semibold text-[#5F5C72]">
                    Attendance
                  </span>
                </div>
              </div>

              {/* ATTENDANCE INFORMATION */}

              <div className="w-full min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#5F5C72]">
                  Attendance Percentage
                </p>

                <p className="mt-1 text-3xl font-extrabold text-[#1B1934]">
                  {attendanceLoading ? "..." : `${attendancePercentage}%`}
                </p>

                <p className="mt-1 text-[10px] text-[#5F5C72]">
                  Overall internship attendance
                </p>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#EAE7E1]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FF5F2E] to-[#FF5F2E] transition-all duration-700"
                    style={{
                      width: `${attendancePercentage}%`,
                    }}
                  />
                </div>

                {attendanceError && (
                  <p className="mt-2 text-[10px] font-medium text-red-500">
                    Unable to load attendance. Please try again.
                  </p>
                )}
              </div>
            </div>

            {/* ATTENDANCE COUNTS */}

            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[#1B1934]/10 pt-4">
              <div>
                <p className="text-xl font-extrabold text-emerald-600">
                  {attendanceLoading ? "..." : attendance.presentDays}
                </p>

                <p className="text-[10px] font-semibold text-[#5F5C72]">
                  Present Days
                </p>
              </div>

              <div>
                <p className="text-xl font-extrabold text-red-500">
                  {attendanceLoading ? "..." : attendance.absentDays}
                </p>

                <p className="text-[10px] font-semibold text-[#5F5C72]">
                  Absent Days
                </p>
              </div>

              <div>
                <p className="text-xl font-extrabold text-[#1B1934]">
                  {attendanceLoading ? "..." : attendance.totalWorkingDays}
                </p>

                <p className="text-[10px] font-semibold text-[#5F5C72]">
                  Total Days
                </p>
              </div>
            </div>
          </div>

          {/* INTERNSHIP DETAILS */}

          <div className="mb-4 mt-5 flex items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-[#FF5F2E]" />

            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#1B1934]">
              Key Details
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <InfoItem
              label="Role"
              value={internship.internshipRole}
              icon={BriefcaseBusiness}
            />

            <InfoItem
              label="Mentor"
              value={internship.mentorName}
              icon={UserRound}
            />

            <InfoItem label="Duration" value={duration} icon={Clock3} />

            <InfoItem
              label="Start Date"
              value={formatDate(internship.joiningDate)}
              icon={CalendarDays}
            />

            <InfoItem
              label="Expected End"
              value={formatDate(internship.endDate)}
              icon={Target}
            />

            <InfoItem
              label="Work Mode"
              value={internship.internshipType}
              icon={BriefcaseBusiness}
            />
          </div>
        </Card>
      )}

      {/* SKILLS */}

      <Card
        title="Skills"
        subtitle="Skills, technologies and tools you have added."
        icon={Code2}
        action={
          <span className="rounded-full border border-[#FF5F2E]/15 bg-[#FF5F2E]/[0.07] px-3 py-1.5 text-[10px] font-bold text-[#E94F22]">
            {skills.length} Skills
          </span>
        }
      >
        {skills.length > 0 ? (
          <div className="flex flex-wrap gap-3">
            {skills.map((skillName, index) => {
              const colors = [
                "border-[#FF5F2E]/20 bg-[#FFF0EA] text-[#E94F22]",
                "border-emerald-200 bg-emerald-50 text-emerald-700",
                "border-blue-200 bg-blue-50 text-blue-700",
                "border-amber-200 bg-amber-50 text-amber-700",
                "border-cyan-200 bg-cyan-50 text-cyan-700",
                "border-[#C9C6D8] bg-[#F0EFF7] text-[#5F5C72]",
                "border-rose-200 bg-rose-50 text-rose-700",
              ];

              return (
                <div
                  key={`${skillName}-${index}`}
                  className={`group flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition-all duration-300 hover:-translate-y-1 hover:shadow-md ${
                    colors[index % colors.length]
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />

                  {skillName}

                  <ArrowUpRight
                    size={13}
                    className="opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100"
                  />
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#1B1934]/15 bg-[#F6F3EC]/60 py-9 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#1B1934]/20 bg-[#F0EFF4] text-[#1B1934] shadow-sm">
              <Activity size={22} />
            </div>

            <p className="text-xs font-bold text-[#1B1934]">
              No Skills Added Yet
            </p>

            <p className="mt-1 text-[10px] text-[#5F5C72]">
              Your skills will appear here.
            </p>
          </div>
        )}
      </Card>

      {/* RECENT ACTIVITY */}

      <Card
        title="Recent Activity"
        subtitle="Your latest activities and updates."
        icon={Activity}
        action={
          <span className="rounded-full border border-[#C9C6D8]/60 bg-[#F0EFF7] px-3 py-1.5 text-[10px] font-bold text-[#5F5C72]">
            {activities.length} Updates
          </span>
        }
      >
        {activities.length > 0 ? (
          <div className="relative space-y-5">
            <div className="absolute bottom-5 left-[17px] top-5 w-px bg-gradient-to-b from-[#FF5F2E]/40 via-[#C9C6D8] to-transparent" />

            {activities.map((activity: any, index: number) => {
              const Icon = activityIcons[index % activityIcons.length];

              const color = activityColors[index % activityColors.length];

              return (
                <div
                  key={activity._id || activity.id || index}
                  className="group relative flex items-start gap-4"
                >
                  <div
                    className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all duration-300 group-hover:scale-110 ${color}`}
                  >
                    <Icon size={16} />
                  </div>

                  <div className="min-w-0 flex-1 rounded-xl border border-[#1B1934]/[0.06] bg-[#F6F3EC]/50 p-3 transition-all duration-300 group-hover:border-[#FF5F2E]/20 group-hover:bg-[#FFF8F4]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#1B1934]">
                        {activity.title}
                      </p>

                      <span className="flex items-center gap-1 text-[10px] font-medium text-[#5F5C72]">
                        <CalendarDays size={11} />

                        {activity.createdAt
                          ? formatDate(activity.createdAt)
                          : "Date unavailable"}
                      </span>
                    </div>

                    <p className="mt-1.5 break-words text-[11px] leading-relaxed text-[#5F5C72]">
                      {activity.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#1B1934]/15 bg-[#F6F3EC]/60 py-9 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#1B1934]/20 bg-[#F0EFF4] text-[#1B1934] shadow-sm">
              <Activity size={22} />
            </div>
            <p className="text-xs font-bold text-[#1B1934]">
              No Recent Activities
            </p>

            <p className="mt-1 text-[10px] text-[#5F5C72]">
              Your latest updates will appear here.
            </p>
          </div>
        )}
      </Card>
    </div>
  );
};

export default Overview;
