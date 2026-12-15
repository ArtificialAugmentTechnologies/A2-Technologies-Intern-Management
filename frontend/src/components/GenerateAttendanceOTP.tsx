import { useEffect, useState } from "react";
import axios from "axios";
import { Copy, Check, RefreshCw, RotateCcw, Timer } from "lucide-react";
import toast from "react-hot-toast";
import AttendanceOverview from "./AttendanceOverview";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:7777";

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

const GenerateAttendanceOTP = () => {
  const [otp, setOtp] = useState("");
  const [timeLeft, setTimeLeft] = useState(0);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);

  // --------------------------------------------------
  // OTP COUNTDOWN
  // --------------------------------------------------

  useEffect(() => {
    if (!expiresAt) return;

    const updateTimer = () => {
      const remaining = Math.max(
        0,
        Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000),
      );

      setTimeLeft(remaining);
      setIsActive(remaining > 0);
    };

    updateTimer();

    const timer = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  // --------------------------------------------------
  // GENERATE OTP
  // --------------------------------------------------

  const generateOTP = async () => {
    try {
      setGenerating(true);

      const response = await axios.post(
        `${BASE_URL}/generateAttendanceOTP`,
        {},
        {
          withCredentials: true,
          timeout: 10000,
        },
      );

      if (response.data.success) {
        setOtp(response.data.otp);
        setExpiresAt(response.data.expiresAt);
        setTimeLeft(60);
        setIsActive(true);

        toast.success("OTP generated successfully!");
      }
    } catch (error: any) {
      toast.error(
        error.code === "ECONNABORTED"
          ? "Request timed out. Check backend."
          : error.response?.data?.message || "OTP generation failed",
      );
    } finally {
      setGenerating(false);
    }
  };

  // --------------------------------------------------
  // COPY OTP
  // --------------------------------------------------

  const copyOTP = async () => {
    if (!otp || !isActive) return;

    try {
      await navigator.clipboard.writeText(otp);
      setCopied(true);
      toast.success("OTP copied successfully!");

      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Unable to copy OTP");
    }
  };

  // Clears the code from the screen. Generating the next code closes the old
  // session on the server; until then the old one ends by itself after 60s.
  const resetOTP = () => {
    setOtp("");
    setExpiresAt(null);
    setTimeLeft(0);
    setIsActive(false);
    setCopied(false);
  };

  const progress = (timeLeft / 60) * 100;

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#1B1934]">
      <main className="w-full space-y-6">
        {/* OTP CARD */}
        <section className="rounded-2xl bg-[#1B1934] p-6 text-white shadow-sm">
          <div className="flex flex-col items-center gap-5">
            <span
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                isActive
                  ? "bg-green-100 text-green-700"
                  : "bg-[#FFF0E6] text-[#C2410C]"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isActive ? "bg-green-500" : "bg-[#FF5F2E]"
                }`}
              />
              {isActive ? "Attendance Session Active" : "Ready to Generate"}
            </span>

            <div className="flex gap-2">
              {(otp || "------").split("").map((digit, index) => (
                <div
                  key={index}
                  className="flex h-12 w-10 items-center justify-center rounded-lg bg-[#FFE4D5] text-2xl sm:h-16 sm:w-14 sm:text-3xl font-bold text-[#1B1934]"
                >
                  {digit}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
              <p className="flex items-center gap-2 text-sm text-gray-300">
                <Timer size={18} className="text-white" />
                Valid for
                <b className="w-10 text-xl text-[#FF5F2E]">{timeLeft}s</b>
              </p>

              <div className="flex flex-wrap justify-center gap-3">
                <button
                  onClick={generateOTP}
                  disabled={generating}
                  className="flex items-center gap-2 rounded-xl bg-[#FF5F2E] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#E94F22] disabled:opacity-60"
                >
                  <RefreshCw
                    size={16}
                    className={generating ? "animate-spin" : ""}
                  />
                  {generating ? "Generating..." : "Generate OTP"}
                </button>

                <button
                  onClick={copyOTP}
                  disabled={!isActive}
                  className="flex items-center gap-2 rounded-xl bg-white/20 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/30 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? "Copied" : "Copy Code"}
                </button>

                <button
                  onClick={resetOTP}
                  disabled={!otp || generating}
                  className="flex items-center gap-2 rounded-xl border border-white/30 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <RotateCcw size={16} />
                  Reset
                </button>
              </div>
            </div>
          </div>

          <div className="mx-auto mt-5 h-1.5 max-w-xl overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-[#FF5F2E] transition-all duration-1000"
              style={{ width: `${progress}%` }}
            />
          </div>
        </section>

        {/* Reloads when a session starts and when it ends */}
        <AttendanceOverview reloadKey={Number(isActive)} />
      </main>
    </div>
  );
};

export default GenerateAttendanceOTP;
