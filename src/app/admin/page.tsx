
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { supabase } from "@/lib/supabase";

type Analytics = {
  students: number;
  courses: number;
  videos: number;
  subscriptions: number;
  pendingRequests: number;
  completedLessons: number;
  courseEnrolments: {
    id: string;
    title: string;
    students: number;
  }[];
};

const emptyAnalytics: Analytics = {
  students: 0,
  courses: 0,
  videos: 0,
  subscriptions: 0,
  pendingRequests: 0,
  completedLessons: 0,
  courseEnrolments: [],
};

export default function AdminPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState<Analytics>(emptyAnalytics);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState("");

  useEffect(() => {
    const checkAdmin = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: profile, error } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .single();

      if (error || profile?.role !== "admin") {
        router.replace("/dashboard");
        return;
      }

      setName(profile.full_name || "Administrator");
      setLoading(false);

      await fetchAnalytics();
    };

    const fetchAnalytics = async () => {
      setAnalyticsLoading(true);
      setAnalyticsError("");

      try {
        const [
          studentsResult,
          coursesResult,
          videosResult,
          requestsResult,
          subscriptionsResult,
          progressResult,
        ] = await Promise.all([
          supabase
            .from("profiles")
            .select("id", { count: "exact", head: true })
            .eq("role", "student"),

          supabase
            .from("courses")
            .select("id, title", { count: "exact" })
            .eq("is_published", true),

          supabase
            .from("course_videos")
            .select("id", { count: "exact", head: true })
            .eq("is_published", true),

          supabase
            .from("course_access_requests")
            .select("id", { count: "exact", head: true })
            .eq("status", "pending"),

          supabase
            .from("course_subscriptions")
            .select("course_id, starts_at, ends_at, status")
            .eq("status", "active"),

          supabase
            .from("course_video_progress")
            .select("id", { count: "exact", head: true }),
        ]);

        const results = [
          studentsResult,
          coursesResult,
          videosResult,
          requestsResult,
          subscriptionsResult,
          progressResult,
        ];

        const failed = results.find((result) => result.error);

        if (failed?.error) {
          throw new Error(failed.error.message);
        }

        const now = new Date();

        const activeSubscriptions = (subscriptionsResult.data || []).filter(
          (subscription) => {
            const start = subscription.starts_at
              ? new Date(subscription.starts_at)
              : null;

            const end = subscription.ends_at
              ? new Date(subscription.ends_at)
              : null;

            return (
              (!start || start <= now) &&
              (!end || end >= now)
            );
          }
        );

        const courseList = coursesResult.data || [];

        const courseEnrolments = courseList.map((course) => ({
          id: course.id,
          title: course.title,
          students: activeSubscriptions.filter(
            (subscription) => subscription.course_id === course.id
          ).length,
        }));

        setAnalytics({
          students: studentsResult.count || 0,
          courses: coursesResult.count || 0,
          videos: videosResult.count || 0,
          subscriptions: activeSubscriptions.length,
          pendingRequests: requestsResult.count || 0,
          completedLessons: progressResult.count || 0,
          courseEnrolments: courseEnrolments.sort(
            (a, b) => b.students - a.students
          ),
        });
      } catch (error) {
        setAnalyticsError(
          error instanceof Error
            ? error.message
            : "Unable to load analytics."
        );
      } finally {
        setAnalyticsLoading(false);
      }
    };

    checkAdmin();
  }, [router]);

  const logout = async () => {
    await supabase.auth.signOut();
    router.replace("/login");
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F8FC]">
        <p className="font-semibold text-[#173B70]">
          Checking administrator access...
        </p>
      </div>
    );
  }

  const sections = [
    {
      icon: "📚",
      title: "Manage Courses",
      description: "Create and organise examination courses.",
      link: "/admin/courses",
    },
    {
      icon: "📖",
      title: "Manage Units",
      description: "Create and organise units within each course.",
      link: "/admin/units",
    },
    {
      icon: "📝",
      title: "Manage Topics",
      description: "Organise topics under individual course units.",
      link: "/admin/topics",
    },
    {
      icon: "🎥",
      title: "Video Lectures",
      description: "Manage lectures and learning videos.",
      link: "/admin/videos",
    },
    {
      icon: "📄",
      title: "Study Materials",
      description: "Upload notes and PDF resources.",
      link: "/admin/materials",
    },
    {
      icon: "🎓",
      title: "Subscriptions",
      description: "Review and approve student course requests.",
      link: "/admin/subscriptions",
    },
    {
      icon: "👨‍🎓",
      title: "Students",
      description: "View and manage registered students.",
      link: "/admin/students",
    },
    {
      icon: "📢",
      title: "Announcements",
      description: "Publish important student updates.",
      link: "/admin/announcements",
    },
    {
      icon: "📋",
      title: "Tests & Quizzes",
      description: "Create tests and practice questions.",
      link: "/admin/tests",
    },
    {
      icon: "👤",
      title: "My Courses",
      description: "Access courses subscribed to your account.",
      link: "/my-courses",
    },
  ];

  const statCards = [
    {
      title: "Registered Students",
      value: analytics.students,
      icon: "👨‍🎓",
      color: "bg-blue-50",
    },
    {
      title: "Published Courses",
      value: analytics.courses,
      icon: "📚",
      color: "bg-yellow-50",
    },
    {
      title: "Video Lectures",
      value: analytics.videos,
      icon: "🎥",
      color: "bg-purple-50",
    },
    {
      title: "Active Subscriptions",
      value: analytics.subscriptions,
      icon: "🎓",
      color: "bg-green-50",
    },
    {
      title: "Pending Requests",
      value: analytics.pendingRequests,
      icon: "⏳",
      color: "bg-orange-50",
    },
    {
      title: "Completed Lessons",
      value: analytics.completedLessons,
      icon: "✅",
      color: "bg-teal-50",
    },
  ];

  return (
    <main className="min-h-screen bg-[#F5F8FC]">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3">
          <Link href="/dashboard">
            <Image
              src="/edvora-logo.png"
              alt="EDVORA"
              width={180}
              height={60}
              className="h-12 w-auto object-contain"
            />
          </Link>

          <div className="flex items-center gap-4">
            <Link
              href="/my-courses"
              className="text-sm font-semibold text-[#173B70] hover:text-[#F4B942]"
            >
              My Courses
            </Link>

            <button
              onClick={logout}
              className="rounded-lg bg-[#173B70] px-5 py-2 text-sm font-semibold text-white"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-10">
        <div className="mb-9">
          <p className="font-semibold tracking-widest text-[#F4B942]">
            EDVORA ADMINISTRATION
          </p>

          <h1 className="mt-2 text-3xl font-bold text-[#173B70]">
            Welcome, {name}!
          </h1>

          <p className="mt-3 text-gray-500">
            Manage your educational platform from one place.
          </p>
        </div>

        <div className="mb-9 rounded-2xl bg-[#173B70] p-7 text-white">
          <p className="text-sm font-semibold text-[#F4B942]">
            ADMINISTRATOR CONTROL PANEL
          </p>

          <h2 className="mt-3 text-2xl font-bold">
            EDVORA Management System
          </h2>

          <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100">
            Create courses, organise units and topics, upload educational
            resources, manage subscriptions and oversee your students.
          </p>
        </div>

        <div className="mb-10">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#172033]">
                Platform Analytics
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                An overview of your EDVORA platform.
              </p>
            </div>

            <button
              onClick={() => window.location.reload()}
              className="rounded-lg border border-[#173B70] px-4 py-2 text-sm font-semibold text-[#173B70] hover:bg-blue-50"
            >
              ↻ Refresh Analytics
            </button>
          </div>

          {analyticsLoading ? (
            <div className="rounded-xl bg-white p-8 text-center text-sm font-semibold text-[#173B70] shadow-sm">
              Loading platform analytics...
            </div>
          ) : analyticsError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
              Unable to load analytics: {analyticsError}
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {statCards.map((card) => (
                  <div
                    key={card.title}
                    className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-500">
                          {card.title}
                        </p>
                        <p className="mt-2 text-3xl font-bold text-[#173B70]">
                          {card.value.toLocaleString("en-IN")}
                        </p>
                      </div>

                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-xl text-2xl ${card.color}`}
                      >
                        {card.icon}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-7 rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-bold text-[#173B70]">
                  Course-wise Student Enrolment
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  Number of currently active subscriptions in each published
                  course.
                </p>

                {analytics.courseEnrolments.length === 0 ? (
                  <p className="mt-5 text-sm text-gray-500">
                    No published courses available.
                  </p>
                ) : (
                  <div className="mt-5 space-y-5">
                    {analytics.courseEnrolments.map((course) => {
                      const maximum = Math.max(
                        ...analytics.courseEnrolments.map(
                          (item) => item.students
                        ),
                        1
                      );

                      const percentage =
                        (course.students / maximum) * 100;

                      return (
                        <div key={course.id}>
                          <div className="mb-2 flex items-center justify-between gap-3">
                            <p className="text-sm font-semibold text-gray-700">
                              {course.title}
                            </p>
                            <p className="text-sm font-bold text-[#173B70]">
                              {course.students} students
                            </p>
                          </div>

                          <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                            <div
                              className="h-full rounded-full bg-[#173B70] transition-all"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <h2 className="mb-5 text-xl font-bold text-[#172033]">
          Platform Management
        </h2>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((section) => (
            <Link
              key={section.title}
              href={section.link}
              className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="text-3xl">{section.icon}</div>

              <h3 className="mt-4 text-lg font-bold text-[#173B70]">
                {section.title}
              </h3>

              <p className="mt-2 text-sm leading-6 text-gray-500">
                {section.description}
              </p>

              <p className="mt-5 text-sm font-semibold text-[#173B70]">
                Open →
              </p>
            </Link>
          ))}
        </div>
      </section>

      <footer className="bg-[#172033] px-5 py-7 text-center text-sm text-gray-300">
        <p className="font-semibold text-white">EDVORA</p>
        <p className="mt-2">LEARN · GROW · EXCEL</p>
        <p className="mt-3">© 2026 EDVORA. All rights reserved.</p>
      </footer>
    </main>
  );
}
