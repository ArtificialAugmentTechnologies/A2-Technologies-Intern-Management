import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Rocket,
  ChartNoAxesColumnIncreasing,
  Trophy,
  ArrowRight,
  LogIn,
} from "lucide-react";
import logoVideo from "../assets/A2 logo.mp4";
import bgImage from "../assets/bgimage.webp";
import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router";
import { useDispatch } from "react-redux";
import { addUser } from "./store/userSlice";
import type { AppDispatch } from "./store/store";
import BASE_URL from "./constant";

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleSubmit = () => {
    // e.preventDefault();
  };

  const handleGoogleLogin = async (response: { credential: string }) => {
    try {
      if (!response.credential) {
        throw new Error("Google credential not received");
      }

      const res = await axios.post(
        `${BASE_URL}/google-login`,
        {
          token: response.credential,
          authProvider: "google",
        },
        {
          withCredentials: true,
        },
      );

      if (res.data.success && res.data.user) {
        dispatch(addUser(res.data.user));
        navigate("/profile", { replace: true });
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        console.log("Status:", err.response?.status);
        console.log("Backend Error:", err.response?.data);
      } else {
        console.log("Login Error:", err);
      }
    }
  };
  useEffect(() => {
    const renderGoogleButton = () => {
      if (!window.google) return;

      const googleBtn = document.getElementById("googleBtn");

      if (!googleBtn) return;

      window.google.accounts.id.initialize({
        client_id:
          "309200387998-4irl0kdpdb895getlg8d0j5h6um54699.apps.googleusercontent.com",
        callback: handleGoogleLogin,
      });

      googleBtn.innerHTML = "";

      window.google.accounts.id.renderButton(googleBtn, {
        theme: "outline",
        size: "large",
        width: 300,
        text: "signin_with",
        shape: "rectangular",
      });
    };

    if (window.google) {
      renderGoogleButton();
    } else {
      const interval = setInterval(() => {
        if (window.google) {
          clearInterval(interval);
          renderGoogleButton();
        }
      }, 100);

      return () => clearInterval(interval);
    }
  }, []);

  return (
    <div
      className="relative min-h-screen lg:h-screen lg:min-h-0 lg:overflow-hidden overflow-x-hidden bg-cover bg-center bg-no-repeat text-white"
      style={{
        backgroundImage: `
      linear-gradient(
        rgba(8, 9, 29, 0.70),
        rgba(8, 9, 29, 0.70)
      ),
      url(${bgImage})
    `,
      }}
    >
      {/* Background Effects */}

      <div className="absolute -top-40 -left-20 w-[500px] h-[350px] rounded-full bg-blue-900/20 blur-[120px] pointer-events-none" />

      <div className="absolute bottom-0 right-0 w-[400px] h-[300px] rounded-full bg-orange-600/10 blur-[120px] pointer-events-none" />

      {/* Orange Decorative Lines */}

      <div className="absolute -top-48 -left-32 w-[600px] h-[300px] border-t-2 border-orange-500 rounded-[50%] rotate-12 opacity-80 pointer-events-none" />

      <div className="absolute -bottom-64 -left-32 w-[650px] h-[400px] border-t-2 border-orange-500 rounded-[50%] -rotate-12 opacity-60 pointer-events-none" />

      {/* Main Container */}

      <main className="relative z-10 min-h-screen lg:h-full lg:min-h-0 flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-12 px-6 lg:px-12 py-6 lg:py-5">
        {/* LEFT SECTION */}

        <section className="w-full lg:w-1/2 max-w-[620px]">
          {/* Heading */}

          <div className="mb-6">
            <p className="tracking-[5px] text-xs md:text-sm font-semibold">
              BUILD <span className="text-orange-500">•</span> LEARN{" "}
              <span className="text-orange-500">•</span> GROW
            </p>

            <div className="w-28 h-1 bg-orange-500 mt-4 rounded-full" />
          </div>

          {/* Title */}

          <h1 className="text-3xl text-orange-500 md:text-5xl font-bold leading-tight">
            Intern Management
            <span className="block text-white  text-5xl md:text-6xl">
              Portal
            </span>
          </h1>

          {/* Description */}

          <p className="text-gray-300 text-base md:text-lg leading-relaxed mt-5 max-w-lg">
            Kickstart your journey with{" "}
            <span className="font-bold">
              A<sup className="text-orange-500">2</sup> Technologies
            </span>
            . Track your tasks, attend sessions and grow with us.
          </p>

          {/* Feature Cards */}

          <div className="grid grid-cols-3 gap-3 md:gap-5 mt-10 w-2/3">
            <FeatureCard
              icon={<Rocket size={32} />}
              title="Track"
              subtitle="Progress"
            />

            <FeatureCard
              icon={<ChartNoAxesColumnIncreasing size={32} />}
              title="View"
              subtitle="Reports"
            />

            <FeatureCard
              icon={<Trophy size={32} />}
              title="Achieve"
              subtitle="Goals"
            />
          </div>
        </section>

        {/* RIGHT LOGIN SECTION */}

        <section className="w-full max-w-[500px] lg:w-[42%] xl:w-[44%]">
          {/* Gradient Border */}

          <div className="relative p-[1px] rounded-[26px] bg-gradient-to-br from-gray-500 via-orange-500/50 to-orange-600 shadow-[0_0_30px_rgba(255,87,34,0.15)]">
            <div className="bg-[#111124]/95 backdrop-blur-xl rounded-[25px] px-5 py-5 md:px-7 md:py-5">
              {/* Logo */}

              <div className="flex flex-col items-center mb-3">
                <video
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-24 h-24 object-contain block"
                >
                  <source src={logoVideo} type="video/mp4" />
                </video>
                <div className="flex items-center px-3  w-fit">
                  <h1 className="text-white text-2xl font-semibold tracking-tight">
                    A
                    <span className="text-orange-500 text-sm align-super font-bold">
                      2
                    </span>
                    <span className="ml-1">Technologies</span>
                  </h1>
                </div>

                <p className="text-gray-400 text-sm md:text-base mt-1">
                  Intern Management Portal
                </p>
              </div>

              {/* Divider */}

              <div className="flex items-center gap-3 my-4">
                <div className="h-px bg-gray-700 flex-1" />

                <div className="w-20 h-1 bg-orange-500 rounded-full" />

                <div className="h-px bg-gray-700 flex-1" />
              </div>

              {/* Login Form */}

              <form onSubmit={handleSubmit}>
                {/* Email */}

                <div className="mb-4">
                  <label className="flex items-center gap-3 text-base font-medium mb-2">
                    <Mail size={21} />
                    Email Address
                  </label>

                  <input
                    type="email"
                    placeholder="Enter your email address"
                    className="input input-bordered w-full h-12 min-h-12 bg-transparent border-gray-600 rounded-xl text-sm text-white placeholder:text-gray-500 focus:border-orange-500 focus:outline-none"
                    required
                  />
                </div>

                {/* Password */}

                <div className="mb-4">
                  <label className="flex items-center gap-3 text-base font-medium mb-2">
                    <Lock size={21} />
                    Password
                  </label>

                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      className="input input-bordered w-full h-12 min-h-12 bg-transparent border-gray-600 rounded-xl text-sm text-white placeholder:text-gray-500 focus:border-orange-500 focus:outline-none pr-12"
                      required
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? <Eye size={19} /> : <EyeOff size={19} />}
                    </button>
                  </div>
                </div>

                {/* Remember Me / Forgot Password */}

                <div className="flex items-center justify-between gap-3 mb-5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="checkbox checkbox-warning checkbox-sm rounded-md"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                    />

                    <span className="text-sm text-gray-300">Remember me</span>
                  </label>
                </div>

                {/* Sign In Button */}

                <button
                  type="submit"
                  className="btn w-full h-12 min-h-12 border-none rounded-xl bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-500 hover:to-orange-400 text-white text-base font-bold shadow-lg transition-all"
                >
                  <LogIn size={21} />
                  Sign In
                </button>
              </form>

              {/* OR Divider */}

              <div className="flex items-center gap-4 my-4">
                <div className="h-px bg-gray-600 flex-1" />

                <span className="text-gray-400 text-sm">or</span>

                <div className="h-px bg-gray-600 flex-1" />
              </div>

              {/* Google Login */}

              <div id="googleBtn" className="flex justify-center"></div>

              {/* Register */}

              <div className="text-center mt-5 text-gray-400 text-sm">
                New intern?{" "}
                <button
                  type="button"
                  className="text-orange-500 font-semibold hover:text-orange-400 transition-colors"
                >
                  Register with invitation
                  <ArrowRight className="inline ml-1" size={17} />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
    </div>
  );
}

/* Feature Card Component */

interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}

function FeatureCard({ icon, title, subtitle }: FeatureCardProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 bg-white/[0.04] border border-white/10 rounded-2xl py-4 px-2 hover:border-orange-500/60 hover:bg-orange-500/5 transition-all duration-300">
      <div className="text-orange-500">{icon}</div>

      <p className="text-center text-sm md:text-base font-medium">
        {title}

        <br />

        {subtitle}
      </p>
    </div>
  );
}
