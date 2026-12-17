
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Lecture = {
  id: string;
  title: string;
  description: string | null;
  duration: string | null;
  sort_order: number | null;
  unit_id: string | null;
  topic_id: string | null;
  youtube_video_id: string | null;
};

type Unit = {
  id: string;
  title: string;
  unit_number: number;
};

type Topic = {
  id: string;
  title: string;
  topic_number: number;
  unit_id: string;
};

type LecturesClientProps = {
  courseId: string;
};

export default function LecturesClient({
  courseId,
}: LecturesClientProps) {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [courseTitle, setCourseTitle] = useState("");
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [completedVideos, setCompletedVideos] = useState<string[]>([]);
  const [processingVideo, setProcessingVideo] = useState("");
  const [selectedVideo, setSelectedVideo] = useState<Lecture | null>(null);
  const [expandedUnits, setExpandedUnits] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function loadLectures() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          router.replace("/login");
          return;
        }

        const { data: subscriptions, error: subscriptionError } =
          await supabase
            .from("course_subscriptions")
            .select("id, starts_at, ends_at")
            .eq("user_id", user.id)
            .eq("course_id", courseId)
            .eq("status", "active");

        if (subscriptionError) throw subscriptionError;

        const now = Date.now();

        const hasActiveSubscription = (subscriptions || []).some(
          (subscription) => {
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

        if (!hasActiveSubscription) {
          if (!cancelled) router.replace("/courses");
          return;
        }

        const { data: course, error: courseError } = await supabase
          .from("courses")
          .select("title")
          .eq("id", courseId)
          .eq("is_published", true)
          .single();

        if (courseError) throw courseError;

        const { data: unitData, error: unitError } = await supabase
          .from("course_units")
          .select("id, title, unit_number")
          .eq("course_id", courseId)
          .order("unit_number");

        if (unitError) throw unitError;

        const unitIds = (unitData || []).map((unit) => unit.id);

        let topicData: Topic[] = [];
        let lectureData: Lecture[] = [];

        if (unitIds.length > 0) {
          const { data, error: topicError } = await supabase
            .from("course_topics")
            .select("id, title, topic_number, unit_id")
            .in("unit_id", unitIds)
            .order("topic_number");

          if (topicError) throw topicError;
          topicData = data || [];

          const { data: videos, error: videoError } = await supabase
            .from("course_videos")
            .select(
              "id, title, description, duration, sort_order, unit_id, topic_id, youtube_video_id"
            )
            .eq("course_id", courseId)
            .eq("is_published", true)
            .order("sort_order");

          if (videoError) throw videoError;
          lectureData = videos || [];
        }

        const { data: progressData, error: progressError } =
          await supabase
            .from("course_video_progress")
            .select("video_id")
            .eq("user_id", user.id);

        if (progressError) throw progressError;

        if (!cancelled) {
          setCourseTitle(course.title);
          setUnits(unitData || []);
          setTopics(topicData);
          setLectures(lectureData);
          setCompletedVideos(
            (progressData || []).map((item) => item.video_id)
          );

          // Automatically select the first available video.
          const firstVideo = lectureData.find(
            (lecture) => lecture.youtube_video_id
          );

          setSelectedVideo(firstVideo || null);

          if (unitData && unitData.length > 0) {
            setExpandedUnits([unitData[0].id]);
          }
        }
      } catch (err) {
        console.error("Lecture loading error:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load lectures. Please try again."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (courseId) loadLectures();

    return () => {
      cancelled = true;
    };
  }, [courseId, router]);

  async function toggleCompletion(videoId: string) {
    setProcessingVideo(videoId);
    setError("");

    const isCompleted = completedVideos.includes(videoId);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      if (isCompleted) {
        const { error: deleteError } = await supabase
          .from("course_video_progress")
          .delete()
          .eq("user_id", user.id)
          .eq("video_id", videoId);

        if (deleteError) throw deleteError;

        setCompletedVideos((previous) =>
          previous.filter((id) => id !== videoId)
        );
      } else {
        const { error: insertError } = await supabase
          .from("course_video_progress")
          .insert({
            user_id: user.id,
            video_id: videoId,
          });

        if (insertError) throw insertError;

        setCompletedVideos((previous) => [...previous, videoId]);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update lesson progress."
      );
    } finally {
      setProcessingVideo("");
    }
  }

  const totalVideos = lectures.length;

  const completedCount = lectures.filter((lecture) =>
    completedVideos.includes(lecture.id)
  ).length;

  const progressPercentage =
    totalVideos > 0
      ? Math.round((completedCount / totalVideos) * 100)
      : 0;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F8FC]">
        <p className="font-semibold text-[#173B70]">
          Loading lectures...
        </p>
      </main>
    );
  }

  if (error && lectures.length === 0) {
    return (
      <main className="mx-auto max-w-3xl p-8">
        <p className="text-red-600">{error}</p>
        <button
          onClick={() => router.push("/courses")}
          className="mt-4 rounded-lg bg-[#173B70] px-5 py-2 text-white"
        >
          Back to Courses
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F8FC] px-4 py-8">
      <div className="mx-auto max-w-6xl">
        <button
          onClick={() => router.push(`/learn/${courseId}`)}
          className="mb-6 text-sm font-medium text-blue-800 hover:underline"
        >
          ← Back to Course
        </button>

        <div className="mb-8 rounded-2xl bg-[#173B70] p-6 text-white">
          <p className="text-sm text-blue-200">
            EDVORA LEARNING
          </p>
          <h1 className="mt-2 text-2xl font-bold">
            {courseTitle}
          </h1>
          <p className="mt-2 text-blue-100">
            Course Lectures
          </p>
        </div>

        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-[#173B70]">
                Your Learning Progress
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                {completedCount} of {totalVideos} lessons completed
              </p>
            </div>

            <span className="text-xl font-bold text-[#13B8A6]">
              {progressPercentage}%
            </span>
          </div>

          <div className="mt-4 h-3 overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full rounded-full bg-[#13B8A6] transition-all duration-300"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>

        {error && (
          <p className="mb-5 rounded-lg bg-red-50 p-4 text-red-700">
            {error}
          </p>
        )}

        {lectures.length === 0 ? (
          <div className="rounded-xl border bg-white p-8 text-center">
            <h2 className="font-semibold text-gray-800">
              No published lectures yet
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Published lectures will appear here when added by the
              course administrator.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            {/* Video player */}
            <section className="order-1 lg:sticky lg:top-6 lg:self-start">
              <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
                {selectedVideo?.youtube_video_id ? (
                  <>
                    <div className="aspect-video bg-black">
                      <iframe
                        key={selectedVideo.id}
                        src={`https://www.youtube-nocookie.com/embed/${selectedVideo.youtube_video_id}?playsinline=1&rel=0`}
                        title={selectedVideo.title}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                      />
                    </div>

                    <div className="p-5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#13B8A6]">
                        Now Playing
                      </p>

                      <h2 className="mt-2 text-lg font-bold text-[#173B70]">
                        {selectedVideo.title}
                      </h2>

                      {selectedVideo.description && (
                        <p className="mt-2 text-sm text-gray-600">
                          {selectedVideo.description}
                        </p>
                      )}

                      {selectedVideo.duration && (
                        <p className="mt-2 text-xs text-gray-500">
                          Duration: {selectedVideo.duration}
                        </p>
                      )}

                      <div className="mt-5 border-t pt-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span
                            className={`text-sm font-semibold ${
                              completedVideos.includes(selectedVideo.id)
                                ? "text-green-700"
                                : "text-gray-500"
                            }`}
                          >
                            {completedVideos.includes(selectedVideo.id)
                              ? "✓ Lesson Completed"
                              : "Not Completed"}
                          </span>

                          <button
                            onClick={() =>
                              toggleCompletion(selectedVideo.id)
                            }
                            disabled={
                              processingVideo === selectedVideo.id
                            }
                            className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${
                              completedVideos.includes(selectedVideo.id)
                                ? "bg-gray-500 hover:bg-gray-600"
                                : "bg-[#173B70] hover:bg-[#102B52]"
                            }`}
                          >
                            {processingVideo === selectedVideo.id
                              ? "Saving..."
                              : completedVideos.includes(selectedVideo.id)
                                ? "Mark as Incomplete"
                                : "Mark as Completed"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex aspect-video items-center justify-center bg-gray-100 p-6 text-center">
                    <p className="text-sm text-gray-500">
                      Select a video lesson from the list to start learning.
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* Unit-wise expandable lesson list */}
            <section className="order-2 space-y-3">
              <div className="rounded-xl border bg-white p-4">
                <h2 className="font-bold text-[#173B70]">
                  Course Content
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Select a unit to view its lessons
                </p>
              </div>

              {units.map((unit) => {
                const unitLectures = lectures
                  .filter((lecture) => lecture.unit_id === unit.id)
                  .sort(
                    (a, b) =>
                      (a.sort_order || 0) - (b.sort_order || 0)
                  );

                if (unitLectures.length === 0) return null;

                const unitTopics = topics.filter(
                  (topic) => topic.unit_id === unit.id
                );

                const isExpanded = expandedUnits.includes(unit.id);

                const unitCompleted = unitLectures.filter((lecture) =>
                  completedVideos.includes(lecture.id)
                ).length;

                return (
                  <div
                    key={unit.id}
                    className="overflow-hidden rounded-xl border bg-white"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedUnits((previous) =>
                          previous.includes(unit.id)
                            ? previous.filter((id) => id !== unit.id)
                            : [...previous, unit.id]
                        )
                      }
                      className={`flex w-full items-center justify-between gap-3 p-4 text-left transition ${
                        isExpanded
                          ? "bg-[#173B70] text-white"
                          : "bg-white text-[#173B70] hover:bg-blue-50"
                      }`}
                    >
                      <div className="min-w-0">
                        <h3 className="font-bold">
                          Unit {unit.unit_number}: {unit.title}
                        </h3>
                        <p
                          className={`mt-1 text-xs ${
                            isExpanded ? "text-blue-100" : "text-gray-500"
                          }`}
                        >
                          {unitCompleted} of {unitLectures.length} lessons completed
                        </p>
                      </div>

                      <span className="shrink-0 text-xl">
                        {isExpanded ? "−" : "+"}
                      </span>
                    </button>

                    {isExpanded && (
                      <div className="border-t p-3">
                        {unitTopics.map((topic) => {
                          const topicLectures = unitLectures.filter(
                            (lecture) => lecture.topic_id === topic.id
                          );

                          if (topicLectures.length === 0) return null;

                          return (
                            <div key={topic.id} className="mb-4 last:mb-0">
                              <h4 className="mb-2 px-2 text-xs font-bold uppercase tracking-wide text-gray-500">
                                {topic.topic_number}. {topic.title}
                              </h4>

                              <div className="space-y-1">
                                {topicLectures.map((lecture) => {
                                  const isSelected =
                                    selectedVideo?.id === lecture.id;

                                  const isCompleted =
                                    completedVideos.includes(lecture.id);

                                  return (
                                    <button
                                      key={lecture.id}
                                      type="button"
                                      onClick={() =>
                                        lecture.youtube_video_id &&
                                        setSelectedVideo(lecture)
                                      }
                                      disabled={!lecture.youtube_video_id}
                                      className={`flex w-full items-center gap-3 rounded-lg p-3 text-left transition ${
                                        isSelected
                                          ? "bg-blue-50 ring-1 ring-[#173B70]"
                                          : "hover:bg-gray-50"
                                      } ${
                                        !lecture.youtube_video_id
                                          ? "cursor-not-allowed opacity-50"
                                          : ""
                                      }`}
                                    >
                                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm text-[#173B70]">
                                        {isCompleted
                                          ? "✓"
                                          : unitLectures.findIndex(
                                              (item) => item.id === lecture.id
                                            ) + 1}
                                      </span>

                                      <span className="min-w-0 flex-1">
                                        <span className="block text-sm font-semibold text-gray-800">
                                          {lecture.title}
                                        </span>
                                        <span className="mt-1 block text-xs text-gray-500">
                                          {lecture.duration || "Video lesson"}
                                        </span>
                                      </span>

                                      <span className="shrink-0 text-sm">
                                        {isCompleted
                                          ? "✓"
                                          : isSelected
                                            ? "▶"
                                            : "▷"}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
