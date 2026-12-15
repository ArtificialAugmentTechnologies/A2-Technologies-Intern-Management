import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ElementType,
  type ReactNode,
} from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";

import {
  Pencil,
  Lock,
  BriefcaseBusiness,
  CalendarDays,
  Clock3,
  UserRound,
  Building2,
  ShieldCheck,
  GraduationCap,
} from "lucide-react";

import type { RootState, AppDispatch } from "../store/store";
import { updateUser } from "../store/userSlice";
import BASE_URL from "../constant";

interface InternshipFormData {
  internshipId: string;
  department: string;
  role: string;
  type: string;
  joiningDate: string;
  endDate: string;
  duration: string;
  reportingManager: string;
  mentorName: string;
  status: string;
}

const initialData: InternshipFormData = {
  internshipId: "",
  department: "",
  role: "",
  type: "",
  joiningDate: "",
  endDate: "",
  duration: "",
  reportingManager: "",
  mentorName: "",
  status: "",
};

const formatDate = (date?: string) => {
  if (!date) return "";

  const parsedDate = new Date(date);

  if (isNaN(parsedDate.getTime())) return "";

  return parsedDate.toISOString().split("T")[0];
};

const Field = ({
  label,
  value,
  icon: Icon,
  children,
}: {
  label: string;
  value?: string;
  icon?: ElementType;
  children?: ReactNode;
}) => (
  <div className="min-w-0">
    <p className="mb-2 block text-xs font-bold text-gray-500">{label}</p>

    {children ?? (
      <div className="flex h-11 items-center gap-3 rounded-xl border border-line bg-surface px-3 transition-all hover:border-ink/20">
        {Icon && (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy text-white shadow-[0_3px_8px_rgba(27,25,52,0.15)]">
            <Icon size={15} strokeWidth={2} />
          </div>
        )}

        <span className="truncate text-sm font-semibold text-ink">
          {value || "Not provided"}
        </span>
      </div>
    )}
  </div>
);

export default function InternshipDetails() {
  const dispatch = useDispatch<AppDispatch>();

  const user = useSelector((state: RootState) => state?.user?.user);

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState<InternshipFormData>(initialData);
  const [savedData, setSavedData] = useState<InternshipFormData>(initialData);

  const internshipId = user?.personalDetails?.internId;
  const internRole = user?.internshipDetails?.internshipRole;
  const duration = user?.internshipDetails?.duration;

  // REDUX -> LOCAL FORM DATA

  useEffect(() => {
    if (!user || isEditing) return;

    const internship = user.internshipDetails || {};

    const data: InternshipFormData = {
      internshipId: user.personalDetails?.internId || "",
      department: internship.department || "",
      role: internship.internshipRole || "",
      type: internship.internshipType || "",
      joiningDate: formatDate(internship.joiningDate),
      endDate: formatDate(internship.endDate),
      duration: internship.duration || "",
      reportingManager: internship.reportingManager || "",
      mentorName: internship.mentorName || "",
      status: internship.status || "",
    };

    setFormData(data);
    setSavedData(data);
  }, [user, isEditing]);

  // HANDLE INPUT CHANGES

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // CANCEL EDITING

  const handleCancel = () => {
    setFormData({ ...savedData });
    setIsEditing(false);
  };

  // EDIT / LOCK TOGGLE

  const handleEditToggle = () => {
    if (isEditing) {
      handleCancel();
    } else {
      setIsEditing(true);
    }
  };

  // SAVE INTERNSHIP DETAILS

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      setLoading(true);

      const response = await axios.put(
        BASE_URL + "/profile/internship-details",
        { status: formData.status },
        {
          withCredentials: true,
        },
      );

      dispatch(updateUser(response.data.data));

      setSavedData({ ...formData });
      setIsEditing(false);

      toast.success("Internship details updated successfully!");
    } catch (error) {
      console.error("Internship update failed:", error);

      if (axios.isAxiosError(error)) {
        toast.error(
          error.response?.data?.message ||
            "Unable to update internship details!",
        );
      } else {
        toast.error("Something went wrong!");
      }
    } finally {
      setLoading(false);
    }
  };

  // COMMON STYLES

  const inputStyle =
    "input input-sm h-10 min-h-0 w-full rounded-xl border border-line bg-surface px-3 text-sm font-medium text-ink placeholder:text-gray-500/70 outline-none transition-all focus:border-[#FF5F2E] focus:bg-surface focus:ring-2 focus:ring-[#FF5F2E]/10 disabled:cursor-not-allowed disabled:bg-card disabled:text-gray-500";

  const selectStyle =
    "select select-sm h-10 min-h-0 w-full rounded-xl border border-line bg-surface px-3 text-sm font-medium text-ink outline-none transition-all focus:border-[#FF5F2E] focus:bg-surface focus:ring-2 focus:ring-[#FF5F2E]/10 disabled:cursor-not-allowed disabled:bg-card disabled:text-gray-500";

  // STATUS COLORS

  const statusColor =
    formData.status === "Active"
      ? "bg-emerald-500"
      : formData.status === "Completed"
        ? "bg-blue-500"
        : formData.status === "Terminated"
          ? "bg-red-500"
          : "bg-amber-500";

  const statusBadge =
    formData.status === "Active"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : formData.status === "Completed"
        ? "border-blue-200 bg-blue-50 text-blue-700"
        : formData.status === "Terminated"
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-amber-200 bg-amber-50 text-amber-700";

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-line bg-card shadow-[0_4px_20px_rgba(27,25,52,0.05)]">
      {/* BACKGROUND DECORATION */}

      <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#FF5F2E]/[0.035] blur-[90px]" />

      <div className="pointer-events-none absolute -bottom-32 left-1/4 h-64 w-64 rounded-full bg-ink/[0.035] blur-[90px]" />

      {/* HEADER */}

      <div className="relative flex flex-col gap-4 border-b border-line bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy text-white shadow-[0_4px_12px_rgba(27,25,52,0.15)]">
            <BriefcaseBusiness size={21} />
          </div>

          <div>
            <h2 className="text-base font-extrabold text-ink">
              Internship Details
            </h2>

            <p className="mt-1 text-[11px] text-gray-500">
              View and manage your internship information.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {!isEditing && formData.status && (
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold ${statusBadge}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusColor}`} />
              {formData.status}
            </span>
          )}

          <button
            type="button"
            onClick={handleEditToggle}
            disabled={loading}
            title={isEditing ? "Lock details" : "Edit details"}
            className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-all disabled:opacity-50 ${
              isEditing
                ? "border-ink bg-navy text-white hover:bg-[#2E2B4A]"
                : "border-[#FF5F2E]/20 bg-orange-50 text-[#FF5F2E] hover:border-[#FF5F2E]/50 hover:bg-orange-100"
            }`}
          >
            {isEditing ? <Lock size={15} /> : <Pencil size={15} />}
          </button>
        </div>
      </div>

      {/* FORM */}

      <form onSubmit={handleSave} className="relative p-5 sm:p-6">
        {/* INTERNSHIP INFORMATION */}

        <div className="mb-5 flex items-center gap-2">
          <Building2 size={17} className="text-[#FF5F2E]" />

          <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink">
            Internship Information
          </h3>

          <span className="ml-auto text-[10px] font-medium text-gray-500">
            * Editable fields
          </span>
        </div>

        <div className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2">
          <Field
            label="Internship ID"
            value={internshipId}
            icon={ShieldCheck}
          />

          <Field
            label="Internship Role"
            value={internRole || formData.role}
            icon={GraduationCap}
          />

          <Field
            label="Internship Type"
            value={duration || formData.type}
            icon={BriefcaseBusiness}
          />
        </div>

        {/* DURATION INFORMATION */}

        <div className="mb-5 mt-8 flex items-center gap-2 border-t border-line pt-6">
          <CalendarDays size={17} className="text-[#FF5F2E]" />

          <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink">
            Duration & Schedule
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2">
          <Field label="Joining Date">
            <input
              type="date"
              value={formData.joiningDate}
              readOnly
              className={`${inputStyle} [color-scheme:light]`}
            />
          </Field>

          <Field label="Internship End Date">
            <input
              type="date"
              value={formData.endDate}
              readOnly
              className={`${inputStyle} [color-scheme:light]`}
            />
          </Field>

          <Field
            label="Internship Duration"
            value={formData.duration}
            icon={Clock3}
          />

          <Field label="Internship Status">
            <div className="relative">
              <span
                className={`absolute left-3 top-1/2 z-10 h-2 w-2 -translate-y-1/2 rounded-full ${statusColor}`}
              />

              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                disabled={!isEditing}
                className={`${selectStyle} pl-8`}
              >
                <option value="">Select Status</option>
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
                <option value="On Hold">On Hold</option>
                <option value="Terminated">Terminated</option>
              </select>
            </div>
          </Field>
        </div>

        {/* PEOPLE INFORMATION */}

        <div className="mb-5 mt-8 flex items-center gap-2 border-t border-line pt-6">
          <UserRound size={17} className="text-[#FF5F2E]" />

          <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink">
            Reporting & Mentorship
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2">
          <Field
            label="Reporting Manager"
            value={formData.reportingManager}
            icon={UserRound}
          />

          <Field
            label="Mentor Name"
            value={formData.mentorName}
            icon={GraduationCap}
          />
        </div>

        {/* EDIT MODE INFO */}

        {isEditing && (
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-ink/10 bg-gray-100 p-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy text-white">
              <ShieldCheck size={16} />
            </div>

            <p className="text-xs leading-5 text-gray-500">
              You can update your internship status. Other internship
              information is managed by the administrator.
            </p>
          </div>
        )}

        {/* ACTION BUTTONS */}

        {isEditing && (
          <div className="mt-6 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleCancel}
              disabled={loading}
              className="flex h-10 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-6 text-xs font-bold text-gray-500 transition-all hover:bg-card disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex h-10 items-center justify-center gap-2 rounded-xl bg-[#FF5F2E] px-6 text-xs font-bold text-white shadow-[0_5px_15px_rgba(255,95,46,0.18)] transition-all hover:-translate-y-0.5 hover:bg-[#E94F22] disabled:opacity-50"
            >
              {loading ? (
                <>
                  <span className="loading loading-spinner loading-xs" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </button>
          </div>
        )}

        {/* READ ONLY FOOTER */}

        {!isEditing && (
          <div className="mt-6 flex items-center gap-3 border-t border-line pt-5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-navy text-white">
              <Lock size={12} />
            </div>

            <p className="text-[11px] font-medium text-gray-500">
              Your internship information is protected.
            </p>
          </div>
        )}
      </form>
    </div>
  );
}
