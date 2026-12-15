import { useCallback, useEffect, useState } from "react";
import axios from "axios";

import {
  CalendarDays,
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Clock3,
  ShieldCheck,
  TrendingUp,
  Timer,
  Info,
  ArrowRight,
  AlertCircle,
  Sparkles,
  RefreshCw,
  History,
  LoaderCircle,
  LockKeyhole,
  ClipboardCheck,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:7777"
).replace(/\/+$/, "");

// ==========================================
// TYPES
// ==========================================

interface AttendanceStats {
  attendancePercentage: number;
  presentDays: number;
  absentDays: number;
  totalWorkingDays: number;
}

interface AttendanceRecord {
  _id: string;
  attendanceDate: string;
  status: "Present" | "Absent";
  markedAt: string;
}

interface AttendanceResponse {
  success: boolean;
  today: string;
  todayAttendance: AttendanceRecord | null;
  stats: AttendanceStats;
  history: AttendanceRecord[];
  message?: string;
}

interface ApiResponse {
  success: boolean;
  message: string;
  attendance?: AttendanceRecord;
}

// ==========================================
// HELPERS
// ==========================================

const INITIAL_STATS: AttendanceStats = {
  attendancePercentage: 0,
  presentDays: 0,
  absentDays: 0,
  totalWorkingDays: 0,
};

const formatDate = (date: string) => {
  if (!date) return "-";

  const parsedDate = new Date(`${date}T00:00:00`);

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (date: string) => {
  if (!date) return "-";

  return new Date(date).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

// ==========================================
// MAIN COMPONENT
// ==========================================

const MyAttendance = () => {
  const [stats, setStats] = useState<AttendanceStats>(INITIAL_STATS);

  const [history, setHistory] = useState<AttendanceRecord[]>([]);

  const [todayAttendance, setTodayAttendance] =
    useState<AttendanceRecord | null>(null);

  const [otp, setOtp] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ==========================================
  // FETCH ATTENDANCE
  // ==========================================

  const fetchAttendance = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) {
        setRefreshing(true);
      }

      const response = await axios.get<AttendanceResponse>(
        `${BASE_URL}/myAttendance`,
        {
          withCredentials: true,
        },
      );

      if (response.data.success) {
        setStats(response.data.stats || INITIAL_STATS);
        setHistory(response.data.history || []);
        setTodayAttendance(response.data.todayAttendance || null);
      }
    } catch (err: any) {
      console.error("Attendance fetch error:", err);

      setError(
        err.response?.data?.message || "Unable to load attendance details.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  // ==========================================
  // OTP INPUT
  // ==========================================

  const handleOTPChange = (value: string) => {
    const sanitizedValue = value.replace(/\D/g, "").slice(0, 6);

    setOtp(sanitizedValue);
    setError("");
    setSuccess("");
  };

  // ==========================================
  // MARK ATTENDANCE
  // ==========================================

  const handleMarkAttendance = async () => {
    if (otp.length !== 6) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    if (todayAttendance?.status === "Present") {
      setError("Today's attendance is already marked.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const response = await axios.post<ApiResponse>(
        `${BASE_URL}/markAttendance`,
        { otp },
        {
          withCredentials: true,
        },
      );

      if (response.data.success) {
        setSuccess(response.data.message || "Attendance marked successfully!");

        setOtp("");

        // Refresh actual backend statistics
        await fetchAttendance(false);
      }
    } catch (err: any) {
      console.error("Mark attendance error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to mark attendance. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F3EC] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <LoaderCircle className="w-10 h-10 text-[#FF5F2E] animate-spin" />

          <p className="text-sm font-semibold text-[#1B1934]">
            Loading attendance...
          </p>
        </div>
      </div>
    );
  }

  const isMarked = todayAttendance?.status === "Present";

  const attendancePercentage = Math.min(
    100,
    Math.max(0, stats.attendancePercentage),
  );

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="min-h-screen bg-[#F6F3EC] p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-7">
        {/* HEADER */}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-xl bg-[#FF5F2E]/10 flex items-center justify-center">
                <CalendarCheck className="w-4 h-4 text-[#FF5F2E]" />
              </div>

              <span className="text-xs font-bold tracking-[0.18em] uppercase text-[#FF5F2E]">
                Intern Workspace
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-[#1B1934]">
              My Attendance
            </h1>

            <p className="text-sm text-[#5F5C72] mt-2">
              Track your attendance and monitor your progress.
            </p>
          </div>

          <button
            onClick={() => fetchAttendance()}
            disabled={refreshing}
            className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white border border-[#E8E3DA] text-[#1B1934] text-sm font-bold hover:border-[#FF5F2E] transition disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* STATUS BANNER */}

        <div className="relative overflow-hidden rounded-3xl bg-[#1B1934] p-6 sm:p-8 text-white">
          <div className="absolute -right-16 -top-24 w-72 h-72 rounded-full bg-[#FF5F2E]/20 blur-3xl" />

          <div className="absolute right-32 bottom-[-100px] w-60 h-60 rounded-full bg-[#C9C6D8]/10 blur-3xl" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Sparkles size={17} className="text-[#FF5F2E]" />

                <span className="text-xs uppercase tracking-[0.18em] font-bold text-white/60">
                  Attendance Overview
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black">
                Stay consistent.
                <span className="text-[#FF5F2E]"> Stay ahead.</span>
              </h2>

              <p className="text-sm text-white/60 mt-3 max-w-lg leading-relaxed">
                Your attendance reflects your commitment. Keep showing up and
                make every learning day count.
              </p>
            </div>

            <div className="flex items-center gap-4 bg-white/10 border border-white/10 rounded-2xl p-5 min-w-[210px]">
              <div className="w-12 h-12 rounded-xl bg-[#FF5F2E]/20 flex items-center justify-center">
                {isMarked ? (
                  <CheckCircle2 className="text-[#FF5F2E]" size={25} />
                ) : (
                  <Clock3 className="text-[#FF5F2E]" size={25} />
                )}
              </div>

              <div>
                <p className="text-xs text-white/50 font-semibold">
                  Today's Status
                </p>

                <p className="text-lg font-black mt-1">
                  {isMarked ? "Present" : "Not Marked"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* STATISTICS */}

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* TOTAL DAYS */}

          <div className="bg-white rounded-2xl p-5 border border-[#EAE5DC] shadow-sm">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-[#1B1934]/10 flex items-center justify-center">
                <CalendarDays className="text-[#1B1934]" size={21} />
              </div>

              <span className="text-[10px] uppercase tracking-wider font-bold text-[#5F5C72]">
                Working Days
              </span>
            </div>

            <h3 className="text-3xl font-black text-[#1B1934] mt-5">
              {stats.totalWorkingDays}
            </h3>

            <p className="text-xs text-[#5F5C72] mt-1">Total scheduled days</p>
          </div>

          {/* PRESENT DAYS */}

          <div className="bg-white rounded-2xl p-5 border border-[#EAE5DC] shadow-sm">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center">
                <CheckCircle2 className="text-emerald-600" size={21} />
              </div>

              <span className="text-[10px] uppercase tracking-wider font-bold text-emerald-600">
                Present
              </span>
            </div>

            <h3 className="text-3xl font-black text-[#1B1934] mt-5">
              {stats.presentDays}
            </h3>

            <p className="text-xs text-[#5F5C72] mt-1">Days attended</p>
          </div>

          {/* ABSENT DAYS */}

          <div className="bg-white rounded-2xl p-5 border border-[#EAE5DC] shadow-sm">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-red-50 flex items-center justify-center">
                <XCircle className="text-red-500" size={21} />
              </div>

              <span className="text-[10px] uppercase tracking-wider font-bold text-red-500">
                Absent
              </span>
            </div>

            <h3 className="text-3xl font-black text-[#1B1934] mt-5">
              {stats.absentDays}
            </h3>

            <p className="text-xs text-[#5F5C72] mt-1">Days missed</p>
          </div>

          {/* PERCENTAGE */}

          <div className="bg-white rounded-2xl p-5 border border-[#EAE5DC] shadow-sm">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-orange-50 flex items-center justify-center">
                <TrendingUp className="text-[#FF5F2E]" size={21} />
              </div>

              <span className="text-[10px] uppercase tracking-wider font-bold text-[#FF5F2E]">
                Percentage
              </span>
            </div>

            <h3 className="text-3xl font-black text-[#1B1934] mt-5">
              {stats.attendancePercentage}%
            </h3>

            <p className="text-xs text-[#5F5C72] mt-1">Overall attendance</p>
          </div>
        </div>

        {/* MAIN CONTENT */}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* OTP SECTION */}

          <div className="lg:col-span-2 bg-white rounded-3xl border border-[#EAE5DC] shadow-sm overflow-hidden">
            <div className="p-6 sm:p-7">
              <div className="flex items-center justify-between gap-3 mb-6">
                <div>
                  <div className="flex items-center gap-2">
                    <LockKeyhole size={18} className="text-[#FF5F2E]" />

                    <h2 className="text-lg font-black text-[#1B1934]">
                      Mark Your Attendance
                    </h2>
                  </div>

                  <p className="text-xs text-[#5F5C72] mt-2">
                    Enter the OTP provided by your supervisor.
                  </p>
                </div>

                <div className="hidden sm:flex w-11 h-11 rounded-xl bg-[#FF5F2E]/10 items-center justify-center">
                  <ShieldCheck className="text-[#FF5F2E]" size={22} />
                </div>
              </div>

              {/* SUCCESS */}

              {success && (
                <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200 mb-5">
                  <CheckCircle2
                    className="text-emerald-600 shrink-0"
                    size={19}
                  />

                  <p className="text-sm font-semibold text-emerald-700">
                    {success}
                  </p>
                </div>
              )}

              {/* ERROR */}

              {error && (
                <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200 mb-5">
                  <AlertCircle className="text-red-500 shrink-0" size={19} />

                  <p className="text-sm font-semibold text-red-600">{error}</p>
                </div>
              )}

              {/* MARKED SUCCESS STATE */}

              {isMarked ? (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 size={34} className="text-emerald-600" />
                  </div>

                  <h3 className="text-xl font-black text-emerald-800">
                    Attendance Completed!
                  </h3>

                  <p className="text-sm text-emerald-700 mt-2">
                    Your attendance has been successfully recorded.
                  </p>

                  <div className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-xl bg-white text-emerald-700 text-xs font-bold">
                    <Clock3 size={14} />
                    {formatTime(todayAttendance.markedAt)}
                  </div>
                </div>
              ) : (
                <div>
                  <label className="text-xs font-bold text-[#5F5C72] block mb-3">
                    ENTER 6-DIGIT OTP
                  </label>

                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => handleOTPChange(e.target.value)}
                    placeholder="000000"
                    className="w-full text-center tracking-[0.65em] text-2xl sm:text-3xl font-black text-[#1B1934] bg-[#F8F6F1] border-2 border-[#E8E3DA] focus:border-[#FF5F2E] focus:outline-none rounded-2xl py-5 transition placeholder:text-[#C9C6D8]"
                  />

                  <div className="flex items-center gap-2 mt-3 text-xs text-[#5F5C72]">
                    <Info size={14} />

                    <span>Enter the OTP shared by your supervisor.</span>
                  </div>

                  <button
                    onClick={handleMarkAttendance}
                    disabled={otp.length !== 6 || submitting}
                    className="w-full mt-6 flex items-center justify-center gap-2 py-4 rounded-xl bg-[#FF5F2E] hover:bg-[#E94F22] text-white font-bold text-sm transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-orange-500/10"
                  >
                    {submitting ? (
                      <>
                        <LoaderCircle size={18} className="animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      <>
                        <ShieldCheck size={18} />
                        Verify & Mark Attendance
                        <ArrowRight size={17} />
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* FOOTER */}

            <div className="px-6 py-4 bg-[#FAF9F6] border-t border-[#EAE5DC] flex items-center gap-2">
              <ShieldCheck size={15} className="text-emerald-600" />

              <p className="text-[11px] text-[#5F5C72]">
                Your attendance is securely verified and stored.
              </p>
            </div>
          </div>

          {/* ATTENDANCE OVERVIEW */}

          <div className="bg-white rounded-3xl border border-[#EAE5DC] shadow-sm p-6">
            <div className="flex items-center gap-2 mb-6">
              <TrendingUp size={19} className="text-[#FF5F2E]" />

              <h2 className="text-lg font-black text-[#1B1934]">
                Attendance Overview
              </h2>
            </div>

            <div className="flex flex-col items-center py-5">
              <div className="relative w-44 h-44 flex items-center justify-center">
                <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90">
                  <circle
                    cx="80"
                    cy="80"
                    r="66"
                    fill="none"
                    stroke="#F0ECE5"
                    strokeWidth="13"
                  />

                  <circle
                    cx="80"
                    cy="80"
                    r="66"
                    fill="none"
                    stroke="#FF5F2E"
                    strokeWidth="13"
                    strokeLinecap="round"
                    strokeDasharray={`${(attendancePercentage / 100) * 414.69} 414.69`}
                    className="transition-all duration-700"
                  />
                </svg>

                <div className="absolute text-center">
                  <h3 className="text-4xl font-black text-[#1B1934]">
                    {stats.attendancePercentage}%
                  </h3>

                  <p className="text-[10px] text-[#5F5C72] font-bold uppercase tracking-wider mt-1">
                    Attendance
                  </p>
                </div>
              </div>

              <div className="w-full mt-7 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F2E]" />

                    <span className="text-xs font-semibold text-[#5F5C72]">
                      Present
                    </span>
                  </div>

                  <span className="text-sm font-black text-[#1B1934]">
                    {stats.presentDays}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#E6E0D6]" />

                    <span className="text-xs font-semibold text-[#5F5C72]">
                      Absent
                    </span>
                  </div>

                  <span className="text-sm font-black text-[#1B1934]">
                    {stats.absentDays}
                  </span>
                </div>

                <div className="h-px bg-[#EEEAE3]" />

                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#5F5C72]">
                    Total Working Days
                  </span>

                  <span className="text-sm font-black text-[#1B1934]">
                    {stats.totalWorkingDays}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 p-4 rounded-2xl bg-orange-50 border border-orange-100">
              <div className="flex items-center gap-2">
                <Sparkles size={15} className="text-[#FF5F2E]" />

                <span className="text-xs font-black text-[#1B1934]">
                  Attendance Goal
                </span>
              </div>

              <p className="text-xs text-[#5F5C72] mt-2 leading-relaxed">
                Maintain at least 75% attendance to stay eligible for program
                completion.
              </p>
            </div>
          </div>
        </div>

        {/* ATTENDANCE HISTORY */}

        <div className="bg-white rounded-3xl border border-[#EAE5DC] shadow-sm overflow-hidden">
          <div className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#1B1934]/10 flex items-center justify-center">
                <History size={20} className="text-[#1B1934]" />
              </div>

              <div>
                <h2 className="text-lg font-black text-[#1B1934]">
                  Attendance History
                </h2>

                <p className="text-xs text-[#5F5C72] mt-1">
                  Your recorded attendance details
                </p>
              </div>
            </div>

            <span className="text-xs font-bold text-[#FF5F2E] bg-orange-50 px-3 py-2 rounded-lg">
              {history.length} Records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-[#FAF9F6] border-y border-[#EEEAE3]">
                  <th className="px-6 py-4 text-[10px] uppercase tracking-wider font-black text-[#5F5C72]">
                    Date
                  </th>

                  <th className="px-6 py-4 text-[10px] uppercase tracking-wider font-black text-[#5F5C72]">
                    Status
                  </th>

                  <th className="px-6 py-4 text-[10px] uppercase tracking-wider font-black text-[#5F5C72]">
                    Marked Time
                  </th>

                  <th className="px-6 py-4 text-[10px] uppercase tracking-wider font-black text-[#5F5C72]">
                    Verification
                  </th>
                </tr>
              </thead>

              <tbody>
                {history.length > 0 ? (
                  history.map((record) => (
                    <tr
                      key={record._id}
                      className="border-b border-[#F0ECE5] hover:bg-[#FAF9F6] transition"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <CalendarDays size={15} className="text-[#5F5C72]" />

                          <span className="text-sm font-bold text-[#1B1934] whitespace-nowrap">
                            {formatDate(record.attendanceDate)}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold ${
                            record.status === "Present"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-600"
                          }`}
                        >
                          {record.status === "Present" ? (
                            <CheckCircle2 size={13} />
                          ) : (
                            <XCircle size={13} />
                          )}

                          {record.status}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <span className="text-xs font-semibold text-[#5F5C72] whitespace-nowrap">
                          {record.status === "Present"
                            ? formatTime(record.markedAt)
                            : "-"}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 text-emerald-600">
                          <ShieldCheck size={15} />

                          <span className="text-xs font-semibold">
                            Verified
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-6 py-14 text-center">
                      <div className="w-14 h-14 rounded-2xl bg-[#F6F3EC] flex items-center justify-center mx-auto mb-3">
                        <ClipboardCheck size={25} className="text-[#5F5C72]" />
                      </div>

                      <p className="text-sm font-bold text-[#1B1934]">
                        No attendance records yet
                      </p>

                      <p className="text-xs text-[#5F5C72] mt-2">
                        Your attendance history will appear here.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* HISTORY FOOTER */}

          <div className="px-6 py-4 bg-[#FAF9F6] border-t border-[#EEEAE3] flex items-center gap-2">
            <Info size={14} className="text-[#5F5C72]" />

            <p className="text-[11px] text-[#5F5C72]">
              Attendance records are fetched directly from the server.
            </p>
          </div>
        </div>

        {/* GUIDELINES */}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex gap-3 p-5 bg-white rounded-2xl border border-[#EAE5DC]">
            <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center shrink-0">
              <Timer size={19} className="text-[#FF5F2E]" />
            </div>

            <div>
              <h3 className="text-sm font-black text-[#1B1934]">
                OTP Verification
              </h3>

              <p className="text-xs text-[#5F5C72] mt-1 leading-relaxed">
                Use the OTP shared by your supervisor.
              </p>
            </div>
          </div>

          <div className="flex gap-3 p-5 bg-white rounded-2xl border border-[#EAE5DC]">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
              <ShieldCheck size={19} className="text-emerald-600" />
            </div>

            <div>
              <h3 className="text-sm font-black text-[#1B1934]">
                Secure Records
              </h3>

              <p className="text-xs text-[#5F5C72] mt-1 leading-relaxed">
                Your attendance is stored securely.
              </p>
            </div>
          </div>

          <div className="flex gap-3 p-5 bg-white rounded-2xl border border-[#EAE5DC]">
            <div className="w-10 h-10 rounded-xl bg-[#F0EFF4] flex items-center justify-center shrink-0">
              <TrendingUp size={19} className="text-[#1B1934]" />
            </div>

            <div>
              <h3 className="text-sm font-black text-[#1B1934]">
                Track Progress
              </h3>

              <p className="text-xs text-[#5F5C72] mt-1 leading-relaxed">
                Monitor your attendance percentage regularly.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyAttendance;
