
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Image from "next/image";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();

  const [register, setRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      if (register) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name,
              mobile: mobile,
            },
          },
        });

        if (error) throw error;

        if (data.session) {
          router.push("/dashboard");
        } else {
          setMessage(
            "Registration successful! Please verify your email before logging in."
          );
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        // Get the logged-in user's profile and role
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", data.user.id)
          .single();

        if (profileError) {
          throw new Error(
            "Unable to verify your account role. Please contact the administrator."
          );
        }

        // Redirect according to account role
        if (profile.role === "admin") {
          router.replace("/admin");
        } else {
          router.replace("/dashboard");
        }
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F8FC] p-5">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl md:grid-cols-2">

        <section className="flex flex-col justify-center bg-[#173B70] p-8 text-white sm:p-12">
          <Link href="/" className="mb-5 inline-block w-fit rounded-xl bg-white p-3">
            <Image
              src="/edvora-logo.png"
              alt="EDVORA Logo"
              width={220}
              height={80}
              priority
              className="h-16 w-auto object-contain"
            />
          </Link>

          <p className="mt-2 font-semibold tracking-widest text-[#F4B942]">
            LEARN · GROW · EXCEL
          </p>

          <h2 className="mt-16 text-4xl font-bold">
            Your future starts with learning.
          </h2>

          <p className="mt-6 leading-7 text-blue-100">
            Learn from experts, access quality courses and achieve
            your academic goals with EDVORA.
          </p>
        </section>

        <section className="p-8 sm:p-12">
          <h2 className="text-3xl font-bold text-[#173B70]">
            {register ? "Create Account" : "Welcome Back"}
          </h2>

          <p className="mt-2 text-gray-500">
            {register
              ? "Join EDVORA today."
              : "Login to continue learning."}
          </p>

          <div className="mt-8 flex rounded-xl bg-gray-100 p-1">
            <button
              type="button"
              onClick={() => {
                setRegister(false);
                setMessage("");
              }}
              className={`w-1/2 rounded-lg py-3 font-semibold ${
                !register
                  ? "bg-[#173B70] text-white"
                  : "text-gray-600"
              }`}
            >
              Login
            </button>

            <button
              type="button"
              onClick={() => {
                setRegister(true);
                setMessage("");
              }}
              className={`w-1/2 rounded-lg py-3 font-semibold ${
                register
                  ? "bg-[#173B70] text-white"
                  : "text-gray-600"
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {register && (
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                  className="w-full rounded-xl border p-3 outline-none focus:border-[#173B70]"
                />
              </div>
            )}

            {register && (
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="10-digit mobile number"
                  pattern="[0-9]{10}"
                  required
                  className="w-full rounded-xl border p-3 outline-none focus:border-[#173B70]"
                />
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
                className="w-full rounded-xl border p-3 outline-none focus:border-[#173B70]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Password
              </label>

              <div className="flex rounded-xl border focus-within:border-[#173B70]">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  minLength={8}
                  required
                  className="w-full rounded-xl p-3 outline-none"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="px-3 text-sm font-semibold text-[#173B70]"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {!register && (
              <div className="text-right">
                <button
                  type="button"
                  onClick={() =>
                    setMessage("Password reset functionality is coming next.")
                  }
                  className="text-sm text-[#173B70] hover:underline"
                >
                  Forgot Password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#173B70] py-4 font-bold text-white transition hover:bg-[#102D57] disabled:opacity-60"
            >
              {loading
                ? "Please wait..."
                : register
                  ? "Create Account"
                  : "Login"}
            </button>

            {message && (
              <p className="rounded-lg bg-blue-50 p-3 text-sm text-[#173B70]">
                {message}
              </p>
            )}
          </form>

          <p className="mt-8 text-center text-xs text-gray-400">
            © 2026 EDVORA. All rights reserved.
          </p>
        </section>
      </div>
    </main>
  );
}
