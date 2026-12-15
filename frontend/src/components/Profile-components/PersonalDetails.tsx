import { useEffect, useRef, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";

import {
  Pencil,
  Upload,
  Lock,
  UserRound,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  IdCard,
  Camera,
  ShieldCheck,
  Save,
  X,
} from "lucide-react";

import type { RootState, AppDispatch } from "../store/store";
import { updateUser } from "../store/userSlice";
import BASE_URL from "../constant";
import ProfilePhoto from "../ProfilePhoto";

interface PersonalForm {
  fullName: string;
  internId: string;
  dob: string;
  gender: string;
  phone: string;
  email: string;
  address: string;
}

const emptyForm: PersonalForm = {
  fullName: "",
  internId: "",
  dob: "",
  gender: "",
  phone: "",
  email: "",
  address: "",
};

// NAVY + LIGHT BLUE THEME

const inputClass =
  "w-full rounded-xl border border-[#1B1934]/15 bg-[#F0EFF4] px-4 py-3 text-xs font-medium text-[#1B1934] outline-none placeholder:text-[#5F5C72] transition-all duration-300 focus:border-[#1B1934] focus:bg-white focus:ring-2 focus:ring-[#1B1934]/10 disabled:cursor-not-allowed disabled:bg-[#F0EFF4] disabled:text-[#5F5C72]";

const labelClass =
  "mb-2 flex items-center gap-2 text-[11px] font-bold text-[#5F5C72]";

// Must stay outside PersonalDetails: a component defined inside it would be
// rebuilt on every key press and the input would lose the cursor.
const FormField = ({
  label,
  name,
  icon: Icon,
  type = "text",
  placeholder,
  value,
  onChange,
  disabled,
}: {
  label: string;
  name: keyof PersonalForm;
  icon: React.ElementType;
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  disabled: boolean;
}) => (
  <label className="group block min-w-0">
    <span className={labelClass}>
      <Icon size={14} className="text-[#1B1934]" />
      {label}
    </span>

    <span className="relative block">
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        disabled={disabled}
        placeholder={placeholder}
        className={`${inputClass} ${name === "internId" ? "pr-10" : ""}`}
      />

      {name === "internId" && (
        <Lock
          size={13}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-[#1B1934]/50"
        />
      )}
    </span>
  </label>
);

const PersonalDetails = () => {
  const dispatch = useDispatch<AppDispatch>();

  const user = useSelector((state: RootState) => state.user.user);

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState<PersonalForm>(emptyForm);
  const [savedData, setSavedData] = useState<PersonalForm>(emptyForm);

  const [photo, setPhoto] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // REDUX DATA -> LOCAL FORM DATA

  useEffect(() => {
    if (!user || isEditing) return;

    const personal = user.personalDetails || {};

    const data: PersonalForm = {
      fullName: user.fullName || "",
      internId: personal.internId || "",
      dob: personal.dateOfBirth
        ? new Date(personal.dateOfBirth).toISOString().split("T")[0]
        : "",
      gender: personal.gender || "",
      phone: personal.phone || "",
      // Until a personal email is saved, suggest the login email.
      email: personal.personalEmail || user.email || "",
      address: personal.address || "",
    };

    setFormData(data);
    setSavedData(data);
    setPhoto(personal.profilePhoto || null);
  }, [user, isEditing]);

  // CLEANUP PHOTO PREVIEW URL

  useEffect(() => {
    return () => {
      if (photo?.startsWith("blob:")) {
        URL.revokeObjectURL(photo);
      }
    };
  }, [photo]);

  // HANDLE INPUT CHANGES

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // PHOTO PREVIEW

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Please select a JPG, PNG or WEBP image!");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Please select an image smaller than 5MB!");
      e.target.value = "";
      return;
    }

    setPhoto(URL.createObjectURL(file));
    setPhotoFile(file);
  };

  const clearPhotoFile = () => {
    setPhotoFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // CANCEL EDITING

  const handleCancel = () => {
    setFormData(savedData);
    setPhoto(user?.personalDetails?.profilePhoto || null);
    setIsEditing(false);
    clearPhotoFile();
  };

  // SAVE PERSONAL DETAILS

  const handleSave = async () => {
    try {
      setLoading(true);

      const body = new FormData();
      body.append("fullName", formData.fullName);
      body.append("dateOfBirth", formData.dob);
      body.append("gender", formData.gender);
      body.append("phone", formData.phone);
      body.append("personalEmail", formData.email);
      body.append("address", formData.address);
      if (photoFile) body.append("profilePhoto", photoFile);

      const response = await axios.put(
        BASE_URL + "/profile/personal-details",
        body,
        {
          withCredentials: true,
        },
      );

      dispatch(updateUser(response.data.data));

      setSavedData(formData);
      setIsEditing(false);
      clearPhotoFile();

      toast.success("Personal details updated successfully!");
    } catch (error) {
      console.error("Personal details update failed:", error);

      if (axios.isAxiosError(error)) {
        toast.error(
          error.response?.data?.message || "Unable to update personal details!",
        );
      } else {
        toast.error("Something went wrong!");
      }
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="flex min-h-60 flex-col items-center justify-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#1B1934]/20 border-t-[#1B1934]" />

        <p className="text-sm font-medium text-[#5F5C72]">
          Loading personal details...
        </p>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#1B1934]/[0.08] bg-white p-5 shadow-[0_8px_30px_rgba(27,25,52,0.04)] sm:p-7">
      {/* BACKGROUND DECORATION */}

      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#1B1934]/[0.045] blur-[90px]" />

      <div className="pointer-events-none absolute -bottom-32 left-1/4 h-64 w-64 rounded-full bg-[#F0EFF4] blur-[90px]" />

      <div className="relative">
        {/* HEADER */}

        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* ORANGE HEADER ICON - ONLY ORANGE */}

            <div className="flex h-11 w-11 items-center justify-center rounded-xl border bg-[#1B1934]  text-white ">
              <UserRound className="" size={20} />
            </div>

            <div>
              <h2 className="text-base font-extrabold text-[#1B1934]">
                Personal Information
              </h2>

              <p className="mt-1 text-[11px] text-[#5F5C72]">
                Manage your personal details and profile.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => (isEditing ? handleCancel() : setIsEditing(true))}
            disabled={loading}
            className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition-all duration-300 ${
              isEditing
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                : "border-[#1B1934]/20 bg-[#F0EFF4] text-[#1B1934] hover:border-[#1B1934]/40 hover:bg-[#F0EFF4]"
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
                Edit Profile
              </>
            )}
          </button>
        </div>

        {/* PROFILE PHOTO SECTION */}

        <div className="mb-7 rounded-2xl border border-[#1B1934]/10 bg-gradient-to-r from-[#F0EFF4] to-[#F6F3EC] p-5">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            {/* AVATAR */}

            <div className="relative mx-auto shrink-0 sm:mx-0">
              <div className="h-24 w-24 rounded-full bg-gradient-to-br from-[#1B1934] via-[#2E2B4A] to-[#C9C6D8] p-[3px] shadow-[0_0_25px_rgba(27,25,52,0.16)]">
                <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-4 border-white bg-[#1B1934] text-3xl font-extrabold text-white">
                  <ProfilePhoto
                    src={photo}
                    alt="Profile"
                    className="h-full w-full object-cover"
                    fallback={
                      formData.fullName?.charAt(0)?.toUpperCase() || "U"
                    }
                  />
                </div>
              </div>

              {/* NAVY CAMERA ICON */}

              <div className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-white bg-[#1B1934] text-white">
                <Camera size={14} />
              </div>
            </div>

            {/* PHOTO INFORMATION */}

            <div className="min-w-0 flex-1 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <h3 className="text-sm font-extrabold text-[#1B1934]">
                  Profile Photo
                </h3>

                <span className="rounded-full border border-[#1B1934]/10 bg-white/70 px-2 py-1 text-[9px] font-bold text-[#1B1934]">
                  Personal Profile
                </span>
              </div>

              <p className="mt-1 text-[11px] text-[#5F5C72]">
                Upload a professional picture for your profile.
              </p>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                ref={fileInputRef}
                onChange={handlePhotoChange}
                className="hidden"
              />

              {/* NAVY UPLOAD BUTTON */}

              <button
                type="button"
                disabled={!isEditing}
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-[#1B1934]/20 bg-[#1B1934] px-4 py-2.5 text-xs font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-[#2E2B4A] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Upload size={14} />
                Upload Photo
              </button>

              <p className="mt-2 text-[10px] text-[#5F5C72]">
                JPG, PNG or WEBP · Maximum 5MB
              </p>
            </div>

            {/* SECURITY */}

            <div className="hidden shrink-0 text-right sm:block">
              <ShieldCheck size={27} className="ml-auto text-[#1B1934]/70" />

              <p className="mt-2 text-[10px] font-medium text-[#5F5C72]">
                Secure Profile
              </p>
            </div>
          </div>
        </div>

        {/* PERSONAL DETAILS SECTION */}

        <div className="mb-5 flex items-center gap-2">
          {/* ORANGE ACCENT */}

          <span className="h-4 w-1 rounded-full bg-[#FF5F2E]" />

          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#1B1934]">
            Basic Information
          </h3>

          <div className="h-px flex-1 bg-[#1B1934]/10" />
        </div>

        {/* FORM */}

        <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
          {/* FULL NAME */}

          <FormField
            label="Full Name"
            name="fullName"
            icon={UserRound}
            value={formData.fullName}
            onChange={handleChange}
            disabled={!isEditing}
            placeholder="Enter your full name"
          />

          {/* INTERN ID */}

          {user.role === "intern" && (
            <FormField
              label="Intern ID"
              name="internId"
              icon={IdCard}
              value={formData.internId}
              onChange={handleChange}
              disabled
            />
          )}

          {/* DATE OF BIRTH */}

          <FormField
            label="Date of Birth"
            name="dob"
            icon={CalendarDays}
            type="date"
            value={formData.dob}
            onChange={handleChange}
            disabled={!isEditing}
          />

          {/* GENDER */}

          <div>
            <label className={labelClass}>
              <UserRound size={14} className="text-[#1B1934]" />
              Gender
            </label>

            <select
              name="gender"
              value={formData.gender}
              onChange={handleChange}
              disabled={!isEditing}
              className={inputClass}
            >
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* PHONE */}

          <FormField
            label="Phone Number"
            name="phone"
            icon={Phone}
            type="tel"
            value={formData.phone}
            onChange={handleChange}
            disabled={!isEditing}
            placeholder="Enter phone number"
          />

          {/* EMAIL */}

          <FormField
            label="Personal Email"
            name="email"
            icon={Mail}
            type="email"
            value={formData.email}
            onChange={handleChange}
            disabled={!isEditing}
            placeholder="Enter personal email"
          />

          {/* ADDRESS */}

          <div className="sm:col-span-2">
            <label className={labelClass}>
              <MapPin size={14} className="text-[#1B1934]" />
              Address
            </label>

            <textarea
              name="address"
              value={formData.address}
              onChange={handleChange}
              disabled={!isEditing}
              placeholder="Enter your complete address"
              rows={4}
              className={`${inputClass} resize-y`}
            />
          </div>
        </div>

        {/* EDIT MODE INDICATOR */}

        {!isEditing && (
          <div className="mt-6 flex items-center gap-2 rounded-xl border border-[#1B1934]/[0.07] bg-[#F0EFF4] px-4 py-3">
            <Lock size={14} className="shrink-0 text-[#1B1934]" />

            <p className="text-[11px] text-[#5F5C72]">
              Your profile is currently in read-only mode. Click Edit Profile to
              make changes.
            </p>
          </div>
        )}

        {/* ACTION BUTTONS */}

        {isEditing && (
          <div className="mt-7 flex flex-wrap justify-end gap-3 border-t border-[#1B1934]/[0.08] pt-6">
            {/* CANCEL */}

            <button
              type="button"
              onClick={handleCancel}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-[#1B1934]/10 bg-white px-5 py-2.5 text-xs font-bold text-[#5F5C72] transition-all hover:bg-[#F0EFF4] disabled:opacity-40"
            >
              <X size={14} />
              Cancel
            </button>

            {/* SAVE */}

            <button
              type="button"
              onClick={handleSave}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl bg-[#1B1934] px-6 py-2.5 text-xs font-bold text-white shadow-[0_5px_18px_rgba(27,25,52,0.18)] transition-all hover:-translate-y-0.5 hover:bg-[#2E2B4A] hover:shadow-[0_8px_22px_rgba(27,25,52,0.25)] disabled:cursor-not-allowed disabled:opacity-50"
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
      </div>
    </div>
  );
};

export default PersonalDetails;
