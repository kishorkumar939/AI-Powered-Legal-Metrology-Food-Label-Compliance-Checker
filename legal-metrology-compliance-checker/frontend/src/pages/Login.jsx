import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setError(null);

    if (!username || !password) {
      setError("Please fill in both username and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      await login(username, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Failed to log in.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickLogin = async (demoUser, demoPass) => {
    setUsername(demoUser);
    setPassword(demoPass);
    setIsSubmitting(true);
    setError(null);
    try {
      await login(demoUser, demoPass);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Failed to log in.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[85vh] items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6 rounded-2xl border border-slate-800/80 bg-slate-900/60 p-8 shadow-2xl backdrop-blur-xl">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 font-bold text-white shadow-lg shadow-blue-500/25">
            LM
          </div>
          <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-100">
            Sign In to your Account
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Access your AI-powered Legal Metrology & QA Compliance Suite
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-900/50 bg-rose-950/30 p-3.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        {/* Quick Demo Access Buttons */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Demo Credentials
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleQuickLogin("qa auditor", "password123")}
              className="flex-1 rounded-lg border border-indigo-500/40 bg-indigo-950/40 py-1.5 font-bold text-indigo-300 hover:bg-indigo-900/50 transition-all text-[11px]"
            >
              QA Specialist
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin("standard user", "password123")}
              className="flex-1 rounded-lg border border-slate-700 bg-slate-900 py-1.5 font-medium text-slate-300 hover:bg-slate-800 transition-all text-[11px]"
            >
              Standard User
            </button>
          </div>
        </div>

        <form className="mt-4 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Username or Email
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. qa auditor"
              className="mt-1.5 w-full rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3 text-xs font-semibold uppercase tracking-wider text-white shadow-lg shadow-blue-600/30 transition-all hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50"
          >
            {isSubmitting ? "Authenticating..." : "Sign In"}
          </button>
        </form>

        <div className="pt-2 text-center text-xs text-slate-400">
          Don't have an account?{" "}
          <Link to="/register" className="font-semibold text-blue-400 hover:underline">
            Register here
          </Link>
        </div>
      </div>
    </div>
  );
}
