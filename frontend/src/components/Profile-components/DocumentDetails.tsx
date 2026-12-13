import { useRef, useState } from "react";
import {
  FileText,
  Upload,
  Download,
  Eye,
  Trash2,
  Pencil,
  Lock,
  FileImage,
  ShieldCheck,
  UserRound,
  GraduationCap,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  AlertCircle,
  FolderOpen,
  FileCheck2,
  X,
  CloudUpload,
} from "lucide-react";

type DocumentCategory = "Personal" | "Academic" | "Internship";

type DocumentItem = {
  id: number;
  name: string;
  category: DocumentCategory;
  file?: File;
  fileName: string;
  uploadedAt: string;
  status: "Uploaded" | "Pending" | "Verified" | "Rejected";
  url?: string;
};

const initialDocuments: DocumentItem[] = [
  {
    id: 1,
    name: "Aadhaar Card",
    category: "Personal",
    fileName: "aadhaar-card.pdf",
    uploadedAt: "05 Dec 2026",
    status: "Verified",
  },
  {
    id: 2,
    name: "College ID Card",
    category: "Personal",
    fileName: "college-id.jpg",
    uploadedAt: "05 Dec 2026",
    status: "Uploaded",
  },
  {
    id: 3,
    name: "10th Marksheet",
    category: "Academic",
    fileName: "10th-marksheet.pdf",
    uploadedAt: "05 Dec 2026",
    status: "Verified",
  },
  {
    id: 4,
    name: "12th Marksheet",
    category: "Academic",
    fileName: "12th-marksheet.pdf",
    uploadedAt: "05 Dec 2026",
    status: "Uploaded",
  },
  {
    id: 5,
    name: "Bonafide Certificate",
    category: "Academic",
    fileName: "bonafide.pdf",
    uploadedAt: "05 Dec 2026",
    status: "Pending",
  },
  {
    id: 6,
    name: "Resume / CV",
    category: "Internship",
    fileName: "resume.pdf",
    uploadedAt: "05 Dec 2026",
    status: "Verified",
  },
  {
    id: 7,
    name: "Internship Offer Letter",
    category: "Internship",
    fileName: "offer-letter.pdf",
    uploadedAt: "05 Dec 2026",
    status: "Uploaded",
  },
];

const categories: {
  name: DocumentCategory;
  icon: typeof UserRound;
  description: string;
}[] = [
  {
    name: "Personal",
    icon: UserRound,
    description: "Identity and personal documents",
  },
  {
    name: "Academic",
    icon: GraduationCap,
    description: "Educational certificates and marksheets",
  },
  {
    name: "Internship",
    icon: BriefcaseBusiness,
    description: "Internship-related documents",
  },
];

export default function DocumentsDetails() {
  const [isEditing, setIsEditing] = useState(false);

  const [activeCategory, setActiveCategory] =
    useState<DocumentCategory>("Personal");

  const [documents, setDocuments] = useState<DocumentItem[]>(initialDocuments);

  const [savedDocuments, setSavedDocuments] =
    useState<DocumentItem[]>(initialDocuments);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedDocument, setSelectedDocument] = useState("");

  const [isDragging, setIsDragging] = useState(false);

  const filteredDocuments = documents.filter(
    (doc) => doc.category === activeCategory,
  );

  const totalDocuments = documents.length;

  const verifiedCount = documents.filter(
    (doc) => doc.status === "Verified",
  ).length;

  const pendingCount = documents.filter(
    (doc) => doc.status === "Pending" || doc.status === "Uploaded",
  ).length;

  const rejectedCount = documents.filter(
    (doc) => doc.status === "Rejected",
  ).length;

  const documentOptions: Record<DocumentCategory, string[]> = {
    Personal: ["Aadhaar Card", "College ID Card", "Passport Size Photo"],
    Academic: [
      "10th Marksheet",
      "12th Marksheet",
      "Bonafide Certificate",
      "Semester Marksheet",
    ],
    Internship: [
      "Resume / CV",
      "Internship Offer Letter",
      "Course Completion Certificate",
      "Project Certificate",
      "Internship Completion Certificate",
    ],
  };

  const handleUpload = (file?: File) => {
    if (!file || !selectedDocument) return;

    const allowedTypes = ["application/pdf", "image/jpeg", "image/png"];

    if (!allowedTypes.includes(file.type)) {
      alert("Only PDF, JPG and PNG files are allowed.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("File size should be less than 5 MB.");
      return;
    }

    const newDocument: DocumentItem = {
      id: Date.now(),
      name: selectedDocument,
      category: activeCategory,
      file,
      fileName: file.name,
      uploadedAt: new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      status: "Uploaded",
      url: URL.createObjectURL(file),
    };

    setDocuments((prev) => [...prev, newDocument]);
    setSelectedDocument("");
  };

  const handleDelete = (id: number) => {
    const documentToDelete = documents.find((doc) => doc.id === id);

    if (documentToDelete?.url) {
      URL.revokeObjectURL(documentToDelete.url);
    }

    setDocuments((prev) => prev.filter((doc) => doc.id !== id));
  };

  const handleSave = () => {
    setSavedDocuments([...documents]);
    setIsEditing(false);
  };

  const handleCancel = () => {
    documents.forEach((doc) => {
      if (doc.url && !savedDocuments.some((saved) => saved.id === doc.id)) {
        URL.revokeObjectURL(doc.url);
      }
    });

    setDocuments([...savedDocuments]);
    setIsEditing(false);
    setSelectedDocument("");
  };

  const handleDownload = (doc: DocumentItem) => {
    if (!doc.url) {
      alert("Demo document. Upload a file to download it.");
      return;
    }

    const link = document.createElement("a");
    link.href = doc.url;
    link.download = doc.fileName;
    link.click();
  };

  const handleView = (doc: DocumentItem) => {
    if (!doc.url) {
      alert("Demo document. Upload a file to preview it.");
      return;
    }

    window.open(doc.url, "_blank", "noopener,noreferrer");
  };

  const getStatusStyle = (status: DocumentItem["status"]) => {
    switch (status) {
      case "Verified":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";

      case "Pending":
        return "bg-amber-50 text-amber-700 border-amber-200";

      case "Rejected":
        return "bg-red-50 text-red-700 border-red-200";

      default:
        return "bg-blue-50 text-blue-700 border-blue-200";
    }
  };

  const getStatusIcon = (status: DocumentItem["status"]) => {
    switch (status) {
      case "Verified":
        return <CheckCircle2 size={13} />;

      case "Pending":
        return <Clock3 size={13} />;

      case "Rejected":
        return <AlertCircle size={13} />;

      default:
        return <Clock3 size={13} />;
    }
  };

  const getCategoryCount = (category: DocumentCategory) =>
    documents.filter((doc) => doc.category === category).length;

  return (
    <div className="min-h-screen bg-transparent text-[#1B1934]">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* PAGE HEADER */}

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="h-5 w-1 rounded-full bg-[#1B1934]" />
              <span className="text-xs font-bold uppercase tracking-[1.5px] text-[#777482]">
                PROFILE MANAGEMENT
              </span>
            </div>

            <h2 className="text-2xl font-extrabold tracking-tight text-[#1B1934]">
              My Documents
            </h2>

            <p className="mt-1 text-sm text-[#858291]">
              Manage your personal, academic and internship documents.
            </p>
          </div>

          <button
            onClick={() => (isEditing ? handleCancel() : setIsEditing(true))}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-all duration-200 ${
              isEditing
                ? "border border-[#1B1934] bg-[#1B1934] text-white hover:bg-[#302D4B]"
                : "border border-[#1B1934]/10 bg-white text-[#1B1934] shadow-sm hover:border-[#1B1934]/30 hover:shadow-md"
            }`}
          >
            {isEditing ? (
              <>
                <Lock size={16} />
                Lock Editing
              </>
            ) : (
              <>
                <Pencil size={16} />
                Edit Documents
              </>
            )}
          </button>
        </div>

        {/* CATEGORY SECTION */}

        <div className="space-y-4">

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {categories.map((category) => {
              const Icon = category.icon;
              const active = activeCategory === category.name;

              return (
                <button
                  key={category.name}
                  onClick={() => {
                    setActiveCategory(category.name);
                    setSelectedDocument("");
                  }}
                  className={`group flex items-center gap-3 rounded-2xl border p-4 text-left transition-all duration-300 ${
                    active
                      ? "border-[#1B1934] bg-[#1B1934] shadow-md shadow-[#1B1934]/10"
                      : "border-[#1B1934]/[0.07] bg-white hover:border-[#1B1934]/25 hover:shadow-sm"
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition ${
                      active
                        ? "bg-white/10 text-white"
                        : "bg-[#F0EFF4] text-[#1B1934]"
                    }`}
                  >
                    <Icon size={21} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4
                      className={`text-sm font-bold ${
                        active ? "text-white" : "text-[#1B1934]"
                      }`}
                    >
                      {category.name}
                    </h4>

                    <p
                      className={`mt-1 text-[11px] ${
                        active ? "text-white/60" : "text-[#858291]"
                      }`}
                    >
                      {getCategoryCount(category.name)} documents
                    </p>
                  </div>

                  <div
                    className={`flex h-7 min-w-7 items-center justify-center rounded-lg px-2 text-xs font-bold ${
                      active
                        ? "bg-white/10 text-white"
                        : "bg-[#F0EFF4] text-[#1B1934]"
                    }`}
                  >
                    {getCategoryCount(category.name)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* UPLOAD SECTION */}

        {isEditing && (
          <div className="overflow-hidden rounded-2xl border border-[#1B1934]/10 bg-white shadow-sm">
            <div className="border-b border-[#1B1934]/[0.07] p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0EFF4]">
                  <CloudUpload size={22} className="text-[#1B1934]" />
                </div>

                <div>
                  <h3 className="text-base font-bold text-[#1B1934]">
                    Upload New Document
                  </h3>

                  <p className="mt-1 text-xs text-[#858291]">
                    Add a new document to your {activeCategory.toLowerCase()}{" "}
                    records.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4 p-5 sm:p-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-semibold text-[#454252]">
                    Document Type
                  </label>

                  <select
                    value={selectedDocument}
                    onChange={(e) => setSelectedDocument(e.target.value)}
                    className="w-full rounded-xl border border-[#E8E5DE] bg-[#F8F7F4] px-4 py-3 text-sm text-[#1B1934] outline-none transition focus:border-[#1B1934] focus:ring-2 focus:ring-[#1B1934]/10"
                  >
                    <option value="">Select Document Type</option>

                    {documentOptions[activeCategory]
                      .filter(
                        (option) =>
                          !documents.some(
                            (doc) =>
                              doc.category === activeCategory &&
                              doc.name === option,
                          ),
                      )
                      .map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-semibold text-[#454252]">
                    Choose File
                  </label>

                  <label
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      handleUpload(e.dataTransfer.files?.[0]);
                    }}
                    className={`flex cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed px-4 py-3 transition-all ${
                      !selectedDocument
                        ? "cursor-not-allowed border-[#E8E5DE] bg-[#FAF9F6] opacity-60"
                        : isDragging
                          ? "border-[#1B1934] bg-[#F0EFF4]"
                          : "border-[#C8C5D0] bg-[#F8F7F4] hover:border-[#1B1934] hover:bg-[#F0EFF4]"
                    }`}
                  >
                    <Upload size={17} className="text-[#1B1934]" />

                    <span className="text-sm font-medium text-[#454252]">
                      Select or drop your file
                    </span>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      disabled={!selectedDocument}
                      className="hidden"
                      onChange={(e) => {
                        handleUpload(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-[#858291]">
                <ShieldCheck size={15} className="text-[#1B1934]" />
                Supported formats: PDF, JPG, PNG · Maximum size: 5 MB
              </div>
            </div>
          </div>
        )}

        {/* DOCUMENT LIST */}

        <div className="overflow-hidden rounded-2xl border border-[#1B1934]/[0.07] bg-white shadow-[0_4px_20px_rgba(27,25,52,0.035)]">
          {/* LIST HEADER */}

          <div className="flex items-center justify-between gap-3 border-b border-[#1B1934]/[0.07] bg-[#FBFAF8] p-5 sm:p-6">
            <div>
              <h3 className="text-base font-bold text-[#1B1934]">
                {activeCategory} Documents
              </h3>

              <p className="mt-1 text-xs text-[#858291]">
                Manage your uploaded {activeCategory.toLowerCase()} files.
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0EFF4]">
              <FolderOpen size={20} className="text-[#1B1934]" />
            </div>
          </div>

          {/* DOCUMENT ITEMS */}

          <div className="divide-y divide-[#F0EEE9]">
            {filteredDocuments.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F0EFF4]">
                  <FileImage size={29} className="text-[#8B8997]" />
                </div>

                <h4 className="text-sm font-bold text-[#1B1934]">
                  No documents found
                </h4>

                <p className="mt-2 max-w-xs text-xs text-[#858291]">
                  There are no documents in this category yet.
                  {isEditing && " Upload your first document to get started."}
                </p>
              </div>
            ) : (
              filteredDocuments.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-[#FBFAF8] sm:flex-row sm:items-center sm:px-6"
                >
                  {/* DOCUMENT INFORMATION */}

                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F0EFF4]">
                      <FileText size={21} className="text-[#1B1934]" />
                    </div>

                    <div className="min-w-0">
                      <h4 className="truncate text-sm font-bold text-[#1B1934]">
                        {doc.name}
                      </h4>

                      <p className="mt-1 truncate text-xs text-[#858291]">
                        {doc.fileName}
                      </p>

                      <p className="mt-1 text-[10px] text-[#A09DA8]">
                        Uploaded on {doc.uploadedAt}
                      </p>
                    </div>
                  </div>

                  {/* ACTIONS */}

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold ${getStatusStyle(doc.status)}`}
                    >
                      {getStatusIcon(doc.status)}
                      {doc.status}
                    </span>

                    <div className="mx-1 hidden h-6 w-px bg-[#EAE8E3] sm:block" />

                    <button
                      onClick={() => handleView(doc)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-[#777482] transition hover:bg-[#F0EFF4] hover:text-[#1B1934]"
                      title="View document"
                    >
                      <Eye size={17} />
                    </button>

                    <button
                      onClick={() => handleDownload(doc)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-[#777482] transition hover:bg-[#F0EFF4] hover:text-[#1B1934]"
                      title="Download document"
                    >
                      <Download size={17} />
                    </button>

                    {isEditing && (
                      <button
                        onClick={() => handleDelete(doc.id)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-[#777482] transition hover:bg-red-50 hover:text-red-600"
                        title="Delete document"
                      >
                        <Trash2 size={17} />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* EDIT FOOTER */}

        {isEditing && (
          <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
            <button
              onClick={handleCancel}
              className="rounded-xl border border-[#E5E1D8] bg-white px-6 py-3 text-sm font-semibold text-[#777482] transition hover:bg-[#F5F4F1]"
            >
              <span className="flex items-center justify-center gap-2">
                <X size={16} />
                Cancel
              </span>
            </button>

            <button
              onClick={handleSave}
              className="rounded-xl bg-[#1B1934] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#302D4B] hover:shadow-md"
            >
              <span className="flex items-center justify-center gap-2">
                <Lock size={16} />
                Save Changes
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
