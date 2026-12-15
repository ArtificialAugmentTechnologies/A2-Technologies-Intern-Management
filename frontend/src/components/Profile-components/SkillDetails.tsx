import { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";

import {
  Pencil,
  Lock,
  X,
  Plus,
  Code2,
  Layers3,
  Database,
  Wrench,
  Users,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

import type { RootState, AppDispatch } from "../store/store";
import { updateUser } from "../store/userSlice";
import BASE_URL from "../constant";

interface SkillsData {
  programmingLanguages: string[];
  frameworks: string[];
  databases: string[];
  toolsAndTechnologies: string[];
  softSkills: string[];
}

type SkillCategory = keyof SkillsData;

const initialData: SkillsData = {
  programmingLanguages: [],
  frameworks: [],
  databases: [],
  toolsAndTechnologies: [],
  softSkills: [],
};

const categories: {
  key: SkillCategory;
  title: string;
  description: string;
  icon: React.ElementType;
}[] = [
  {
    key: "programmingLanguages",
    title: "Programming Languages",
    description: "Languages you use to write code",
    icon: Code2,
  },
  {
    key: "frameworks",
    title: "Frameworks & Libraries",
    description: "Frameworks and libraries you work with",
    icon: Layers3,
  },
  {
    key: "databases",
    title: "Databases",
    description: "Database technologies and storage",
    icon: Database,
  },
  {
    key: "toolsAndTechnologies",
    title: "Tools & Technologies",
    description: "Development tools and platforms",
    icon: Wrench,
  },
  {
    key: "softSkills",
    title: "Soft Skills",
    description: "Your professional and interpersonal skills",
    icon: Users,
  },
];

export default function SkillsDetails() {
  const dispatch = useDispatch<AppDispatch>();

  const user = useSelector((state: RootState) => state.user.user);

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState<SkillsData>(initialData);
  const [savedData, setSavedData] = useState<SkillsData>(initialData);

  const [newSkills, setNewSkills] = useState<Record<SkillCategory, string>>({
    programmingLanguages: "",
    frameworks: "",
    databases: "",
    toolsAndTechnologies: "",
    softSkills: "",
  });

  // REDUX -> LOCAL STATE

  useEffect(() => {
    if (!user || isEditing) return;

    const data: SkillsData = {
      programmingLanguages: user.skills?.programmingLanguages || [],
      frameworks: user.skills?.frameworks || [],
      databases: user.skills?.databases || [],
      toolsAndTechnologies: user.skills?.toolsAndTechnologies || [],
      softSkills: user.skills?.softSkills || [],
    };

    setFormData(data);
    setSavedData(data);
  }, [user, isEditing]);

  // ADD SKILL

  const handleAddSkill = (category: SkillCategory) => {
    const skill = newSkills[category].trim();

    if (!skill) return;

    const alreadyExists = formData[category].some(
      (item) => item.toLowerCase() === skill.toLowerCase(),
    );

    if (alreadyExists) {
      toast.error("This skill already exists!");
      return;
    }

    setFormData((prev) => ({
      ...prev,
      [category]: [...prev[category], skill],
    }));

    setNewSkills((prev) => ({
      ...prev,
      [category]: "",
    }));
  };

  // REMOVE SKILL

  const handleRemoveSkill = (category: SkillCategory, skillIndex: number) => {
    setFormData((prev) => ({
      ...prev,
      [category]: prev[category].filter((_, index) => index !== skillIndex),
    }));
  };

  // CANCEL EDITING

  const handleCancel = () => {
    setFormData({
      programmingLanguages: [...savedData.programmingLanguages],
      frameworks: [...savedData.frameworks],
      databases: [...savedData.databases],
      toolsAndTechnologies: [...savedData.toolsAndTechnologies],
      softSkills: [...savedData.softSkills],
    });

    setNewSkills({
      programmingLanguages: "",
      frameworks: "",
      databases: "",
      toolsAndTechnologies: "",
      softSkills: "",
    });

    setIsEditing(false);
  };

  // SAVE SKILLS

  const handleSave = async () => {
    try {
      setLoading(true);

      const response = await axios.put(BASE_URL + "/profile/skills", formData, {
        withCredentials: true,
      });

      dispatch(updateUser(response.data.data));

      setSavedData({
        programmingLanguages: [...formData.programmingLanguages],
        frameworks: [...formData.frameworks],
        databases: [...formData.databases],
        toolsAndTechnologies: [...formData.toolsAndTechnologies],
        softSkills: [...formData.softSkills],
      });

      setIsEditing(false);

      toast.success("Skills updated successfully!");
    } catch (error) {
      console.error("Skills update failed:", error);

      if (axios.isAxiosError(error)) {
        toast.error(error.response?.data?.message || "Unable to update skills!");
      } else {
        toast.error("Something went wrong!");
      }
    } finally {
      setLoading(false);
    }
  };

  // EDIT / LOCK TOGGLE

  const handleEditToggle = () => {
    if (isEditing) {
      handleCancel();
    } else {
      setIsEditing(true);
    }
  };

  // TOTAL SKILLS

  const totalSkills = Object.values(formData).reduce(
    (total, skills) => total + skills.length,
    0,
  );

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-[#EAE6DE] bg-white shadow-[0_4px_20px_rgba(27,25,52,0.05)]">
      {/* BACKGROUND DECORATION */}

      <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#FF5F2E]/[0.035] blur-[90px]" />

      <div className="pointer-events-none absolute -bottom-32 left-1/4 h-64 w-64 rounded-full bg-[#1B1934]/[0.035] blur-[90px]" />

      {/* HEADER */}

      <div className="relative flex flex-col gap-4 border-b border-[#EAE6DE] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          {/* HEADER ICON - ORANGE */}

          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1B1934] text-white shadow-[0_4px_12px_rgba(255,95,46,0.18)]">
            <Sparkles size={21} />
          </div>

          <div>
            <h2 className="text-base font-extrabold text-[#1B1934]">
              Skills & Technologies
            </h2>

            <p className="mt-1 text-[11px] text-[#5F5C72]">
              Manage your technical and professional skills.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-[#FF5F2E]/15 bg-[#FFF1EB] px-4 py-2">
            <p className="text-[10px] font-semibold text-[#5F5C72]">
              Total Skills
            </p>

            <p className="mt-0.5 text-sm font-extrabold text-[#FF5F2E]">
              {totalSkills}
            </p>
          </div>

          <button
            type="button"
            onClick={handleEditToggle}
            disabled={loading}
            title={isEditing ? "Lock details" : "Edit details"}
            className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-300 disabled:opacity-50 ${
              isEditing
                ? "border-[#1B1934] bg-[#1B1934] text-white hover:bg-[#2E2B4A]"
                : "border-[#FF5F2E]/20 bg-[#FFF1EB] text-[#FF5F2E] hover:border-[#FF5F2E]/50 hover:bg-[#FFE7DC]"
            }`}
          >
            {isEditing ? <Lock size={15} /> : <Pencil size={15} />}
          </button>
        </div>
      </div>

      {/* SKILLS CONTENT */}

      <div className="relative space-y-4 p-5 sm:p-6">
        {categories.map((category) => {
          const Icon = category.icon;
          const skills = formData[category.key];

          return (
            <div
              key={category.key}
              className="group rounded-2xl border border-[#EAE6DE] bg-white p-4 transition-all duration-300 hover:border-[#1B1934]/20 hover:shadow-[0_5px_18px_rgba(27,25,52,0.05)] sm:p-5"
            >
              {/* CATEGORY HEADER */}

              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  {/* CATEGORY ICON - NAVY */}

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1B1934] text-white shadow-[0_3px_10px_rgba(27,25,52,0.15)] transition-transform duration-300 group-hover:scale-105">
                    <Icon size={18} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#1B1934]">
                      {category.title}
                    </h3>

                    <p className="mt-1 text-[10px] text-[#5F5C72]">
                      {category.description}
                    </p>
                  </div>
                </div>

                <span className="shrink-0 rounded-lg border border-[#EAE6DE] bg-[#F6F3EC] px-2.5 py-1 text-[10px] font-bold text-[#1B1934]">
                  {skills.length} Skills
                </span>
              </div>

              {/* SKILL CHIPS */}

              <div className="flex min-h-10 flex-wrap gap-2">
                {skills.map((skill, skillIndex) => (
                  <span
                    key={`${skill}-${skillIndex}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#1B1934]/10 bg-[#F0EFF4] px-3 py-2 text-xs font-semibold text-[#1B1934] transition-all hover:border-[#1B1934]/25"
                  >
                    <CheckCircle2
                      size={12}
                      className="shrink-0 text-[#1B1934]"
                    />

                    {skill}

                    {isEditing && (
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() =>
                          handleRemoveSkill(category.key, skillIndex)
                        }
                        className="ml-1 text-[#5F5C72] transition hover:text-red-500 disabled:opacity-40"
                        title="Remove skill"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </span>
                ))}

                {skills.length === 0 && (
                  <div className="flex w-full items-center justify-center rounded-xl border border-dashed border-[#DEDAD1] bg-[#F6F3EC]/50 py-5">
                    <p className="text-xs font-medium text-[#5F5C72]">
                      No skills added yet
                    </p>
                  </div>
                )}
              </div>

              {/* ADD SKILL */}

              {isEditing && (
                <div className="mt-4 border-t border-[#EAE6DE] pt-4">
                  <label className="mb-2 block text-[11px] font-bold text-[#5F5C72]">
                    Add New Skill
                  </label>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newSkills[category.key]}
                      disabled={loading}
                      onChange={(e) =>
                        setNewSkills((prev) => ({
                          ...prev,
                          [category.key]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddSkill(category.key);
                        }
                      }}
                      placeholder={`Enter ${category.title.toLowerCase()}...`}
                      className="h-11 min-w-0 flex-1 rounded-xl border border-[#E8E5DE] bg-[#F6F3EC]/70 px-4 text-xs font-medium text-[#1B1934] outline-none transition-all placeholder:text-[#5F5C72]/70 focus:border-[#1B1934]/40 focus:bg-white focus:ring-2 focus:ring-[#1B1934]/10 disabled:opacity-50"
                    />

                    {/* ADD BUTTON - NAVY */}

                    <button
                      type="button"
                      disabled={loading || !newSkills[category.key].trim()}
                      onClick={() => handleAddSkill(category.key)}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1B1934] text-white shadow-[0_3px_10px_rgba(27,25,52,0.15)] transition-all hover:-translate-y-0.5 hover:bg-[#2E2B4A] disabled:cursor-not-allowed disabled:opacity-40"
                      title="Add skill"
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* EDIT MODE INFO */}

      {isEditing && (
        <div className="relative mx-5 mb-5 flex items-start gap-3 rounded-xl border border-[#1B1934]/10 bg-[#F0EFF4] p-4 sm:mx-6">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1B1934] text-white">
            <Sparkles size={15} />
          </div>

          <p className="text-xs leading-5 text-[#5F5C72]">
            Add or remove skills from each category. Your changes will be saved
            to your profile once you click Save Changes.
          </p>
        </div>
      )}

      {/* ACTION BUTTONS */}

      {isEditing && (
        <div className="relative flex flex-col-reverse gap-3 border-t border-[#EAE6DE] px-5 py-5 sm:flex-row sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={handleCancel}
            disabled={loading}
            className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#E5E2DB] bg-white px-6 text-xs font-bold text-[#5F5C72] transition-all hover:bg-[#F6F3EC] disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSave}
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

      {/* FOOTER */}

      {!isEditing && (
        <div className="relative flex items-center gap-3 border-t border-[#EAE6DE] px-5 py-4 sm:px-6">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1B1934] text-white">
            <Lock size={12} />
          </div>

          <p className="text-[11px] font-medium text-[#5F5C72]">
            Your skills are displayed on your professional profile.
          </p>
        </div>
      )}
    </div>
  );
}
