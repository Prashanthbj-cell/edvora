
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Announcement = {
  id: string;
  title: string;
  content: string;
  category: string;
  priority: "normal" | "important" | "urgent";
  publish_at: string | null;
  created_at: string;
};

export default function DashboardPage() {
  const router = useRouter();

  const [userName, setUserName] = useState("Student");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [videoCount, setVideoCount] = useState(0);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [announcementLoading, setAnnouncementLoading] = useState(true);

  useEffect(() => {
    const checkUser = async () => {
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        router.replace("/login");
        return;
      }

      setUserName(data.user.user_metadata?.full_name || "Student");
      setEmail(data.user.email || "");

      const { count, error: videoError } = await supabase
        .from("course_videos")
        .select("id", { count: "exact", head: true })
        .eq("is_published", true);

      if (!videoError) {
        setVideoCount(count || 0);
      }

      const now = new Date().toISOString();

      const { data: announcementData, error: announcementError } =
        await supabase
          .from("announcements")
          .select(
            "id, title, content, category, priority, publish_at, created_at"
          )
          .eq("status", "published")
          .lte("publish_at", now)
          .or(`expires_at.is.null,expires_at.gt.${now}`)
          .order("publish_at", { ascending: false })
          .limit(5);

      if (!announcementError) {
        setAnnouncements((announcementData || []) as Announcement[]);
      } else {
        console.error("Announcement loading error:", announcementError.message);
      }

      setAnnouncementLoading(false);
      setLoading(false);
    };

    checkUser();

    const { data: authListener } =
      supabase.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT") {
          router.replace("/login");
        }
      });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace("/login");
  };

  const formatDate = (date: string | null) => {
    if (!date) return "Recently published";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const priorityStyle = (priority: string) => {
    if (priority === "urgent") {
      return "bg-red-100 text-red-700";
    }

    if (priority === "important") {
      return "bg-amber-100 text-amber-700";
    }

    return "bg-blue-100 text-blue-700";
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F8FC]">
        <p className="text-lg font-semibold text-[#173B70]">
          Loading EDVORA...
        </p>
      </div>
    );
  }

  const courses = [
    {
      name: "CSIR-NET",
      description: "Life Sciences",
      icon: "🧬",
      color: "bg-blue-100",
      href: "/courses?category=CSIR-NET",
    },
    {
      name: "GATE",
      description: "Biotechnology",
      icon: "🎓",
      color: "bg-yellow-100",
      href: "/courses?category=GATE",
    },
    {
      name: "DBT-BET",
      description: "Biotechnology",
      icon: "🧪",
      color: "bg-teal-100",
      href: "/courses?category=DBT-BET",
    },
    {
      name: "ICMR",
      description: "Research Fellowship",
      icon: "🩺",
      color: "bg-purple-100",
      href: "/courses?category=ICMR",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5F8FC]">
      <header className="sticky top-0 z-50 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3">
          <Link href="/">
            <Image
              src="/edvora-logo.png"
              alt="EDVORA Logo"
              width={180}
              height={60}
              priority
              className="h-12 w-auto object-contain"
            />
          </Link>

          <nav className="hidden items-center gap-6 font-medium text-gray-600 md:flex">
            <Link href="/dashboard" className="text-[#173B70]">
              Dashboard
            </Link>
            <Link href="/courses" className="hover:text-[#173B70]">
              Explore Courses
            </Link>
            <Link href="/my-courses" className="hover:text-[#173B70]">
              My Courses
            </Link>
            <a href="#tests" className="hover:text-[#173B70]">
              Tests
            </a>
            <a href="#resources" className="hover:text-[#173B70]">
              Resources
            </a>
          </nav>

          <button
            onClick={handleLogout}
            className="rounded-lg bg-[#173B70] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#102b52]"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8">
        <section className="mb-8 rounded-2xl bg-[#173B70] p-7 text-white shadow-lg md:p-10">
          <p className="mb-2 text-sm font-medium tracking-widest text-[#F4B942]">
            LEARN · GROW · EXCEL
          </p>

          <h1 className="text-3xl font-bold md:text-4xl">
            Welcome back, {userName}! 👋
          </h1>

          <p className="mt-3 max-w-xl text-blue-100">
            Your learning journey continues here. Explore courses,
            prepare for examinations and achieve your goals with EDVORA.
          </p>

          <p className="mt-5 text-sm text-blue-200">{email}</p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/courses"
              className="rounded-lg bg-[#F4B942] px-6 py-3 font-bold text-[#172033] hover:bg-yellow-300"
            >
              Explore All Courses →
            </Link>

            <Link
              href="/my-courses"
              className="rounded-lg border border-white px-6 py-3 font-bold text-white hover:bg-white hover:text-[#173B70]"
            >
              Go to My Courses
            </Link>
          </div>
        </section>

        <section className="mb-10">
          <h2 className="mb-5 text-2xl font-bold text-[#172033]">
            Your Learning Overview
          </h2>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
              <p className="text-sm text-gray-500">Available Courses</p>
              <h3 className="mt-3 text-3xl font-bold text-[#173B70]">4</h3>
            </div>

            <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
              <p className="text-sm text-gray-500">Video Lectures</p>
              <h3 className="mt-3 text-3xl font-bold text-[#173B70]">
                {videoCount}
              </h3>
            </div>

            <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
              <p className="text-sm text-gray-500">Practice Tests</p>
              <h3 className="mt-3 text-2xl font-bold text-[#173B70]">
                Coming Soon
              </h3>
            </div>

            <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
              <p className="text-sm text-gray-500">Learning Progress</p>
              <h3 className="mt-3 text-3xl font-bold text-[#173B70]">0%</h3>
            </div>
          </div>
        </section>

        <section className="mb-10">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-2xl font-bold text-[#172033]">
              My Courses
            </h2>

            <Link
              href="/my-courses"
              className="font-semibold text-[#173B70] hover:underline"
            >
              View All →
            </Link>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
            <p className="text-gray-600">
              View your subscribed courses, access lectures and download
              study materials.
            </p>

            <Link
              href="/my-courses"
              className="mt-5 inline-block rounded-lg bg-[#173B70] px-6 py-3 font-semibold text-white hover:bg-[#102B52]"
            >
              Open My Courses
            </Link>
          </div>
        </section>

        <section id="courses" className="mb-10">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-2xl font-bold text-[#172033]">
              Explore Courses
            </h2>

            <Link
              href="/courses"
              className="font-semibold text-[#173B70] hover:underline"
            >
              View All →
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {courses.map((course) => (
              <div
                key={course.name}
                className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div
                  className={`mb-5 flex h-14 w-14 items-center justify-center rounded-xl text-3xl ${course.color}`}
                >
                  {course.icon}
                </div>

                <h3 className="text-xl font-bold text-[#173B70]">
                  {course.name}
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  {course.description}
                </p>

                <Link
                  href={course.href}
                  className="mt-6 block w-full rounded-lg border border-[#173B70] py-2 text-center font-semibold text-[#173B70] transition hover:bg-[#173B70] hover:text-white"
                >
                  Explore Course
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-10 grid gap-6 md:grid-cols-2">
          <div id="tests" className="rounded-xl bg-white p-7 shadow-sm">
            <div className="mb-4 text-3xl">📝</div>
            <h3 className="text-xl font-bold text-[#173B70]">
              Tests & Mock Exams
            </h3>
            <p className="mt-2 text-sm leading-6 text-gray-500">
              Practice with topic-wise tests, previous-year questions
              and full-length mock examinations.
            </p>
            <p className="mt-5 font-semibold text-[#F4B942]">
              Coming Soon
            </p>
          </div>

          <div id="resources" className="rounded-xl bg-white p-7 shadow-sm">
            <div className="mb-4 text-3xl">📚</div>
            <h3 className="text-xl font-bold text-[#173B70]">
              Study Materials
            </h3>
            <p className="mt-2 text-sm leading-6 text-gray-500">
              Access notes, PDFs, reference materials and learning
              resources for your examinations.
            </p>
            <Link
              href="/materials"
              className="mt-5 inline-block font-semibold text-[#173B70] hover:underline"
            >
              View Study Materials →
            </Link>
          </div>
        </section>

        {/* LIVE ANNOUNCEMENTS */}
        <section className="mb-10">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold tracking-widest text-[#F4B942]">
                STAY UPDATED
              </p>
              <h2 className="mt-1 text-2xl font-bold text-[#173B70]">
                📢 Announcements
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Latest updates and important information from EDVORA.
              </p>
            </div>

            <button
              onClick={() => window.location.reload()}
              className="rounded-lg border border-[#173B70] px-4 py-2 text-sm font-semibold text-[#173B70] hover:bg-blue-50"
            >
              ↻ Refresh
            </button>
          </div>

          {announcementLoading ? (
            <div className="rounded-xl bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
              Loading announcements...
            </div>
          ) : announcements.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center">
              <div className="text-4xl">📢</div>
              <h3 className="mt-3 font-bold text-[#173B70]">
                No announcements yet
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                New announcements from EDVORA will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {announcements.map((announcement) => (
                <article
                  key={announcement.id}
                  className={`rounded-xl border bg-white p-5 shadow-sm ${
                    announcement.priority === "urgent"
                      ? "border-red-200"
                      : announcement.priority === "important"
                        ? "border-amber-200"
                        : "border-gray-100"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#173B70]">
                      {announcement.category}
                    </span>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${priorityStyle(
                        announcement.priority
                      )}`}
                    >
                      {announcement.priority.toUpperCase()}
                    </span>

                    <span className="text-xs text-gray-400">
                      {formatDate(announcement.publish_at)}
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-bold text-[#173B70]">
                    {announcement.title}
                  </h3>

                  <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-gray-600">
                    {announcement.content}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="mt-12 bg-[#172033] px-5 py-7 text-center text-sm text-gray-300">
        <p className="font-semibold text-white">EDVORA</p>
        <p className="mt-2">LEARN · GROW · EXCEL</p>
        <p className="mt-3">© 2026 EDVORA. All rights reserved.</p>
      </footer>
    </div>
  );
}
