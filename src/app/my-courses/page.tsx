
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Subscription = {
  id: string;
  course_id: string;
  status: string;
  starts_at: string | null;
  ends_at: string | null;
};

type Course = {
  id: string;
  title: string;
  description: string | null;
  category: string;
};

type CourseProgress = {
  total: number;
  completed: number;
  percentage: number;
};

export default function MyCoursesPage() {
  const router = useRouter();

  const [courses, setCourses] = useState<Course[]>([]);
  const [progress, setProgress] = useState<
    Record<string, CourseProgress>
  >({});
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [dashboardLink, setDashboardLink] = useState("/dashboard");

  useEffect(() => {
    let cancelled = false;

    async function loadCourses() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();

        if (profileError) throw profileError;

        if (!cancelled) {
          setDashboardLink(
            profile?.role === "admin" ? "/admin" : "/dashboard"
          );
        }

        const { data: subscriptions, error: subscriptionError } =
          await supabase
            .from("course_subscriptions")
            .select("id, course_id, status, starts_at, ends_at")
            .eq("user_id", user.id)
            .eq("status", "active");

        if (subscriptionError) throw subscriptionError;

        const now = Date.now();

        const activeSubscriptions = (subscriptions || []).filter(
          (subscription: Subscription) => {
            const start = subscription.starts_at
              ? new Date(subscription.starts_at).getTime()
              : null;

            const end = subscription.ends_at
              ? new Date(subscription.ends_at).getTime()
              : null;

            return (
              (start === null || start <= now) &&
              (end === null || end > now)
            );
          }
        );

        const courseIds = [
          ...new Set(activeSubscriptions.map((item) => item.course_id)),
        ];

        if (courseIds.length === 0) {
          if (!cancelled) {
            setCourses([]);
            setProgress({});
          }
          return;
        }

        const { data: courseData, error: courseError } = await supabase
          .from("courses")
          .select("id, title, description, category")
          .in("id", courseIds)
          .eq("is_published", true)
          .order("created_at", { ascending: false });

        if (courseError) throw courseError;

        const publishedCourses = courseData || [];
        const publishedCourseIds = publishedCourses.map(
          (course) => course.id
        );

        const progressMap: Record<string, CourseProgress> = {};

        publishedCourses.forEach((course) => {
          progressMap[course.id] = {
            total: 0,
            completed: 0,
            percentage: 0,
          };
        });

        if (publishedCourseIds.length > 0) {
          const { data: videos, error: videoError } = await supabase
            .from("course_videos")
            .select("id, course_id")
            .in("course_id", publishedCourseIds)
            .eq("is_published", true);

          if (videoError) throw videoError;

          const videoIds = (videos || []).map((video) => video.id);

          const { data: completedRecords, error: progressError } =
            videoIds.length > 0
              ? await supabase
                  .from("course_video_progress")
                  .select("video_id")
                  .eq("user_id", user.id)
                  .in("video_id", videoIds)
              : { data: [], error: null };

          if (progressError) throw progressError;

          const completedIds = new Set(
            (completedRecords || []).map((record) => record.video_id)
          );

          publishedCourses.forEach((course) => {
            const courseVideos = (videos || []).filter(
              (video) => video.course_id === course.id
            );

            const total = courseVideos.length;

            const completed = courseVideos.filter((video) =>
              completedIds.has(video.id)
            ).length;

            progressMap[course.id] = {
              total,
              completed,
              percentage:
                total > 0 ? Math.round((completed / total) * 100) : 0,
            };
          });
        }

        if (!cancelled) {
          setCourses(publishedCourses);
          setProgress(progressMap);
        }
      } catch (error) {
        if (!cancelled) {
          setMessage(
            error instanceof Error
              ? error.message
              : "Unable to load your courses."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadCourses();

    return () => {
      cancelled = true;
    };
  }, [router]);

  const totalLessons = Object.values(progress).reduce(
    (sum, item) => sum + item.total,
    0
  );

  const completedLessons = Object.values(progress).reduce(
    (sum, item) => sum + item.completed,
    0
  );

  const remainingLessons = Math.max(
    0,
    totalLessons - completedLessons
  );

  const overallProgress =
    totalLessons > 0
      ? Math.round((completedLessons / totalLessons) * 100)
      : 0;

  if (loading) {
    return (
      <main className="min-h-screen bg-[#F5F8FC] p-10 text-center">
        <p className="font-semibold text-[#173B70]">
          Loading your learning dashboard...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F8FC] px-5 py-10">
      <div className="mx-auto max-w-6xl">
        <Link
          href={dashboardLink}
          className="font-semibold text-[#173B70] hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <div className="mt-8">
          <p className="font-semibold tracking-widest text-[#13B8A6]">
            EDVORA LEARNING
          </p>

          <h1 className="mt-2 text-3xl font-bold text-[#172033]">
            My Learning Dashboard
          </h1>

          <p className="mt-2 text-gray-600">
            Track your lessons, monitor your progress and continue learning.
          </p>
        </div>

        {message && (
          <div className="mt-6 rounded-lg bg-red-50 p-4 text-red-700">
            {message}
          </div>
        )}

        {courses.length === 0 ? (
          <div className="mt-10 rounded-2xl bg-white p-10 text-center shadow-sm">
            <h2 className="text-xl font-bold text-[#173B70]">
              No active courses yet
            </h2>

            <p className="mt-3 text-gray-600">
              Your subscribed courses will appear here once your
              subscription is active.
            </p>

            <Link
              href="/courses"
              className="mt-6 inline-block rounded-lg bg-[#173B70] px-6 py-3 font-semibold text-white hover:bg-[#102B52]"
            >
              Explore Courses
            </Link>
          </div>
        ) : (
          <>
            {/* Overall learning summary */}

            <section className="mt-8">
              <h2 className="mb-5 text-xl font-bold text-[#172033]">
                Your Learning Overview
              </h2>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
                  <p className="text-sm text-gray-500">
                    Active Courses
                  </p>
                  <h3 className="mt-3 text-3xl font-bold text-[#173B70]">
                    {courses.length}
                  </h3>
                </div>

                <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
                  <p className="text-sm text-gray-500">
                    Total Lessons
                  </p>
                  <h3 className="mt-3 text-3xl font-bold text-[#173B70]">
                    {totalLessons}
                  </h3>
                </div>

                <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
                  <p className="text-sm text-gray-500">
                    Completed Lessons
                  </p>
                  <h3 className="mt-3 text-3xl font-bold text-green-700">
                    {completedLessons}
                  </h3>
                </div>

                <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
                  <p className="text-sm text-gray-500">
                    Remaining Lessons
                  </p>
                  <h3 className="mt-3 text-3xl font-bold text-orange-600">
                    {remainingLessons}
                  </h3>
                </div>
              </div>
            </section>

            {/* Overall progress */}

            <section className="mt-6 rounded-2xl bg-[#173B70] p-6 text-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">
                    Overall Learning Progress
                  </h2>
                  <p className="mt-1 text-sm text-blue-100">
                    Your progress across all active courses
                  </p>
                </div>

                <span className="text-3xl font-bold text-[#F4B942]">
                  {overallProgress}%
                </span>
              </div>

              <div className="mt-5 h-3 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-[#F4B942] transition-all duration-500"
                  style={{
                    width: `${overallProgress}%`,
                  }}
                />
              </div>

              <p className="mt-3 text-sm text-blue-100">
                {completedLessons} of {totalLessons} lessons completed
              </p>
            </section>

            {/* Individual courses */}

            <section className="mt-10">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl font-bold text-[#172033]">
                  Course-wise Progress
                </h2>

                <span className="text-sm font-medium text-gray-500">
                  {courses.length} active course
                  {courses.length !== 1 ? "s" : ""}
                </span>
              </div>

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {courses.map((course) => {
                  const courseProgress = progress[course.id] || {
                    total: 0,
                    completed: 0,
                    percentage: 0,
                  };

                  const isCompleted =
                    courseProgress.total > 0 &&
                    courseProgress.percentage === 100;

                  const status =
                    courseProgress.total === 0
                      ? "Not Started"
                      : isCompleted
                        ? "Completed"
                        : "In Progress";

                  return (
                    <div
                      key={course.id}
                      className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#173B70] text-xl font-bold text-white">
                        {course.title.charAt(0)}
                      </div>

                      <p className="mt-5 text-sm font-semibold text-[#13B8A6]">
                        {course.category}
                      </p>

                      <h3 className="mt-2 text-xl font-bold text-[#172033]">
                        {course.title}
                      </h3>

                      <p className="mt-3 line-clamp-3 text-sm text-gray-600">
                        {course.description ||
                          "Explore your course lessons and study materials."}
                      </p>

                      <div className="mt-6">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-gray-700">
                            Learning Progress
                          </span>

                          <span className="text-sm font-bold text-[#13B8A6]">
                            {courseProgress.percentage}%
                          </span>
                        </div>

                        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-gray-200">
                          <div
                            className="h-full rounded-full bg-[#13B8A6] transition-all duration-500"
                            style={{
                              width: `${courseProgress.percentage}%`,
                            }}
                          />
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2">
                          <p className="text-xs text-gray-500">
                            {courseProgress.completed} of{" "}
                            {courseProgress.total} lessons completed
                          </p>

                          <span
                            className={`text-xs font-semibold ${
                              isCompleted
                                ? "text-green-700"
                                : status === "Not Started"
                                  ? "text-gray-500"
                                  : "text-blue-700"
                            }`}
                          >
                            {status}
                          </span>
                        </div>

                        <p className="mt-2 text-xs text-gray-500">
                          {courseProgress.total -
                            courseProgress.completed}{" "}
                          lessons remaining
                        </p>
                      </div>

                      <Link
                        href={`/learn/${course.id}`}
                        className="mt-6 block rounded-lg bg-[#173B70] px-4 py-3 text-center font-semibold text-white transition hover:bg-[#102B52]"
                      >
                        {isCompleted
                          ? "Review Course →"
                          : "Continue Learning →"}
                      </Link>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
