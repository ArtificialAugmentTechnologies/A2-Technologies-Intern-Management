import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ElementType,
} from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  UserRound,
  GraduationCap,
  BriefcaseBusiness,
  X,
  Check,
  Info,
} from "lucide-react";
import axios from "axios";
import BASE_URL from "./constant";
import { useSelector } from "react-redux";
import type { RootState } from "./store/store";
import BackButton from "./BackButton";
import { DOMAINS, DURATIONS, normalizeDuration } from "./internOptions";

const DEGREES = ["B.E", "B.Tech", "B.Sc", "BCA", "M.E", "M.Tech", "MCA"];

const DEPARTMENTS = [
  { value: "CSE", label: "Computer Science" },
  { value: "IT", label: "Information Technology" },
  { value: "ECE", label: "Electronics" },
  { value: "EEE", label: "Electrical" },
  { value: "MECH", label: "Mechanical" },
  { value: "AI&DS", label: "AI & Data Science" },
];

const OTHERS = "Others";

// Batches from 6 years ahead back to 10 years ago, newest first.
const BATCH_YEARS = Array.from({ length: 17 }, (_, index) =>
  String(new Date().getFullYear() + 6 - index),
);

// A saved value that is not in the list is shown as "Others" + its text.
const splitOther = (value: string, options: string[]) =>
  !value || options.includes(value)
    ? { selected: value, other: "" }
    : { selected: OTHERS, other: value };

interface InternForm {
  fullName: string;
  email: string;
  phone: string;
  collegeName: string;
  degree: string;
  otherDegree: string;
  department: string;
  otherDepartment: string;
  currentYear: string;
  graduationYear: string;
  collegeEmail: string;
  internId: string;
  joiningDate: string;
  duration: string;
  status: string;
  endDate: string;
  reportingManager: string;
  mentorName: string;
  domain: string;
  internshipRole: string;
}

const initialForm: InternForm = {
  fullName: "",
  email: "",
  phone: "",
  collegeName: "",
  degree: "",
  otherDegree: "",
  department: "",
  otherDepartment: "",
  currentYear: "",
  graduationYear: "",
  collegeEmail: "",
  internId: "",
  joiningDate: "",
  duration: "",
  status: "Active",
  endDate: "",
  reportingManager: "",
  mentorName: "",
  domain: "",
  internshipRole: "",
};

const inputClass =
  "input input-sm md:input-md w-full bg-white border border-[#E5E1D8] text-[#1B1934] placeholder:text-[#5F5C72] focus:outline-none focus:border-[#FF5F2E] focus:ring-2 focus:ring-[#FF5F2E]/10 rounded-xl";

const selectClass =
  "select select-sm md:select-md w-full bg-white border border-[#E5E1D8] text-[#1B1934] focus:outline-none focus:border-[#FF5F2E] focus:ring-2 focus:ring-[#FF5F2E]/10 rounded-xl";

const SectionHeading = ({
  icon: Icon,
  title,
}: {
  icon: ElementType;
  title: string;
}) => (
  <div className="flex items-center gap-3 mb-6 pb-4 border-b border-[#EEEAE2]">
    <div className="w-10 h-10 rounded-xl bg-[#1B1934] flex items-center justify-center text-white shadow-sm">
      <Icon size={19} />
    </div>

    <div>
      <h2 className="font-bold text-[#1B1934] text-base">{title}</h2>
      <div className="w-9 h-[3px] rounded-full bg-[#FF5F2E] mt-1.5" />
    </div>
  </div>
);

const FieldLabel = ({
  title,
  required = false,
}: {
  title: string;
  required?: boolean;
}) => (
  <label className="text-xs md:text-sm text-[#2E2B4A] font-semibold block mb-2">
    {title} {required && <span className="text-[#FF5F2E]">*</span>}
  </label>
);

export default function AddIntern() {
  const navigate = useNavigate();
  // /edit-intern/:id uses this same form; /add-intern has no id.
  const { id } = useParams();
  const isEdit = Boolean(id);
  const user = useSelector((state: RootState) => state?.user?.user);

  useEffect(() => {
    if (user === null) {
      navigate("/login", { replace: true });
    }
  }, [user, navigate]);

  const [form, setForm] = useState<InternForm>(initialForm);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [loadFailed, setLoadFailed] = useState(false);

  // ======================================
  // LOAD INTERN (EDIT)
  // ======================================

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    const loadIntern = async () => {
      try {
        const res = await axios.get(`${BASE_URL}/getIntern/${id}`, {
          withCredentials: true,
        });
        if (cancelled) return;

        const intern = res.data.intern;
        const personal = intern.personalDetails ?? {};
        const education = intern.educationDetails ?? {};
        const internship = intern.internshipDetails ?? {};

        const degree = splitOther(education.degree ?? "", DEGREES);
        const department = splitOther(
          education.department ?? "",
          DEPARTMENTS.map((item) => item.value),
        );
        const toDateInput = (value?: string | null) =>
          value?.slice(0, 10) ?? "";

        setForm({
          ...initialForm,
          fullName: personal.fullName ?? intern.fullName ?? "",
          email: intern.email ?? personal.email ?? "",
          phone: personal.phone ?? "",
          internId: personal.internId ?? "",
          collegeName: education.collegeName ?? "",
          degree: degree.selected,
          otherDegree: degree.other,
          department: department.selected,
          otherDepartment: department.other,
          currentYear: education.currentYear ?? "",
          graduationYear: education.graduationYear
            ? String(education.graduationYear)
            : "",
          joiningDate: toDateInput(internship.joiningDate),
          endDate: toDateInput(internship.endDate),
          domain: internship.domain ?? "",
          // An old role or duration that no longer exists must be chosen again.
          internshipRole: DOMAINS.some(
            (item) => item.role === internship.internshipRole,
          )
            ? internship.internshipRole
            : "",
          duration: normalizeDuration(internship.duration),
          status: internship.status ?? "Active",
        });
      } catch (error) {
        if (cancelled) return;
        console.error("LOAD INTERN ERROR:", error);
        setLoadFailed(true);
        setError(
          (axios.isAxiosError(error) && error.response?.data?.message) ||
            "Unable to load this intern.",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadIntern();

    return () => {
      cancelled = true;
    };
  }, [id]);

  // ======================================
  // HANDLE INPUT CHANGES
  // ======================================

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;

    setForm((prev) => {
      const next = { ...prev, [name]: value };

      // Each domain has one role, so choosing the domain fills it in.
      if (name === "domain") {
        next.internshipRole =
          DOMAINS.find((item) => item.code === value)?.role ?? "";
      }

      return next;
    });

    setError("");
  };

  // ======================================
  // FORM VALIDATION
  // ======================================

  const validateForm = () => {
    if (!form.fullName.trim()) {
      return "Please enter intern name.";
    }

    if (!form.email.trim()) {
      return "Please enter email address.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return "Please enter a valid email address.";
    }

    if (!form.phone.trim()) {
      return "Please enter phone number.";
    }

    if (!/^[0-9]{10}$/.test(form.phone.trim())) {
      return "Please enter a valid 10-digit phone number.";
    }

    if (!form.collegeName.trim()) {
      return "Please enter college name.";
    }

    if (!form.degree) {
      return "Please select degree.";
    }

    if (form.degree === OTHERS && !form.otherDegree.trim()) {
      return "Please enter the degree name.";
    }

    if (!form.department) {
      return "Please select department.";
    }

    if (form.department === OTHERS && !form.otherDepartment.trim()) {
      return "Please enter the department name.";
    }

    if (!form.currentYear) {
      return "Please select current year.";
    }

    if (!form.graduationYear) {
      return "Please select passed out year.";
    }

    if (!form.internId.trim()) {
      return "Please enter Intern ID.";
    }

    if (!form.joiningDate) {
      return "Please select joining date.";
    }

    if (!form.domain) {
      return "Please select domain.";
    }

    if (!form.internshipRole) {
      return "Please select internship role.";
    }

    if (!form.duration) {
      return "Please select internship duration.";
    }

    if (!form.status) {
      return "Please select internship status.";
    }

    if (
      form.endDate &&
      new Date(`${form.endDate}T00:00:00`) <
        new Date(`${form.joiningDate}T00:00:00`)
    ) {
      return "End date cannot be earlier than joining date.";
    }

    return "";
  };

  // ======================================
  // ADD INTERN API
  // ======================================

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      toast.error(validationError);
      return;
    }

    try {
      setIsSubmitting(true);

      const formData = new FormData();

      // PERSONAL DETAILS
      formData.append("fullName", form.fullName.trim());
      formData.append("email", form.email.trim().toLowerCase());
      formData.append("phone", form.phone.trim());
      formData.append("role", "intern");

      // ACADEMIC DETAILS
      formData.append("collegeName", form.collegeName.trim());
      formData.append(
        "degree",
        form.degree === OTHERS ? form.otherDegree.trim() : form.degree,
      );
      formData.append(
        "department",
        form.department === OTHERS
          ? form.otherDepartment.trim()
          : form.department,
      );
      formData.append("currentYear", form.currentYear);
      formData.append("graduationYear", form.graduationYear);

      if (form.collegeEmail.trim()) {
        formData.append("collegeEmail", form.collegeEmail.trim());
      }

      // INTERNSHIP DETAILS
      formData.append("internId", form.internId.trim());
      formData.append("joiningDate", form.joiningDate);
      formData.append("domain", form.domain);
      formData.append("internshipRole", form.internshipRole);
      formData.append("duration", form.duration);
      formData.append("status", form.status);

      // When editing, an empty end date clears the saved one.
      if (form.endDate || isEdit) {
        formData.append("endDate", form.endDate);
      }

      // ADDITIONAL DETAILS
      if (form.reportingManager.trim()) {
        formData.append("reportingManager", form.reportingManager.trim());
      }

      if (form.mentorName.trim()) {
        formData.append("mentorName", form.mentorName.trim());
      }

      // API REQUEST
      const res = isEdit
        ? await axios.put(`${BASE_URL}/editIntern/${id}`, formData, {
            withCredentials: true,
          })
        : await axios.post(`${BASE_URL}/add-intern`, formData, {
            withCredentials: true,
          });

      if (res.data?.success) {
        toast.success(res.data.message || "Intern saved successfully!");

        if (!isEdit) setForm(initialForm);

        setTimeout(() => {
          navigate("/manage-interns");
        }, 1200);
      } else {
        const message = res.data?.message || "Failed to save intern.";

        setError(message);
        toast.error(message);
      }
    } catch (error: unknown) {
      console.error("SAVE INTERN ERROR:", error);

      let message = "Unable to save intern. Please try again.";

      if (axios.isAxiosError(error)) {
        message =
          error.response?.data?.message ||
          "Unable to save intern. Please try again.";
      }

      setError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ======================================
  // CANCEL
  // ======================================

  const handleCancel = () => {
    if (isSubmitting) return;
    navigate("/manage-interns");
  };

  // ======================================
  // UI
  // ======================================

  if (loading || loadFailed) {
    return (
      <div className="min-h-screen bg-[#F6F3EC] text-[#1B1934]">
        <BackButton label="Back to Manage Interns" onClick={handleCancel} />
        <p className="mt-6 rounded-2xl border border-[#EAE6DE] bg-white p-10 text-center text-sm">
          {loading ? "Loading intern details..." : error}
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#1B1934] ">
      <div className="max-w-[1500px] mx-auto">
        {/* TOP HEADER */}
        <div className="flex flex-wrap items-center gap-4 mb-5">
          <BackButton
            label="Back to Manage Interns"
            onClick={handleCancel}
            disabled={isSubmitting}
          />
          {isEdit && <h1 className="text-xl font-bold">Edit Intern</h1>}
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            {/* PERSONAL DETAILS */}
            <div className="rounded-2xl border border-[#EAE6DE] bg-white p-5 md:p-6 shadow-[0_4px_20px_rgba(27,25,52,0.04)]">
              <SectionHeading icon={UserRound} title="Personal Details" />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <FieldLabel title="Full Name" required />
                  <input
                    name="fullName"
                    value={form.fullName}
                    onChange={handleChange}
                    placeholder="Enter full name"
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <FieldLabel title="Email Address" required />
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="Enter email address"
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <FieldLabel title="Phone Number" required />
                  <input
                    name="phone"
                    type="tel"
                    maxLength={10}
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter 10-digit phone number"
                    className={inputClass}
                    required
                  />
                </div>

              </div>
            </div>

            {/* ACADEMIC DETAILS */}
            <div className="rounded-2xl border border-[#EAE6DE] bg-white p-5 md:p-6 shadow-[0_4px_20px_rgba(27,25,52,0.04)]">
              <SectionHeading icon={GraduationCap} title="Academic Details" />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <FieldLabel title="College Name" required />
                  <input
                    name="collegeName"
                    value={form.collegeName}
                    onChange={handleChange}
                    placeholder="Enter college name"
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <FieldLabel title="Degree" required />
                  <select
                    name="degree"
                    value={form.degree}
                    onChange={handleChange}
                    className={selectClass}
                    required
                  >
                    <option value="">Select degree</option>
                    {DEGREES.map((degree) => (
                      <option key={degree} value={degree}>
                        {degree}
                      </option>
                    ))}
                    <option value={OTHERS}>{OTHERS}</option>
                  </select>
                  {form.degree === OTHERS && (
                    <input
                      name="otherDegree"
                      value={form.otherDegree}
                      onChange={handleChange}
                      placeholder="Enter degree name"
                      aria-label="Degree name"
                      className={`${inputClass} mt-2`}
                      required
                    />
                  )}
                </div>

                <div>
                  <FieldLabel title="Department" required />
                  <select
                    name="department"
                    value={form.department}
                    onChange={handleChange}
                    className={selectClass}
                    required
                  >
                    <option value="">Select department</option>
                    {DEPARTMENTS.map((department) => (
                      <option key={department.value} value={department.value}>
                        {department.label}
                      </option>
                    ))}
                    <option value={OTHERS}>{OTHERS}</option>
                  </select>
                  {form.department === OTHERS && (
                    <input
                      name="otherDepartment"
                      value={form.otherDepartment}
                      onChange={handleChange}
                      placeholder="Enter department name"
                      aria-label="Department name"
                      className={`${inputClass} mt-2`}
                      required
                    />
                  )}
                </div>

                <div>
                  <FieldLabel title="Current Year" required />
                  <select
                    name="currentYear"
                    value={form.currentYear}
                    onChange={handleChange}
                    className={selectClass}
                    required
                  >
                    <option value="">Select year</option>
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                    <option value="Graduated">Graduated</option>
                  </select>
                </div>

                <div>
                  <FieldLabel title="Passed Out Year (Batch)" required />
                  <select
                    name="graduationYear"
                    value={form.graduationYear}
                    onChange={handleChange}
                    className={selectClass}
                    required
                  >
                    <option value="">Select passed out year</option>
                    {form.graduationYear &&
                      !BATCH_YEARS.includes(form.graduationYear) && (
                        <option value={form.graduationYear}>
                          {form.graduationYear}
                        </option>
                      )}
                    {BATCH_YEARS.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* INTERNSHIP DETAILS */}
            <div className="xl:col-span-2 rounded-2xl border border-[#EAE6DE] bg-white p-5 md:p-6 shadow-[0_4px_20px_rgba(27,25,52,0.04)]">
              <SectionHeading
                icon={BriefcaseBusiness}
                title="Internship Details"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                <div>
                  <FieldLabel title="Intern ID" required />
                  <input
                    name="internId"
                    value={form.internId}
                    onChange={handleChange}
                    placeholder="Enter intern ID"
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <FieldLabel title="Joining Date" required />
                  <input
                    name="joiningDate"
                    type="date"
                    value={form.joiningDate}
                    onChange={handleChange}
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <FieldLabel title="Domain" required />
                  <select
                    name="domain"
                    value={form.domain}
                    onChange={handleChange}
                    className={selectClass}
                    required
                  >
                    <option value="">Select domain</option>
                    {DOMAINS.map((domain) => (
                      <option key={domain.code} value={domain.code}>
                        {domain.name} ({domain.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <FieldLabel title="Internship Role" required />
                  <select
                    name="internshipRole"
                    value={form.internshipRole}
                    onChange={handleChange}
                    className={selectClass}
                    required
                  >
                    <option value="">Select internship role</option>
                    {DOMAINS.map((domain) => (
                      <option key={domain.code} value={domain.role}>
                        {domain.role}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <FieldLabel title="Duration" required />
                  <select
                    name="duration"
                    value={form.duration}
                    onChange={handleChange}
                    className={selectClass}
                    required
                  >
                    <option value="">Select duration</option>
                    {DURATIONS.map((duration) => (
                      <option key={duration.value} value={duration.value}>
                        {duration.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <FieldLabel title="End Date (Optional)" />
                  <input
                    name="endDate"
                    type="date"
                    min={form.joiningDate || undefined}
                    value={form.endDate}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ERROR MESSAGE */}
          {error && (
            <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 rounded-xl mt-5 p-4 text-sm">
              <Info size={18} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* BOTTOM ACTIONS */}
          <div className="flex flex-col sm:flex-row justify-end gap-3 border-t border-[#E5E1D8] mt-7 pt-5">
            <button
              type="button"
              onClick={handleCancel}
              disabled={isSubmitting}
              className="btn bg-white border border-[#DCD7CE] text-[#5F5C72] hover:bg-[#F6F3EC] hover:border-[#1B1934] rounded-xl px-7"
            >
              <X size={18} />
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn border-none bg-[#FF5F2E] hover:bg-[#E94F22] text-white rounded-xl px-8 shadow-[0_5px_15px_rgba(255,95,46,0.2)] disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <span className="loading loading-spinner loading-sm" />
                  {isEdit ? "Saving..." : "Adding Intern..."}
                </>
              ) : (
                <>
                  <Check size={19} />
                  {isEdit ? "Save Changes" : "Add Intern"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
