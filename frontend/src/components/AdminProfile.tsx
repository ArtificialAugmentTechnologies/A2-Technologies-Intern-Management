import { useEffect, useRef, useState, type FormEvent } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { useDispatch } from "react-redux";
import {
  Camera,
  Mail,
  MapPin,
  Moon,
  Pencil,
  Phone,
  ShieldCheck,
  Sun,
  UserRound,
} from "lucide-react";
import { updateUser } from "./store/userSlice";
import BASE_URL from "./constant";
import ProfilePhoto from "./ProfilePhoto";
import A2Text from "./A2Text";
import { shrinkPhoto } from "./shrinkPhoto";
import { setTheme, useTheme } from "./theme";

interface AdminUser {
  fullName?: string;
  email?: string;
  role?: string;
  isActive?: boolean;
  personalDetails?: {
    phone?: string | null;
    address?: string | null;
    profilePhoto?: string | null;
  } | null;
}

const card = "rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-7";
const input =
  "w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-[#FF5F2E] focus:ring-2 focus:ring-[#FF5F2E]/10 disabled:cursor-not-allowed disabled:opacity-60";

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
] as const;

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

const AdminProfile = ({ user }: { user: AdminUser }) => {
  const dispatch = useDispatch();
  const theme = useTheme();

  const name = user.fullName || "Admin";
  const email = user.email || "";
  const phone = user.personalDetails?.phone || "";
  const location = user.personalDetails?.address || "";
  const role = user.role === "hr" ? "HR" : "Admin";

  // null = not editing
  const [form, setForm] = useState<{
    name: string;
    phone: string;
    location: string;
  } | null>(null);
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  // Free the preview when it is replaced or the page closes.
  useEffect(() => {
    if (!photo) return;
    return () => URL.revokeObjectURL(photo.url);
  }, [photo]);

  const initials = name
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const startEditing = () => setForm({ name, phone, location });

  const stopEditing = () => {
    setForm(null);
    setPhoto(null);
  };

  const choosePhoto = (file?: File) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Please select a JPG, PNG or WEBP image.");
      return;
    }
    if (file.size > MAX_PHOTO_SIZE) {
      toast.error("Please select an image smaller than 5 MB.");
      return;
    }
    setPhoto({ file, url: URL.createObjectURL(file) });
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;

    if (!form.name.trim()) {
      toast.error("Name cannot be empty.");
      return;
    }
    if (form.phone.trim() && !/^\+?[\d\s-]{10,15}$/.test(form.phone.trim())) {
      toast.error("Please enter a valid phone number.");
      return;
    }

    setSaving(true);
    try {
      const body = new FormData();
      body.append("fullName", form.name);
      body.append("phone", form.phone);
      body.append("address", form.location);
      if (photo) body.append("profilePhoto", await shrinkPhoto(photo.file));

      const res = await axios.put(`${BASE_URL}/profile/personal-details`, body, {
        withCredentials: true,
      });
      dispatch(updateUser(res.data.data));
      stopEditing();
      toast.success("Profile updated.");
    } catch (error) {
      toast.error(
        (axios.isAxiosError(error) && error.response?.data?.message) ||
          "Unable to update the profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  const details = [
    { label: "Name", value: name, icon: UserRound },
    { label: "Email ID", value: email, icon: Mail },
    { label: "Phone Number", value: phone, icon: Phone },
    { label: "Location", value: location, icon: MapPin },
  ];

  return (
    <div className="mx-auto max-w-[1100px] space-y-6 text-ink">
      <form onSubmit={save} className={card}>
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          {/* PROFILE PICTURE */}
          <div className="relative shrink-0">
            <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-full bg-navy text-4xl font-bold text-white">
              <ProfilePhoto
                src={photo?.url ?? user.personalDetails?.profilePhoto}
                alt={name}
                className="h-full w-full object-cover"
                fallback={initials}
              />
            </div>
            {form && (
              <button
                type="button"
                aria-label="Change profile picture"
                title="Change profile picture"
                disabled={saving}
                onClick={() => fileInput.current?.click()}
                className="absolute bottom-0 right-0 flex h-10 w-10 items-center justify-center rounded-full bg-[#FF5F2E] text-white transition hover:bg-[#E94F22]"
              >
                <Camera size={18} />
              </button>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Profile picture file"
              className="hidden"
              onChange={(e) => {
                choosePhoto(e.target.files?.[0]);
                e.target.value = ""; // the same file can be chosen again
              }}
            />
          </div>

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <h1 className="break-words text-2xl font-bold sm:text-3xl">
              <A2Text text={name} />
            </h1>
            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              <span className="inline-flex items-center gap-2 rounded-full bg-blue-100 px-4 py-1.5 text-xs font-semibold text-blue-700">
                <ShieldCheck size={14} />
                {role}
              </span>
              <span
                className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
                  user.isActive
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {user.isActive ? "Active" : "Inactive"}
              </span>
            </div>
            {form && (
              <p className="mt-3 text-xs text-gray-500">
                Picture: JPG, PNG or WEBP, up to 5 MB
              </p>
            )}
          </div>

          {!form && (
            <button
              type="button"
              onClick={startEditing}
              className="flex items-center gap-2 rounded-xl bg-[#FF5F2E] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#E94F22]"
            >
              <Pencil size={16} />
              Edit Profile
            </button>
          )}
        </div>

        {/* DETAILS */}
        <div className="mt-7 grid gap-4 border-t border-line pt-7 sm:grid-cols-2">
          {form ? (
            <>
              <label className="block text-sm font-semibold">
                Name
                <input
                  value={form.name}
                  disabled={saving}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={`${input} mt-2`}
                />
              </label>
              <label className="block text-sm font-semibold">
                Email ID (used to sign in, cannot be changed)
                <input value={email} disabled className={`${input} mt-2`} />
              </label>
              <label className="block text-sm font-semibold">
                Phone Number
                <input
                  type="tel"
                  value={form.phone}
                  disabled={saving}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className={`${input} mt-2`}
                />
              </label>
              <label className="block text-sm font-semibold">
                Location
                <input
                  value={form.location}
                  disabled={saving}
                  onChange={(e) =>
                    setForm({ ...form, location: e.target.value })
                  }
                  className={`${input} mt-2`}
                />
              </label>
            </>
          ) : (
            details.map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="flex min-w-0 items-center gap-4 rounded-xl border border-line bg-surface p-4"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy text-white">
                  <Icon size={20} />
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-gray-500">{label}</p>
                  <p className="mt-0.5 text-sm wrap-anywhere font-semibold">
                    {value ? <A2Text text={value} /> : "Not provided"}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>

        {form && (
          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={stopEditing}
              className="rounded-xl border border-line bg-surface px-5 py-3 text-sm font-bold disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#FF5F2E] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#E94F22] disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        )}
      </form>

      {/* THEME */}
      <section className={card}>
        <h2 className="text-lg font-bold">Theme</h2>
        <p className="mt-1 text-sm text-gray-500">
          Choose how the portal looks in this browser.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {THEMES.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={theme === value}
              onClick={() => setTheme(value)}
              className={`flex items-center gap-4 rounded-xl border-2 bg-surface p-4 text-left text-sm font-bold transition ${
                theme === value
                  ? "border-[#FF5F2E]"
                  : "border-line hover:border-[#FF5F2E]/50"
              }`}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy text-white">
                <Icon size={20} />
              </span>
              <span className="flex-1">{label}</span>
              {theme === value && (
                <span className="text-xs text-orange-600">Selected</span>
              )}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};

export default AdminProfile;
