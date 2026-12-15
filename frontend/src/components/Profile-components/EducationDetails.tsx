import { useEffect, useState, type ChangeEvent, type ElementType } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";

import {
  Pencil,
  Lock,
  GraduationCap,
  School,
  BookOpen,
  CalendarDays,
  Layers3,
  Award,
  Mail,
  Building2,
  Save,
  X,
  ShieldCheck,
} from "lucide-react";

import type { RootState, AppDispatch } from "../store/store";
import { updateUser } from "../store/userSlice";
import BASE_URL from "../constant";

interface EducationFormData {
  collegeName: string;
  degree: string;
  department: string;
  currentYear: string;
  currentSemester: string;
  graduationYear: string;
  cgpa: string;
  collegeEmail: string;
}

const initialData: EducationFormData = {
  collegeName: "",
  degree: "",
  department: "",
  currentYear: "",
  currentSemester: "",
  graduationYear: "",
  cgpa: "",
  collegeEmail: "",
};

// COMMON COLORS

const inputStyle =
  "w-full rounded-xl border border-[#1B1934]/10 bg-[#F6F3EC]/60 px-4 py-3 text-xs font-medium text-[#1B1934] outline-none placeholder:text-[#5F5C72]/70 focus:border-[#1B1934]/40 focus:bg-white focus:ring-2 focus:ring-[#1B1934]/10 disabled:cursor-not-allowed disabled:bg-[#F6F3EC]/80 disabled:text-[#5F5C72] transition-all duration-300";

const labelStyle =
  "mb-2 flex items-center gap-2 text-[11px] font-bold text-[#5F5C72]";

// FormField and SelectField must stay outside EducationDetails: a component
// defined inside it would be rebuilt on every key press and lose the cursor.
interface FieldProps {
  label: string;
  name: keyof EducationFormData;
  icon: ElementType;
  placeholder?: string;
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  disabled: boolean;
}

const FormField = ({
  label,
  name,
  icon: Icon,
  ...inputProps
}: FieldProps & {
  type?: string;
  required?: boolean;
  min?: string;
  max?: string;
  step?: string;
}) => (
  <label className="group block min-w-0">
    <span className={labelStyle}>
      <Icon size={14} className="text-[#1B1934]" />
      {label}
    </span>

    <input name={name} className={inputStyle} {...inputProps} />
  </label>
);

const SelectField = ({
  label,
  name,
  icon: Icon,
  options,
  placeholder,
  value,
  ...selectProps
}: FieldProps & { options: string[] }) => (
  <label className="block min-w-0">
    <span className={labelStyle}>
      <Icon size={14} className="text-[#1B1934]" />
      {label}
    </span>

    <select name={name} value={value} className={inputStyle} {...selectProps}>
      <option value="">{placeholder}</option>

      {/* A value typed by the admin under "Others" */}
      {value && !options.includes(value) && (
        <option value={value}>{value}</option>
      )}

      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  </label>
);

export default function EducationDetails() {
  const dispatch = useDispatch<AppDispatch>();

  const user = useSelector((state: RootState) => state.user.user);

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState<EducationFormData>(initialData);
  const [savedData, setSavedData] = useState<EducationFormData>(initialData);

  useEffect(() => {
    if (!user || isEditing) return;

    const education = user.educationDetails || {};

    const data: EducationFormData = {
      collegeName: education.collegeName || "",
      degree: education.degree || "",
      department: education.department || "",
      currentYear: education.currentYear || "",
      currentSemester: education.currentSemester || "",
      graduationYear: education.graduationYear
        ? String(education.graduationYear)
        : "",
      cgpa:
        education.cgpa !== undefined && education.cgpa !== null
          ? String(education.cgpa)
          : "",
      collegeEmail: education.collegeEmail || "",
    };

    setFormData(data);
    setSavedData(data);
  }, [user, isEditing]);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleCancel = () => {
    setFormData({ ...savedData });
    setIsEditing(false);
  };

  const handleSave = async () => {
    try {
      setLoading(true);

      const response = await axios.put(
        BASE_URL + "/profile/education-details",
        {
          collegeName: formData.collegeName,
          degree: formData.degree,
          department: formData.department,
          currentYear: formData.currentYear,
          currentSemester: formData.currentSemester,
          graduationYear: formData.graduationYear
            ? Number(formData.graduationYear)
            : null,
          cgpa: formData.cgpa ? Number(formData.cgpa) : null,
          collegeEmail: formData.collegeEmail,
        },
        {
          withCredentials: true,
        },
      );

      dispatch(updateUser(response?.data?.data));

      setSavedData({ ...formData });
      setIsEditing(false);

      toast.success("Education details updated successfully!");
    } catch (error) {
      console.error("Education details update failed:", error);

      if (axios.isAxiosError(error)) {
        toast.error(
          error.response?.data?.message ||
            "Unable to update education details!",
        );
      } else {
        toast.error("Something went wrong!");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEditToggle = () => {
    if (isEditing) {
      handleCancel();
    } else {
      setIsEditing(true);
    }
  };

  if (!user) {
    return (
      <div className="flex min-h-60 flex-col items-center justify-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#1B1934]/20 border-t-[#1B1934]" />
        <p className="text-sm font-medium text-[#5F5C72]">
          Loading education details...
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-[#1B1934]/[0.08] bg-white p-5 shadow-[0_8px_30px_rgba(27,25,52,0.04)] sm:p-7">
      {/* BACKGROUND DECORATION */}

      <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#1B1934]/[0.04] blur-[90px]" />

      <div className="pointer-events-none absolute -bottom-32 left-1/4 h-64 w-64 rounded-full bg-[#C9C6D8]/30 blur-[90px]" />

      <div className="relative">
        {/* HEADER */}

        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1B1934] text-white shadow-sm">
              <GraduationCap size={21} />
            </div>

            <div>
              <h2 className="text-base font-extrabold text-[#1B1934]">
                Educational Details
              </h2>

              <p className="mt-1 text-[11px] text-[#5F5C72]">
                Manage your academic information and qualifications.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleEditToggle}
            disabled={loading}
            title={isEditing ? "Lock details" : "Edit details"}
            className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition-all duration-300 disabled:opacity-50 ${
              isEditing
                ? "border-[#1B1934]/10 bg-[#1B1934] text-white hover:bg-[#2E2B4A]"
                : "border-[#FF5F2E]/20 bg-[#FF5F2E]/[0.07] text-[#E94F22] hover:border-[#FF5F2E]/40 hover:bg-[#FF5F2E]/10"
            }`}
          >
            {isEditing ? (
              <>
                <Lock size={14} />
                Lock Details
              </>
            ) : (
              <>
                <Pencil size={14} />
                Edit Details
              </>
            )}
          </button>
        </div>

        {/* COLLEGE BANNER */}

        <div className="mb-7 rounded-2xl border border-[#1B1934]/[0.08] bg-[#F6F3EC]/60 p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#1B1934] text-white shadow-[0_5px_15px_rgba(27,25,52,0.15)]">
              <School size={30} strokeWidth={1.5} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#FF5F2E]">
                Institution
              </p>

              <h3 className="mt-1 break-words text-base font-extrabold text-[#1B1934]">
                {formData.collegeName || "College Name Not Provided"}
              </h3>

              <p className="mt-1 text-[11px] font-medium text-[#5F5C72]">
                {[formData.degree, formData.department]
                  .filter(Boolean)
                  .join(" • ") || "Academic Information"}
              </p>
            </div>

            <div className="hidden shrink-0 sm:block">
              <ShieldCheck size={28} className="text-[#1B1934]/60" />
            </div>
          </div>
        </div>

        {/* ACADEMIC INFORMATION */}

        <div className="mb-5 flex items-center gap-3">
          <span className="h-5 w-1 rounded-full bg-[#FF5F2E]" />

          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#1B1934]">
            Academic Information
          </h3>

          <div className="h-px flex-1 bg-[#1B1934]/10" />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSave();
          }}
        >
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
            {/* COLLEGE NAME */}

            <div className="sm:col-span-2">
              <FormField
                label="College Name"
                name="collegeName"
                value={formData.collegeName}
                onChange={handleChange}
                disabled={!isEditing}
                icon={Building2}
                placeholder="Enter college name"
                required
              />
            </div>

            {/* DEGREE */}

            <SelectField
              label="Degree"
              name="degree"
              value={formData.degree}
              onChange={handleChange}
              disabled={!isEditing}
              icon={GraduationCap}
              placeholder="Select Degree"
              options={["B.E", "B.Tech", "B.Sc", "BCA", "M.E", "M.Tech", "MCA"]}
            />

            {/* DEPARTMENT */}

            <FormField
              label="Department"
              name="department"
              value={formData.department}
              onChange={handleChange}
              disabled={!isEditing}
              icon={BookOpen}
              placeholder="Enter department"
              required
            />

            {/* CURRENT YEAR */}

            <SelectField
              label="Current Year"
              name="currentYear"
              value={formData.currentYear}
              onChange={handleChange}
              disabled={!isEditing}
              icon={CalendarDays}
              placeholder="Select Year"
              options={[
                "1st Year",
                "2nd Year",
                "3rd Year",
                "4th Year",
                "Graduated",
              ]}
            />

            {/* CURRENT SEMESTER */}

            <SelectField
              label="Current Semester"
              name="currentSemester"
              value={formData.currentSemester}
              onChange={handleChange}
              disabled={!isEditing}
              icon={Layers3}
              placeholder="Select Semester"
              options={[
                "1st Semester",
                "2nd Semester",
                "3rd Semester",
                "4th Semester",
                "5th Semester",
                "6th Semester",
                "7th Semester",
                "8th Semester",
              ]}
            />

            {/* GRADUATION YEAR */}

            <FormField
              label="Graduation Year"
              name="graduationYear"
              value={formData.graduationYear}
              onChange={handleChange}
              disabled={!isEditing}
              icon={CalendarDays}
              type="number"
              placeholder="e.g. 2028"
              min="1990"
              max="2100"
              required
            />

            {/* CGPA */}

            <FormField
              label="CGPA"
              name="cgpa"
              value={formData.cgpa}
              onChange={handleChange}
              disabled={!isEditing}
              icon={Award}
              type="number"
              placeholder="Enter CGPA"
              min="0"
              max="10"
              step="0.01"
              required
            />

            {/* COLLEGE EMAIL */}

            <div className="sm:col-span-2">
              <FormField
                label="College Email ID"
                name="collegeEmail"
                value={formData.collegeEmail}
                onChange={handleChange}
                disabled={!isEditing}
                icon={Mail}
                type="email"
                placeholder="Enter college email"
                required
              />
            </div>
          </div>

          {/* READ ONLY INDICATOR */}

          {!isEditing && (
            <div className="mt-6 flex items-center gap-3 rounded-xl border border-[#1B1934]/[0.08] bg-[#F6F3EC] px-4 py-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1B1934]">
                <Lock size={14} className="text-white" />
              </div>

              <p className="text-[11px] font-medium text-[#5F5C72]">
                Your academic information is currently in read-only mode. Click
                Edit Details to make changes.
              </p>
            </div>
          )}

          {/* ACTION BUTTONS */}

          {isEditing && (
            <div className="mt-7 flex flex-wrap justify-end gap-3 border-t border-[#1B1934]/[0.08] pt-6">
              <button
                type="button"
                onClick={handleCancel}
                disabled={loading}
                className="flex items-center gap-2 rounded-xl border border-[#1B1934]/10 bg-white px-5 py-2.5 text-xs font-bold text-[#5F5C72] transition-all hover:bg-[#F6F3EC] disabled:opacity-40"
              >
                <X size={14} />
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 rounded-xl bg-[#FF5F2E] px-6 py-2.5 text-xs font-bold text-white shadow-[0_5px_18px_rgba(255,95,46,0.18)] transition-all hover:-translate-y-0.5 hover:bg-[#E94F22] hover:shadow-[0_8px_22px_rgba(255,95,46,0.25)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save size={14} />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
