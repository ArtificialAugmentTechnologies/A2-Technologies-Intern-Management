import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ElementType,
} from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  UsersRound,
  UserRound,
  Mail,
  Phone,
  GraduationCap,
  Building2,
  CalendarDays,
  Star,
  BriefcaseBusiness,
  UploadCloud,
  X,
  Check,
  ArrowLeft,
  Info,
  IdCard,
} from "lucide-react";
import axios from "axios";
import BASE_URL from "./constant";
import { useSelector } from "react-redux";
import type { RootState } from "./store/store";

interface InternForm {
  fullName: string;
  email: string;
  phone: string;
  role: string;
  collegeName: string;
  degree: string;
  department: string;
  currentYear: string;
  collegeEmail: string;
  internId: string;
  joiningDate: string;
  duration: string;
  status: string;
  endDate: string;
  reportingManager: string;
  mentorName: string;
  internshipRole: string;
}

const initialForm: InternForm = {
  fullName: "",
  email: "",
  phone: "",
  role: "intern",
  collegeName: "",
  degree: "",
  department: "",
  currentYear: "",
  collegeEmail: "",
  internId: "",
  joiningDate: "",
  duration: "",
  status: "Active",
  endDate: "",
  reportingManager: "",
  mentorName: "",
  internshipRole: "",
};

const inputClass =
  "input input-sm md:input-md w-full bg-white border border-[#E5E1D8] text-[#1B1934] placeholder:text-[#9995A3] focus:outline-none focus:border-[#FF5F2E] focus:ring-2 focus:ring-[#FF5F2E]/10 rounded-xl";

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
  <label className="text-xs md:text-sm text-[#38354C] font-semibold block mb-2">
    {title} {required && <span className="text-[#FF5F2E]">*</span>}
  </label>
);

export default function AddIntern() {
  const navigate = useNavigate();
  const user = useSelector((state: RootState) => state?.user?.user);

  useEffect(() => {
    if (user === null) {
      navigate("/login", { replace: true });
    }
  }, [user, navigate]);

  const [form, setForm] = useState<InternForm>(initialForm);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ======================================
  // PHOTO PREVIEW CLEANUP
  // ======================================

  useEffect(() => {
    return () => {
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  // ======================================
  // HANDLE INPUT CHANGES
  // ======================================

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
  };

  // ======================================
  // PROFILE PHOTO
  // ======================================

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

    if (!form.role) {
      return "Please select account role.";
    }

    if (!form.collegeName.trim()) {
      return "Please enter college name.";
    }

    if (!form.degree) {
      return "Please select degree.";
    }

    if (!form.department) {
      return "Please select department.";
    }

    if (!form.currentYear) {
      return "Please select current year.";
    }

    if (!form.internId.trim()) {
      return "Please enter Intern ID.";
    }

    if (!form.joiningDate) {
      return "Please select joining date.";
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
      formData.append("role", form.role);

      // ACADEMIC DETAILS
      formData.append("collegeName", form.collegeName.trim());
      formData.append("degree", form.degree);
      formData.append("department", form.department);
      formData.append("currentYear", form.currentYear);

      if (form.collegeEmail.trim()) {
        formData.append("collegeEmail", form.collegeEmail.trim());
      }

      // INTERNSHIP DETAILS
      formData.append("internId", form.internId.trim());
      formData.append("joiningDate", form.joiningDate);
      formData.append("internshipRole", form.internshipRole);
      formData.append("duration", form.duration);
      formData.append("status", form.status);

      if (form.endDate) {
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
      const res = await axios.post(`${BASE_URL}/add-intern`, formData, {
        withCredentials: true,
      });

      if (res.data?.success) {
        toast.success(res.data.message || "Intern added successfully!");

        setForm(initialForm);
        setPhotoPreview(null);

        setTimeout(() => {
          navigate("/manage-interns");
        }, 1200);
      } else {
        const message = res.data?.message || "Failed to add intern.";

        setError(message);
        toast.error(message);
      }
    } catch (error: unknown) {
      console.error("ADD INTERN ERROR:", error);

      let message = "Unable to add intern. Please try again.";

      if (axios.isAxiosError(error)) {
        message =
          error.response?.data?.message ||
          "Unable to add intern. Please try again.";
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

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#1B1934] ">
      <div className="max-w-[1500px] mx-auto">
        {/* TOP HEADER */}
        <div className="flex items-center justify-between mb-5">
          <button
            type="button"
            onClick={handleCancel}
            disabled={isSubmitting}
            className="flex items-center gap-2 text-[#777482] hover:text-[#FF5F2E] transition font-medium disabled:opacity-50"
          >
            <ArrowLeft size={19} />
            <span className="text-sm">Back to Manage Interns</span>
          </button>
        </div>

        {/* PAGE BANNER */}
        <div className="relative overflow-hidden rounded-2xl bg-[#1B1934] p-5 md:p-7 mb-6 shadow-[0_8px_25px_rgba(27,25,52,0.12)]">
          <div className="absolute -right-5 -top-10 w-56 h-56 rounded-full border-[30px] border-white/5" />
          <div className="absolute right-28 -bottom-20 w-48 h-48 rounded-full bg-[#FF5F2E]/10 blur-2xl" />

          <div className="relative flex items-center gap-4">
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl border border-white/15 bg-white/10 flex items-center justify-center">
              <UsersRound size={34} className="text-[#FF805A]" />
            </div>

            <div>
              <p className="text-[#FF805A] text-xs font-bold uppercase tracking-[2px] mb-1">
                A² Technologies
              </p>

              <h1 className="text-2xl md:text-3xl font-bold text-white">
                Add Intern
              </h1>

              <p className="text-[#C9C6D8] text-xs md:text-sm mt-1">
                Register a new intern to the portal
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            {/* PERSONAL DETAILS */}
            <div className="rounded-2xl border border-[#EAE6DE] bg-white p-5 md:p-6 shadow-[0_4px_20px_rgba(27,25,52,0.04)]">
              <SectionHeading icon={UserRound} title="Personal Details" />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <FieldLabel title="Full Name" required />
                  <div className="relative">
                    <UserRound
                      className="absolute left-3 top-3 text-[#858291]"
                      size={17}
                    />
                    <input
                      name="fullName"
                      value={form.fullName}
                      onChange={handleChange}
                      placeholder="Enter full name"
                      className={`${inputClass} pl-10`}
                      required
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel title="Email Address" required />
                  <div className="relative">
                    <Mail
                      className="absolute left-3 top-3 text-[#858291]"
                      size={17}
                    />
                    <input
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="Enter email address"
                      className={`${inputClass} pl-10`}
                      required
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel title="Phone Number" required />
                  <div className="relative">
                    <Phone
                      className="absolute left-3 top-3 text-[#858291]"
                      size={17}
                    />
                    <input
                      name="phone"
                      type="tel"
                      maxLength={10}
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="Enter 10-digit phone number"
                      className={`${inputClass} pl-10`}
                      required
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel title="Account Role" required />
                  <select
                    name="role"
                    value={form.role}
                    onChange={handleChange}
                    className={selectClass}
                    required
                  >
                    <option value="intern">Intern</option>
                    <option value="employee">employee</option>
                    <option value="hr">HR</option>
                  </select>
                </div>
              </div>
            </div>

            {/* ACADEMIC DETAILS */}
            <div className="rounded-2xl border border-[#EAE6DE] bg-white p-5 md:p-6 shadow-[0_4px_20px_rgba(27,25,52,0.04)]">
              <SectionHeading icon={GraduationCap} title="Academic Details" />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <FieldLabel title="College Name" required />
                  <div className="relative">
                    <Building2
                      className="absolute left-3 top-3 text-[#858291]"
                      size={17}
                    />
                    <input
                      name="collegeName"
                      value={form.collegeName}
                      onChange={handleChange}
                      placeholder="Enter college name"
                      className={`${inputClass} pl-10`}
                      required
                    />
                  </div>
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
                    <option value="B.E">B.E</option>
                    <option value="B.Tech">B.Tech</option>
                    <option value="B.Sc">B.Sc</option>
                    <option value="BCA">BCA</option>
                    <option value="M.E">M.E</option>
                    <option value="M.Tech">M.Tech</option>
                    <option value="MCA">MCA</option>
                  </select>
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
                    <option value="CSE">Computer Science</option>
                    <option value="IT">Information Technology</option>
                    <option value="ECE">Electronics</option>
                    <option value="EEE">Electrical</option>
                    <option value="MECH">Mechanical</option>
                    <option value="AI&DS">AI & Data Science</option>
                  </select>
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
                  <FieldLabel
                    title={form.role == "intern" ? "Intern ID" : "Employee ID"}
                    required
                  />
                  <div className="relative">
                    <IdCard
                      className="absolute left-3 top-3 text-[#858291]"
                      size={17}
                    />
                    <input
                      name="internId"
                      value={form.internId}
                      onChange={handleChange}
                      placeholder="Enter intern ID"
                      className={`${inputClass} pl-10`}
                      required
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel title="Joining Date" required />
                  <div className="relative">
                    <CalendarDays
                      className="absolute left-3 top-3 text-[#858291]"
                      size={17}
                    />
                    <input
                      name="joiningDate"
                      type="date"
                      value={form.joiningDate}
                      onChange={handleChange}
                      className={`${inputClass} pl-10`}
                      required
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel
                    title={
                      form.role === "intern"
                        ? "Internship Role"
                        : "Employee Role"
                    }
                    required
                  />
                  <select
                    name="internshipRole"
                    value={form.internshipRole}
                    onChange={handleChange}
                    className={selectClass}
                    required
                  >
                    <option value="">Select internship role</option>
                    <option value="Full Stack Developer">
                      Full Stack Developer
                    </option>
                    <option value="Frontend Developer">
                      Frontend Developer
                    </option>
                    <option value="Backend Developer">Backend Developer</option>
                    <option value="AI Full Stack Developer">
                      AI Full Stack Developer
                    </option>
                    <option value="Data Analyst">Data Analyst</option>
                    <option value="UI/UX Designer">UI/UX Designer</option>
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
                    <option>Select duration</option>
                    {form.role === "employee" && (
                      <option value="full-time employee">
                        full-time employee
                      </option>
                    )}

                    {form.role === "intern" && (
                      <option value="full-time intern">full-time intern</option>
                    )}
                    {form.role === "intern" && (
                      <option value="45 Days Internship">
                        45 Days Internship
                      </option>
                    )}
                    {form.role === "intern" && (
                      <option value="15 Days Internship">
                        15 Days Internship
                      </option>
                    )}
                    {form.role === "intern" && (
                      <option value="4 Days Internship">
                        4 Days Internship
                      </option>
                    )}
                  </select>
                </div>

                <div>
                  <FieldLabel title="End Date (Optional)" />
                  <div className="relative">
                    <CalendarDays
                      className="absolute left-3 top-3 text-[#858291]"
                      size={17}
                    />
                    <input
                      name="endDate"
                      type="date"
                      min={form.joiningDate || undefined}
                      value={form.endDate}
                      onChange={handleChange}
                      className={`${inputClass} pl-10`}
                    />
                  </div>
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
              className="btn bg-white border border-[#DCD7CE] text-[#555267] hover:bg-[#F6F3EC] hover:border-[#1B1934] rounded-xl px-7"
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
                  Adding Intern...
                </>
              ) : (
                <>
                  <Check size={19} />
                  Add Intern
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
