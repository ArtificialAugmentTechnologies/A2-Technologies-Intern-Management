import { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Search,
  Plus,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  RefreshCw,
} from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import BASE_URL from "./constant";
import { DURATIONS, getDomainName, normalizeDuration } from "./internOptions";
import { useSelector } from "react-redux";
import type { RootState } from "./store/store";

type InternStatus = "Active" | "On Hold" | "Completed";

interface Intern {
  _id: string;
  fullName: string;
  email?: string;
  internId: string;
  department?: string;
  joiningDate: string;
  status: InternStatus;

  internshipType?: string;
  internshipDuration?: string;
  programType?: string;
  duration?: string;
  domain?: string;

  college?: string;
  collegeName?: string;
  institution?: string;

  education?: {
    college?: string;
    collegeName?: string;
    institution?: string;
  };

  internship?: {
    type?: string;
    duration?: string;
  };
}

const statusStyles: Record<InternStatus, string> = {
  Active: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  "On Hold": "bg-blue-50 text-blue-700 border border-blue-200",
  Completed: "bg-orange-50 text-orange-700 border border-orange-200",
};

const OVERALL = "Overall"; // the four internship types
// Records whose duration is none of the four types (e.g. "6 Months"). They are
// not counted, but stay reachable here so they can be edited or deleted.
const OLD_DURATION = "Old Duration";

const getCollegeName = (intern: Intern): string => {
  return (
    intern.college ||
    intern.collegeName ||
    intern.institution ||
    intern.education?.college ||
    intern.education?.collegeName ||
    intern.education?.institution ||
    "-"
  );
};

export default function ManageInterns() {
  const navigate = useNavigate();

  const user = useSelector((state: RootState) => state?.user?.user);

  const [interns, setInterns] = useState<Intern[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [internshipFilter, setInternshipFilter] = useState(OVERALL);

  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [internToDelete, setInternToDelete] = useState<Intern | null>(null);

  const itemsPerPage = 5;

  // GET ALL INTERNS
  const getInterns = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const res = await axios.get(`${BASE_URL}/getAllInterns`, {
        withCredentials: true,
      });

      console.log("GET ALL INTERNS:", res.data);

      const internData = res.data?.interns;

      setInterns(Array.isArray(internData) ? internData : []);
    } catch (error: any) {
      console.error(
        "GET ALL INTERNS ERROR:",
        error.response?.data || error.message,
      );

      setInterns([]);

      setErrorMessage(
        error.response?.data?.message ||
          "Unable to fetch interns. Please try again.",
      );

      if (error.response?.status === 401) {
        navigate("/login", { replace: true });
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  // AUTHENTICATION + INITIAL FETCH
  useEffect(() => {
    if (user === null) {
      navigate("/login", { replace: true });
      return;
    }

    if (user) {
      getInterns();
    }
  }, [user, navigate, getInterns]);

  // SEARCH + FILTER + NAME A-Z SORT
  const filteredInterns = useMemo(() => {
    return interns
      .filter((intern) => {
        const searchValue = search.toLowerCase().trim();

        const matchesSearch =
          intern.fullName?.toLowerCase().includes(searchValue) ||
          intern.email?.toLowerCase().includes(searchValue) ||
          intern.internId?.toLowerCase().includes(searchValue) ||
          getCollegeName(intern).toLowerCase().includes(searchValue) ||
          intern.domain?.toLowerCase() === searchValue;

        const matchesStatus =
          statusFilter === "All Status" || intern.status === statusFilter;

        const type = normalizeDuration(intern.internshipDuration);
        const matchesInternship =
          internshipFilter === OVERALL
            ? type !== ""
            : type === (internshipFilter === OLD_DURATION ? "" : internshipFilter);

        return matchesSearch && matchesStatus && matchesInternship;
      })
      .sort((a, b) =>
        (a.fullName || "").localeCompare(b.fullName || "", "en", {
          sensitivity: "base",
        }),
      );
  }, [interns, search, statusFilter, internshipFilter]);

  // STATISTICS
  const countedInterns = interns.filter((intern) =>
    normalizeDuration(intern.internshipDuration),
  );
  const totalInterns = countedInterns.length;
  const oldDurationCount = interns.length - totalInterns;

  const activeInterns = countedInterns.filter(
    (intern) => intern.status === "Active",
  ).length;

  const pendingInterns = countedInterns.filter(
    (intern) => intern.status === "On Hold",
  ).length;

  const completedInterns = countedInterns.filter(
    (intern) => intern.status === "Completed",
  ).length;

  // PAGINATION
  const totalPages = Math.max(
    1,
    Math.ceil(filteredInterns.length / itemsPerPage),
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const startIndex = (currentPage - 1) * itemsPerPage;

  const currentInterns = filteredInterns.slice(
    startIndex,
    startIndex + itemsPerPage,
  );

  // DELETE INTERN
  // Runs only after "Yes, Delete" in the confirmation pop-up.
  const handleDelete = async () => {
    if (!internToDelete || deletingId) return;

    const { _id: id, fullName } = internToDelete;

    try {
      setDeletingId(id);

      await axios.delete(`${BASE_URL}/admin/deleteIntern/${id}`, {
        withCredentials: true,
      });

      setInterns((prev) => prev.filter((intern) => intern._id !== id));

      setInternToDelete(null);
      toast.success(`${fullName} was permanently deleted.`);
    } catch (error: any) {
      console.error(
        "DELETE INTERN ERROR:",
        error.response?.data || error.message,
      );

      toast.error(error.response?.data?.message || "Failed to delete intern.");
    } finally {
      setDeletingId(null);
    }
  };

  // EDIT INTERN
  const handleEdit = (id: string) => {
    navigate(`/edit-intern/${id}`);
  };

  // ADD INTERN
  const handleAddIntern = () => {
    navigate("/add-intern");
  };

  // RESET FILTERS
  const handleResetFilters = () => {
    setSearch("");
    setStatusFilter("All Status");
    setInternshipFilter(OVERALL);
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#1B1934]">
      {/* STATISTICS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-[#EAE6DE] rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-[#1B1934]/10 flex items-center justify-center">
              <Users size={20} className="text-[#1B1934]" />
            </div>
            <span className="text-lg font-semibold text-[#5F5C72]">
              Total Interns
            </span>
          </div>
          <h2 className="text-2xl font-bold mt-3">{totalInterns}</h2>
        </div>

        <div className="bg-white border border-[#EAE6DE] rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
              <Users size={20} className="text-emerald-700" />
            </div>
            <span className="text-lg font-semibold text-emerald-700">
              Active Interns
            </span>
          </div>
          <h2 className="text-2xl font-bold mt-3">{activeInterns}</h2>
        </div>

        <div className="bg-white border border-[#EAE6DE] rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
              <RefreshCw size={20} className="text-blue-600" />
            </div>
            <span className="text-lg font-semibold text-blue-600">
              On Hold Interns
            </span>
          </div>
          <h2 className="text-2xl font-bold mt-3">{pendingInterns}</h2>
        </div>

        <div className="bg-white border border-[#EAE6DE] rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-[#FF5F2E]/10 flex items-center justify-center">
              <GraduationCap size={20} className="text-[#FF5F2E]" />
            </div>
            <span className="text-lg font-semibold text-[#FF5F2E]">
              Completed Interns
            </span>
          </div>
          <h2 className="text-2xl font-bold mt-3">{completedInterns}</h2>
        </div>
      </div>

      {/* SEARCH AND FILTERS */}
      <div className="flex flex-col xl:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search
            size={19}
            className="pointer-events-none z-10 absolute left-4 top-1/2 -translate-y-1/2 text-[#5F5C72]"
          />

          <input
            type="text"
            placeholder="Search by name, email, Intern ID or college..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="input w-full pl-12 bg-white border border-[#E5E1D9] text-[#1B1934] rounded-xl h-12"
          />
        </div>

        {/* INTERNSHIP TYPE FILTER */}
        <select
          value={internshipFilter}
          onChange={(e) => {
            setInternshipFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="select w-full xl:w-56 bg-white border border-[#E5E1D9] rounded-xl h-12"
        >
          <option value={OVERALL}>{OVERALL}</option>
          {DURATIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
          {(oldDurationCount > 0 || internshipFilter === OLD_DURATION) && (
            <option value={OLD_DURATION}>
              Old Duration ({oldDurationCount})
            </option>
          )}
        </select>

        {/* STATUS FILTER */}
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="select w-full xl:w-44 bg-white border border-[#E5E1D9] rounded-xl h-12"
        >
          <option>All Status</option>
          <option>Active</option>
          <option>On Hold</option>
          <option>Completed</option>
        </select>

        {/* RESET */}
        <button
          onClick={handleResetFilters}
          className="btn bg-white border border-[#E5E1D9] text-[#1B1934] rounded-xl h-12"
        >
          Reset
        </button>

        {/* REFRESH */}
        <button
          onClick={getInterns}
          disabled={loading}
          className="btn bg-white border border-[#E5E1D9] text-[#1B1934] rounded-xl h-12"
        >
          <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>

        {/* ADD INTERN */}
        <button
          onClick={handleAddIntern}
          className="btn border-none bg-[#FF5F2E] hover:bg-[#E94F22] text-white rounded-xl px-6 h-12 min-h-12"
        >
          <Plus size={20} />
          Add Intern
        </button>
      </div>

      {/* INTERN TABLE */}
      <div className="rounded-2xl border border-[#EAE6DE] bg-white overflow-hidden shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-4 border-b border-[#EAE6DE]">
          <div>
            <h2 className="font-bold text-[#1B1934] text-lg">
              Intern Directory
            </h2>
            <p className="text-xs text-[#5F5C72] mt-1">
              Interns are displayed in alphabetical order (A–Z)
            </p>
          </div>

          <span className="text-xs font-semibold bg-[#F6F3EC] text-[#1B1934] px-3 py-2 rounded-lg">
            {filteredInterns.length} Records
          </span>
        </div>

        {errorMessage && !loading && (
          <div className="m-4 p-4 rounded-xl bg-red-50 border border-red-200 text-red-600 flex flex-col sm:flex-row justify-between gap-3">
            <p className="text-sm">{errorMessage}</p>
            <button
              onClick={getInterns}
              className="text-sm font-semibold underline"
            >
              Try Again
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="table w-full min-w-[950px]">
            <thead>
              <tr className="bg-[#F6F3EC] text-[#1B1934] border-b border-[#EAE6DE]">
                <th className="py-5 px-5">#</th>
                <th className="py-5">Intern ID</th>
                <th className="py-5">Name</th>
                <th className="py-5">Domain</th>
                <th className="py-5">College</th>
                <th className="py-5">Joining Date</th>
                <th className="py-5">Status</th>
                <th className="py-5 text-center">Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-14">
                    <span className="loading loading-spinner loading-lg text-[#FF5F2E]" />
                    <p className="text-[#5F5C72] mt-3 text-sm">
                      Loading interns...
                    </p>
                  </td>
                </tr>
              ) : currentInterns.length > 0 ? (
                currentInterns.map((intern, index) => (
                  <tr
                    key={intern._id}
                    className="border-b border-[#F0EDE7] hover:bg-[#F6F3EC]/60 transition-colors"
                  >
                    <td className="text-[#5F5C72] px-5">
                      {startIndex + index + 1}
                    </td>

                    <td className="font-semibold text-sm whitespace-nowrap">
                      {intern.internId || "-"}
                    </td>

                    <td>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold whitespace-nowrap">
                          {intern.fullName || "-"}
                        </span>
                      </div>
                    </td>

                    <td>
                      {intern.domain ? (
                        <span
                          title={getDomainName(intern.domain)}
                          className="inline-flex rounded-lg bg-[#1B1934] px-2.5 py-1 text-xs font-bold text-white"
                        >
                          {intern.domain}
                        </span>
                      ) : (
                        "-"
                      )}
                    </td>

                    <td className="text-[#5F5C72] text-sm">
                      {getCollegeName(intern)}
                    </td>

                    <td className="whitespace-nowrap text-[#5F5C72] text-sm">
                      {intern.joiningDate
                        ? new Date(intern.joiningDate).toLocaleDateString(
                            "en-IN",
                          )
                        : "-"}
                    </td>

                    <td>
                      <span
                        className={`badge font-semibold px-3 py-3 ${
                          statusStyles[intern.status] ||
                          "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {intern.status || "Pending"}
                      </span>
                    </td>

                    <td>
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleEdit(intern._id)}
                          title="Edit Intern"
                          className="w-9 h-9 rounded-lg flex items-center justify-center bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white transition-colors"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => setInternToDelete(intern)}
                          disabled={deletingId === intern._id}
                          title="Delete Intern"
                          className="w-9 h-9 rounded-lg flex items-center justify-center bg-red-50 text-red-500 hover:bg-red-500 hover:text-white disabled:opacity-50 transition-colors"
                        >
                          {deletingId === intern._id ? (
                            <span className="loading loading-spinner loading-xs" />
                          ) : (
                            <Trash2 size={17} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="text-center py-14">
                    <div className="w-16 h-16 rounded-2xl bg-[#F6F3EC] flex items-center justify-center mx-auto mb-3">
                      <GraduationCap size={34} className="text-[#1B1934]" />
                    </div>

                    <p className="text-[#1B1934] font-bold">No interns found</p>

                    <p className="text-[#5F5C72] text-sm mt-1">
                      Try changing your search or filters.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-t border-[#EAE6DE]">
          <p className="text-sm text-[#5F5C72]">
            Showing{" "}
            <span className="font-semibold text-[#1B1934]">
              {filteredInterns.length === 0 ? 0 : startIndex + 1}
            </span>{" "}
            to{" "}
            <span className="font-semibold text-[#1B1934]">
              {Math.min(startIndex + itemsPerPage, filteredInterns.length)}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-[#1B1934]">
              {filteredInterns.length}
            </span>{" "}
            interns
          </p>

          <div className="flex items-center gap-2">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              className="btn btn-sm btn-square bg-white border border-[#E5E1D9] disabled:opacity-30"
            >
              <ChevronLeft size={18} />
            </button>

            {Array.from({ length: totalPages }, (_, index) => index + 1).map(
              (page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`btn btn-sm btn-square border-none ${
                    currentPage === page
                      ? "bg-[#1B1934] text-white"
                      : "bg-[#F6F3EC] text-[#1B1934]"
                  }`}
                >
                  {page}
                </button>
              ),
            )}

            <button
              disabled={currentPage === totalPages}
              onClick={() =>
                setCurrentPage((prev) => Math.min(totalPages, prev + 1))
              }
              className="btn btn-sm btn-square bg-white border border-[#E5E1D9] disabled:opacity-30"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* DELETE CONFIRMATION */}
      {internToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-title"
          onKeyDown={(e) => {
            if (e.key === "Escape" && !deletingId) setInternToDelete(null);
          }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1B1934]/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#1B1934] p-6 text-center text-white shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FF5F2E]">
              <Trash2 size={26} />
            </div>

            <h2 id="delete-title" className="mt-4 text-xl font-bold">
              Delete intern permanently?
            </h2>

            <p className="mt-3 text-sm leading-6 text-[#C9C6D8]">
              Are you sure you want to permanently delete{" "}
              <b className="text-white">{internToDelete.fullName}</b>
              {internToDelete.internId && ` (${internToDelete.internId})`}?
              Their profile, documents, attendance, learning and mock interview
              records will be removed from the database. This cannot be undone.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                autoFocus
                onClick={() => setInternToDelete(null)}
                disabled={Boolean(deletingId)}
                className="rounded-xl border border-white/30 px-4 py-3 text-sm font-bold text-white transition hover:bg-white/10 disabled:opacity-50"
              >
                No
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={Boolean(deletingId)}
                className="rounded-xl bg-[#FF5F2E] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#E94F22] disabled:opacity-60"
              >
                {deletingId ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
