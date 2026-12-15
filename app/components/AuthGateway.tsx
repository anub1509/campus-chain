"use client";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, Loader2, Mail, Shield } from "lucide-react";
import { supabase } from "../lib/supabase";

interface Props {
  onBack: () => void;
}

export default function AuthGateway({ onBack }: Props) {
  const [authTab, setAuthTab] = useState<"dtu" | "gmail">("dtu");
  const [email, setEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [step, setStep] = useState<"enter-email" | "verify-otp">("enter-email");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }

    if (authTab === "dtu" && !cleanEmail.endsWith("@dtu.ac.in")) {
      setError("Please enter your official @dtu.ac.in email, or switch to the Gmail tab.");
      return;
    }

    setLoading(true);
    try {
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          shouldCreateUser: true,
        },
      });

      if (otpError) throw otpError;

      setStep("verify-otp");
      setMessage(`We sent a 6-digit login code to ${cleanEmail}. Check your inbox or spam folder.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send login code.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (otpCode.trim().length < 6) {
      setError("Enter the 6-digit code sent to your email.");
      return;
    }

    setLoading(true);
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: otpCode.trim(),
        type: "email",
      });

      if (verifyError) throw verifyError;
      // onAuthStateChange in app/page.tsx handles the session transition automatically
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid or expired code.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleOAuth = async () => {
    setError("");
    setLoading(true);
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (oauthError) throw oauthError;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Google OAuth not enabled yet—use the Email OTP option below."
      );
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0b] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <button
          onClick={onBack}
          className="mb-6 flex items-center gap-2 text-slate-400 hover:text-white font-mono text-xs uppercase tracking-wider cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Welcome
        </button>

        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-8 shadow-2xl">
          <div className="mb-6">
            <p className="font-mono text-xs text-green-400 uppercase tracking-[0.25em] mb-2">
              ◈ Student Authentication
            </p>
            <h2 className="text-2xl font-black text-white uppercase tracking-tight">
              Sign Up or Login
            </h2>
            <p className="text-slate-400 text-xs mt-1.5">
              Choose your institutional DTU mail for a verified student badge, or continue with Gmail.
            </p>
          </div>

          {/* Auth Method Switcher */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-black border border-slate-800 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => {
                setAuthTab("dtu");
                setStep("enter-email");
                setError("");
                setMessage("");
              }}
              className={`py-2.5 rounded-lg font-mono text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                authTab === "dtu"
                  ? "bg-green-500 text-black font-black"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              DTU Mail
            </button>

            <button
              type="button"
              onClick={() => {
                setAuthTab("gmail");
                setStep("enter-email");
                setError("");
                setMessage("");
              }}
              className={`py-2.5 rounded-lg font-mono text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                authTab === "gmail"
                  ? "bg-green-500 text-black font-black"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              Gmail
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
              {error}
            </div>
          )}

          {message && (
            <div className="mb-4 p-3 rounded-lg bg-green-500/10 border border-green-500/30 text-green-300 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-green-400" />
              <span>{message}</span>
            </div>
          )}

          {step === "enter-email" ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block font-mono text-xs text-slate-400 uppercase mb-1.5">
                  {authTab === "dtu" ? "DTU Webmail Address" : "Gmail Address"}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    authTab === "dtu"
                      ? "anubhav_2k24me001@dtu.ac.in"
                      : "yourname@gmail.com"
                  }
                  className="w-full bg-black border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-green-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-green-500 hover:bg-green-400 disabled:opacity-60 text-black font-black uppercase tracking-widest text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Send 6-Digit Verification Code
              </button>

              {authTab === "gmail" && (
                <>
                  <div className="relative my-4 flex items-center justify-center">
                    <div className="border-t border-slate-800 w-full" />
                    <span className="bg-slate-950 px-3 font-mono text-[10px] text-slate-500 uppercase">
                      or
                    </span>
                    <div className="border-t border-slate-800 w-full" />
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleOAuth}
                    disabled={loading}
                    className="w-full py-3 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
                  >
                    Continue with Google Account
                  </button>
                </>
              )}
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block font-mono text-xs text-slate-400 uppercase mb-1.5">
                  Enter 6-Digit OTP Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="123456"
                  className="w-full bg-black border border-green-500/50 rounded-xl px-4 py-3 text-center font-mono text-xl tracking-[0.5em] text-green-400 focus:outline-none focus:border-green-400"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-green-500 hover:bg-green-400 disabled:opacity-60 text-black font-black uppercase tracking-widest text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Verify & Enter CampusChain
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep("enter-email");
                  setOtpCode("");
                  setError("");
                }}
                className="w-full text-center font-mono text-xs text-slate-500 hover:text-slate-300 cursor-pointer"
              >
                Use a different email
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}