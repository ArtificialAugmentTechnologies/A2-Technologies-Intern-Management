import { useEffect, useState } from "react";
import axios from "axios";
import { useDispatch, useSelector } from "react-redux";
import {
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  BriefcaseBusiness,
  GraduationCap,
  FileText,
  Code2,
  UserRound,
  Home,
  IdCard,
  Sparkles,
} from "lucide-react";

import type { RootState } from "./store/store";
import { updateUser } from "./store/userSlice";
import BASE_URL from "./constant";
import ProfilePhoto from "./ProfilePhoto";
import AdminProfile from "./AdminProfile";

import Overview from "./Profile-components/Overview";
import PersonalDetails from "./Profile-components/PersonalDetails";
import InternshipDetails from "./Profile-components/InternshipDetails";
import EducationDetails from "./Profile-components/EducationDetails";
import SkillsDetails from "./Profile-components/SkillDetails";
import DocumentsDetails from "./Profile-components/DocumentDetails";
import { useNavigate } from "react-router";

const tabs = [
  { name: "Overview", icon: Home },
  { name: "Personal details", icon: UserRound },
  { name: "Education", icon: GraduationCap },
  { name: "Internship", icon: BriefcaseBusiness },
  { name: "Skills", icon: Code2 },
  { name: "Documents", icon: FileText },
];

const formatDate = (date?: string) => {
  if (!date) return "Not provided";

  const parsedDate = new Date(date);

  if (isNaN(parsedDate.getTime())) return "Not provided";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

export default function Profile() {
  const [activeTab, setActiveTab] = useState("Overview");
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const user = useSelector((state: RootState) => state?.user?.user);

  useEffect(() => {
    if (user === null) {
      navigate("/login", { replace: true });
    }
  }, [user, navigate]);

  // The stored user is a copy from login; load what is saved now.
  const userId = user?._id;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    axios
      .get(`${BASE_URL}/getprofile`, { withCredentials: true })
      .then((res) => {
        if (!cancelled) dispatch(updateUser(res.data.data));
      })
      .catch((error) => console.error("LOAD PROFILE ERROR:", error));

    return () => {
      cancelled = true;
    };
  }, [userId, dispatch]);

  if (user === null) {
    return null;
  }

  if (!user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-ink/10 border-t-ink" />
          <p className="text-sm font-semibold text-gray-500">
            Loading profile...
          </p>
        </div>
      </div>
    );
  }

  if (user.role !== "intern") {
    return <AdminProfile user={user} />;
  }

  const personal = user.personalDetails || {};
  const internship = user.internshipDetails || {};

  const fullName = user.fullName || "User";
  const profilePhoto = personal.profilePhoto;

  const initials = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((name: string) => name.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const profileInformation = [
    {
      icon: IdCard,
      value: personal.internId || "ID unavailable",
    },
    {
      icon: CalendarDays,
      value: internship.joiningDate
        ? `Joined ${formatDate(internship.joiningDate)}`
        : "Joining date unavailable",
    },
    {
      icon: Mail,
      value: personal.personalEmail || user.email || "Email unavailable",
    },
    {
      icon: Phone,
      value: personal.phone || "Phone unavailable",
    },
    {
      icon: MapPin,
      value: personal.address || "Address unavailable",
    },
  ];

  const internshipStatus = internship.status || "Status unavailable";
  const role = internship.internshipRole || "Intern";
  const isActive = user.isActive;

  return (
    <div className="min-h-screen bg-transparent">
      <div className="mx-auto max-w-[1600px] space-y-6">
        {/* PROFILE HERO SECTION */}

        <div className="relative isolate overflow-hidden rounded-3xl border border-ink/[0.08] bg-card p-6 shadow-[0_8px_30px_rgba(27,25,52,0.045)] sm:p-8">
          {/* Subtle Background Decorations */}

          <div className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-ink/[0.025] blur-[100px]" />

          <div className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-[#C9C6D8]/[0.15] blur-[100px]" />

          <div className="pointer-events-none absolute right-0 top-0 h-full w-1/3 bg-gradient-to-l from-surface/70 to-transparent" />

          <div className="relative flex flex-col gap-7 lg:flex-row lg:items-center">
            {/* PROFILE AVATAR */}

            <div className="relative mx-auto shrink-0 lg:mx-0">
              <div className="h-28 w-28 rounded-full bg-navy p-[3px] shadow-[0_8px_25px_rgba(27,25,52,0.15)] sm:h-36 sm:w-36">
                <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-[3px] border-white bg-navy text-4xl font-extrabold tracking-wide text-white">
                  <ProfilePhoto
                    src={profilePhoto}
                    alt={fullName}
                    className="h-full w-full object-cover"
                    fallback={initials}
                  />
                </div>
              </div>

              <span
                className={`absolute bottom-2 right-2 h-5 w-5 rounded-full border-[4px] border-white ${
                  isActive ? "bg-emerald-500" : "bg-gray-400"
                }`}
              />
            </div>

            {/* USER INFORMATION */}

            <div className="min-w-0 flex-1 text-center lg:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
                <h1 className="text-2xl font-extrabold tracking-wide text-ink sm:text-3xl">
                  {fullName.toUpperCase()}
                </h1>

                <Sparkles size={18} className="text-[#FF5F2E]" />
              </div>

              <p className="mt-1 text-sm font-medium text-gray-500">{role}</p>

              {/* STATUS BADGES */}

              <div className="mt-4 flex flex-wrap justify-center gap-2 lg:justify-start">
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-50 px-4 py-1.5 text-xs font-semibold text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  {internshipStatus}
                </span>

                <span className="inline-flex items-center gap-2 rounded-full border border-ink/[0.09] bg-gray-100 px-4 py-1.5 text-xs font-semibold text-gray-500">
                  <BriefcaseBusiness size={13} />
                  {role}
                </span>
              </div>

              {/* DIVIDER */}

              <div className="my-5 h-px w-full bg-gradient-to-r from-ink/15 via-[#C9C6D8]/30 to-transparent" />

              {/* CONTACT INFORMATION */}

              <div className="flex flex-wrap justify-center gap-3 lg:justify-start">
                {profileInformation.map((item, index) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={index}
                      className="flex max-w-full items-center gap-2 rounded-xl border border-ink/[0.07] bg-surface px-3 py-2 text-xs text-gray-500 transition-all duration-300 hover:border-ink/20 hover:bg-gray-100"
                    >
                      <Icon size={14} className="shrink-0 text-ink/70" />

                      <span className="break-all">{item.value}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* DECORATIVE GRADUATION ICON */}

            <div className="hidden shrink-0 items-center justify-center lg:flex">
              <div className="relative flex h-36 w-36 items-center justify-center rounded-full border border-ink/[0.08] bg-surface">
                <div className="absolute inset-3 rounded-full border border-ink/[0.07]" />

                <GraduationCap
                  size={75}
                  strokeWidth={1.1}
                  className="text-ink/25"
                />
              </div>
            </div>
          </div>
        </div>

        {/* NAVIGATION TABS */}

        <div className="sticky top-[76px] z-20 rounded-2xl border border-ink/[0.08] bg-card/95 px-2 shadow-[0_4px_20px_rgba(27,25,52,0.035)] backdrop-blur-xl sm:px-4">
          <div className="flex min-w-0 items-center gap-1 overflow-x-auto scrollbar-hide">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.name;

              return (
                <button
                  key={tab.name}
                  onClick={() => setActiveTab(tab.name)}
                  className={`group relative flex shrink-0 items-center gap-2.5 whitespace-nowrap px-4 py-5 text-xs font-semibold transition-all duration-300 sm:px-5 ${
                    isSelected
                      ? "text-ink"
                      : "text-gray-500 hover:text-ink"
                  }`}
                >
                  <Icon
                    size={17}
                    className={`transition-all duration-300 ${
                      isSelected
                        ? "text-ink"
                        : "text-gray-500 group-hover:text-ink"
                    }`}
                  />

                  {tab.name}

                  {isSelected && (
                    <span className="absolute bottom-0 left-3 right-3 h-[3px] rounded-full bg-ink" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB CONTENT */}

        <div
          key={activeTab}
          className="animate-in fade-in slide-in-from-bottom-2 duration-300"
        >
          {activeTab === "Overview" && <Overview />}

          {activeTab === "Personal details" && <PersonalDetails />}

          {activeTab === "Internship" && <InternshipDetails />}

          {activeTab === "Education" && <EducationDetails />}

          {activeTab === "Skills" && <SkillsDetails />}

          {activeTab === "Documents" && <DocumentsDetails />}
        </div>
      </div>
    </div>
  );
}
