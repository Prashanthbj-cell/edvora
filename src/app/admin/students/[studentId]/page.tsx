
"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Student = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
};

type Subscription = {
  course_id: string;
  status: string;
  starts_at: string | null;
  ends_at: string | null;
  duration_label: string | null;
};

type Course = {
  id: string;
  title: string;
};

type Video = {
  id: string;
  course_id: string;
  title: string;
};

type Progress = {
  video_id: string;
  completed_at: string;
};

type CourseReport = {
  id: string;
  title: string;
  subscriptionStatus: string;
  completed: number;
  total: number;
  percentage: number;
  completedVideos: {
    id: string;
    title: string;
    completedAt: string;
  }[];
  pendingVideos: {
    id: string;
    title: string;
  }[];
};

export default function StudentProfilePage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const { studentId } = use(params);
  const router = useRouter();

  const [student, setStudent] = useState<Student | null>(null);
  const [reports, setReports] = useState<CourseReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: adminProfile, error: adminError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (adminError || adminProfile?.role !== "admin") {
        router.replace("/dashboard");
        return;
      }

      const { data: studentData, error: studentError } = await supabase
        .from("profiles")
        .select("id, full_name, email, phone")
        .eq("id", studentId)
        .eq("role", "student")
        .single();

      if (studentError || !studentData) {
        throw new Error("Student profile not found.");
      }

      setStudent(studentData);

      const { data: subscriptionData, error: subscriptionError } =
        await supabase
          .from("course_subscriptions")
          .select("course_id, status, starts_at, ends_at, duration_label")
          .eq("user_id", studentId);

      if (subscriptionError) throw subscriptionError;

      const subscriptions = (subscriptionData || []) as Subscription[];
      const now = new Date();

      const activeSubscriptions = subscriptions.filter((sub) => {
        if (sub.status !== "active") return false;

        const start = sub.starts_at ? new Date(sub.starts_at) : null;
        const end = sub.ends_at ? new Date(sub.ends_at) : null;

        return (!start || start <= now) && (!end || end >= now);
      });

      const courseIds = [...new Set(
        activeSubscriptions.map((sub) => sub.course_id)
      )];

      if (courseIds.length === 0) {
        setReports([]);
        return;
      }

      const [
        coursesResult,
        videosResult,
        progressResult,
      ] = await Promise.all([
        supabase
          .from("courses")
          .select("id, title")
          .in("id", courseIds),

        supabase
          .from("course_videos")
          .select("id, course_id, title")
          .in("course_id", courseIds)
          .eq("is_published", true),

        supabase
          .from("course_video_progress")
          .select("video_id, completed_at")
          .eq("user_id", studentId),
      ]);

      if (coursesResult.error) throw coursesResult.error;
      if (videosResult.error) throw videosResult.error;
      if (progressResult.error) throw progressResult.error;

      const courses = (coursesResult.data || []) as Course[];
      const videos = (videosResult.data || []) as Video[];
      const progress = (progressResult.data || []) as Progress[];

      const progressMap = new Map(
        progress.map((item) => [item.video_id, item.completed_at])
      );

      const courseReports: CourseReport[] = courses.map((course) => {
        const courseVideos = videos.filter(
          (video) => video.course_id === course.id
        );

        const completedVideos = courseVideos
          .filter((video) => progressMap.has(video.id))
          .map((video) => ({
            id: video.id,
            title: video.title,
            completedAt: progressMap.get(video.id)!,
          }))
          .sort(
            (a, b) =>
              new Date(b.completedAt).getTime() -
              new Date(a.completedAt).getTime()
          );

        const pendingVideos = courseVideos
          .filter((video) => !progressMap.has(video.id))
          .map((video) => ({
            id: video.id,
            title: video.title,
          }));

        const total = courseVideos.length;
        const completed = completedVideos.length;

        const subscription = activeSubscriptions.find(
          (sub) => sub.course_id === course.id
        );

        return {
          id: course.id,
          title: course.title,
          subscriptionStatus: subscription?.duration_label || "Active",
          completed,
          total,
          percentage:
            total > 0 ? Math.round((completed / total) * 100) : 0,
          completedVideos,
          pendingVideos,
        };
      });

      setReports(courseReports);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load student profile."
      );
    } finally {
      setLoading(false);
    }
  }, [studentId, router]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProfile();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchProfile]);

  const totalCompleted = reports.reduce(
    (sum, course) => sum + course.completed,
    0
  );

  const totalLessons = reports.reduce(
    (sum, course) => sum + course.total,
    0
  );

  const overallProgress =
    totalLessons > 0
      ? Math.round((totalCompleted / totalLessons) * 100)
      : 0;

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F8FC]">
        <p className="font-semibold text-[#173B70]">
          Loading student profile...
        </p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F8FC]">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link href="/admin" className="text-xl font-bold text-[#173B70]">
            EDVORA
          </Link>

          <Link
            href="/admin/students"
            className="rounded-lg bg-[#173B70] px-5 py-2 text-sm font-semibold text-white"
          >
            ← All Students
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-10">
        {error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
            {error}
          </div>
        ) : student ? (
          <>
            <div className="mb-8">
              <p className="font-semibold tracking-widest text-[#F4B942]">
                STUDENT PROFILE
              </p>

              <h1 className="mt-2 text-3xl font-bold text-[#173B70]">
                {student.full_name || "Unnamed Student"}
              </h1>

              <p className="mt-2 text-gray-500">
                Individual learning and course performance.
              </p>
            </div>

            <div className="mb-8 rounded-2xl bg-[#173B70] p-7 text-white">
              <h2 className="text-xl font-bold">Personal Information</h2>

              <div className="mt-5 grid gap-5 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-blue-200">Full Name</p>
                  <p className="mt-1 font-semibold">
                    {student.full_name || "Not available"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-blue-200">Email</p>
                  <p className="mt-1 break-all font-semibold">
                    {student.email || "Not available"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-blue-200">Mobile Number</p>
                  <p className="mt-1 font-semibold">
                    {student.phone || "Not available"}
                  </p>
                </div>
              </div>
            </div>

            <div className="mb-8 grid gap-4 sm:grid-cols-4">
              <div className="rounded-xl bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Active Courses</p>
                <p className="mt-2 text-3xl font-bold text-[#173B70]">
                  {reports.length}
                </p>
              </div>

              <div className="rounded-xl bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Total Lessons</p>
                <p className="mt-2 text-3xl font-bold text-[#173B70]">
                  {totalLessons}
                </p>
              </div>

              <div className="rounded-xl bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Completed Lessons</p>
                <p className="mt-2 text-3xl font-bold text-green-600">
                  {totalCompleted}
                </p>
              </div>

              <div className="rounded-xl bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Overall Progress</p>
                <p className="mt-2 text-3xl font-bold text-[#173B70]">
                  {overallProgress}%
                </p>
              </div>
            </div>

            <div className="mb-8 rounded-xl bg-white p-6 shadow-sm">
              <div className="mb-3 flex justify-between">
                <h2 className="font-bold text-[#173B70]">
                  Overall Learning Progress
                </h2>
                <span className="font-bold text-[#173B70]">
                  {overallProgress}%
                </span>
              </div>

              <div className="h-4 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-[#173B70]"
                  style={{ width: `${overallProgress}%` }}
                />
              </div>
            </div>

            <h2 className="mb-5 text-xl font-bold text-[#172033]">
              Course-wise Performance
            </h2>

            {reports.length === 0 ? (
              <div className="rounded-xl bg-white p-8 text-center text-gray-500 shadow-sm">
                This student has no currently active course subscriptions.
              </div>
            ) : (
              <div className="space-y-6">
                {reports.map((course) => (
                  <div
                    key={course.id}
                    className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-bold text-[#173B70]">
                          {course.title}
                        </h3>
                        <p className="mt-1 text-xs text-gray-500">
                          Subscription: {course.subscriptionStatus}
                        </p>
                      </div>

                      <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-bold text-[#173B70]">
                        {course.percentage}% completed
                      </span>
                    </div>

                    <div className="mt-5 flex justify-between text-sm">
                      <span className="text-gray-500">
                        {course.completed} of {course.total} lessons completed
                      </span>
                      <span className="font-semibold text-[#173B70]">
                        {course.pendingVideos.length} remaining
                      </span>
                    </div>

                    <div className="mt-2 h-3 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-[#173B70]"
                        style={{ width: `${course.percentage}%` }}
                      />
                    </div>

                    <div className="mt-7 grid gap-6 md:grid-cols-2">
                      <div>
                        <h4 className="mb-3 font-bold text-green-700">
                          <span className="mr-2">✓</span>
                          Completed Lectures ({course.completedVideos.length})
                        </h4>

                        {course.completedVideos.length === 0 ? (
                          <p className="text-sm text-gray-400">
                            No completed lectures yet.
                          </p>
                        ) : (
                          <ul className="space-y-3">
                            {course.completedVideos.map((video) => (
                              <li
                                key={video.id}
                                className="rounded-lg bg-green-50 p-3"
                              >
                                <p className="text-sm font-semibold text-gray-700">
                                  {video.title}
                                </p>
                                <p className="mt-1 text-xs text-gray-500">
                                  Completed: {formatDate(video.completedAt)}
                                </p>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div>
                        <h4 className="mb-3 font-bold text-orange-700">
                          <span className="mr-2">○</span>
                          Pending Lectures ({course.pendingVideos.length})
                        </h4>

                        {course.pendingVideos.length === 0 ? (
                          <p className="text-sm text-gray-400">
                            All published lectures completed.
                          </p>
                        ) : (
                          <ul className="space-y-3">
                            {course.pendingVideos.map((video) => (
                              <li
                                key={video.id}
                                className="rounded-lg bg-orange-50 p-3 text-sm text-gray-700"
                              >
                                {video.title}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : null}
      </section>

      <footer className="bg-[#172033] px-5 py-7 text-center text-sm text-gray-300">
        <p className="font-semibold text-white">EDVORA</p>
        <p className="mt-2">LEARN · GROW · EXCEL</p>
        <p className="mt-3">© 2026 EDVORA. All rights reserved.</p>
      </footer>
    </main>
  );
}
