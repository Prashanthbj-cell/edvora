
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Course = {
  id: string;
  title: string;
};

type Section = {
  id: string;
  course_id: string;
  title: string;
  section_number: number;
};

type Unit = {
  id: string;
  title: string;
  course_id: string;
  section_id: string | null;
  unit_number: number;
};

type Topic = {
  id: string;
  title: string;
  unit_id: string;
  topic_number: number;
};

type Subtopic = {
  id: string;
  title: string;
  topic_id: string;
  subtopic_number: number;
};

type Video = {
  id: string;
  course_id: string;
  unit_id: string | null;
  topic_id: string | null;
  subtopic_id: string | null;
  title: string;
  description: string | null;
  bunny_video_id: string | null;
  youtube_video_id: string | null;
  duration: string | null;
  sort_order: number;
  is_published: boolean;
  created_at: string;
};

function extractYouTubeId(value: string): string | null {
  try {
    const url = new URL(value.trim());
    const host = url.hostname.toLowerCase().replace(/^www\./, "");

    let id = "";

    if (host === "youtu.be") {
      id = url.pathname.split("/").filter(Boolean)[0] || "";
    } else if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com"
    ) {
      if (url.pathname === "/watch") {
        id = url.searchParams.get("v") || "";
      } else {
        const parts = url.pathname.split("/").filter(Boolean);

        if (["shorts", "embed", "live"].includes(parts[0])) {
          id = parts[1] || "";
        }
      }
    } else {
      return null;
    }

    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export default function AdminVideosPage() {
  const router = useRouter();

  const [courses, setCourses] = useState<Course[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [subtopics, setSubtopics] = useState<Subtopic[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);

  const [courseId, setCourseId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [subtopicId, setSubtopicId] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [duration, setDuration] = useState("");
  const [sortOrder, setSortOrder] = useState("0");

  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchData = useCallback(async () => {
    setError("");

    const [
      courseResult,
      sectionResult,
      unitResult,
      topicResult,
      subtopicResult,
      videoResult,
    ] = await Promise.all([
      supabase.from("courses").select("id, title").order("title"),

      supabase
        .from("course_sections")
        .select("id, course_id, title, section_number")
        .order("section_number"),

      supabase
        .from("course_units")
        .select("id, title, course_id, section_id, unit_number")
        .order("unit_number"),

      supabase
        .from("course_topics")
        .select("id, title, unit_id, topic_number")
        .order("topic_number"),

      supabase
        .from("course_subtopics")
        .select("id, title, topic_id, subtopic_number")
        .order("subtopic_number"),

      supabase
        .from("course_videos")
        .select("*")
        .order("sort_order", { ascending: true }),
    ]);

    if (courseResult.error) {
      setError("Courses could not be loaded: " + courseResult.error.message);
      setCourses([]);
    } else {
      setCourses(courseResult.data || []);
    }

    if (sectionResult.error) {
      console.error("Sections error:", sectionResult.error);
      setSections([]);
    } else {
      setSections(sectionResult.data || []);
    }

    if (unitResult.error) {
      console.error("Units error:", unitResult.error);
      setUnits([]);
    } else {
      setUnits(unitResult.data || []);
    }

    if (topicResult.error) {
      console.error("Topics error:", topicResult.error);
      setTopics([]);
    } else {
      setTopics(topicResult.data || []);
    }

    if (subtopicResult.error) {
      console.error("Subtopics error:", subtopicResult.error);
      setSubtopics([]);
    } else {
      setSubtopics(subtopicResult.data || []);
    }

    if (videoResult.error) {
      setError("Videos could not be loaded: " + videoResult.error.message);
      setVideos([]);
    } else {
      setVideos(videoResult.data || []);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      try {
        const { data: authData } = await supabase.auth.getUser();

        if (!authData.user) {
          router.replace("/login");
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", authData.user.id)
          .single();

        if (profileError || profile?.role !== "admin") {
          router.replace("/dashboard");
          return;
        }

        await fetchData();
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load video management."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    initialize();

    return () => {
      cancelled = true;
    };
  }, [router, fetchData]);

  const filteredSections = sections.filter(
    (section) => section.course_id === courseId
  );

  const filteredUnits = units.filter(
    (unit) =>
      unit.course_id === courseId &&
      unit.section_id === sectionId
  );

  const filteredTopics = topics.filter(
    (topic) => topic.unit_id === unitId
  );

  const filteredSubtopics = subtopics.filter(
    (subtopic) => subtopic.topic_id === topicId
  );

  const extractedVideoId = youtubeUrl.trim()
    ? extractYouTubeId(youtubeUrl)
    : null;

  function resetForm() {
    setEditingVideoId(null);
    setCourseId("");
    setSectionId("");
    setUnitId("");
    setTopicId("");
    setSubtopicId("");
    setTitle("");
    setDescription("");
    setYoutubeUrl("");
    setDuration("");
    setSortOrder("0");
  }

  function editVideo(video: Video) {
    setError("");
    setSuccess("");

    const selectedUnit = units.find(
      (unit) => unit.id === video.unit_id
    );

    setEditingVideoId(video.id);
    setCourseId(video.course_id);
    setSectionId(selectedUnit?.section_id || "");
    setUnitId(video.unit_id || "");
    setTopicId(video.topic_id || "");
    setSubtopicId(video.subtopic_id || "");
    setTitle(video.title);
    setDescription(video.description || "");

    setYoutubeUrl(
      video.youtube_video_id
        ? `https://www.youtube.com/watch?v=${video.youtube_video_id}`
        : ""
    );

    setDuration(video.duration || "");
    setSortOrder(String(video.sort_order ?? 0));

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const saveVideo = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (
      !courseId ||
      !sectionId ||
      !unitId ||
      !topicId ||
      !subtopicId ||
      !title.trim()
    ) {
      setError(
        "Please select a course, section, unit, topic, subtopic and lecture title."
      );
      return;
    }

    if (!youtubeUrl.trim()) {
      setError("Please enter a YouTube video URL.");
      return;
    }

    const youtubeVideoId = extractYouTubeId(youtubeUrl);

    if (!youtubeVideoId) {
      setError(
        "Invalid YouTube URL. Please enter a valid YouTube video or Shorts link."
      );
      return;
    }

    const selectedSection = sections.find(
      (section) => section.id === sectionId
    );

    const selectedUnit = units.find(
      (unit) => unit.id === unitId
    );

    const selectedTopic = topics.find(
      (topic) => topic.id === topicId
    );

    const selectedSubtopic = subtopics.find(
      (subtopic) => subtopic.id === subtopicId
    );

    if (
      !selectedSection ||
      !selectedUnit ||
      !selectedTopic ||
      !selectedSubtopic ||
      selectedSection.course_id !== courseId ||
      selectedUnit.course_id !== courseId ||
      selectedUnit.section_id !== sectionId ||
      selectedTopic.unit_id !== unitId ||
      selectedSubtopic.topic_id !== topicId
    ) {
      setError("Invalid syllabus selection. Please check each level.");
      return;
    }

    setSaving(true);

    try {
      const videoData = {
        course_id: courseId,
        unit_id: unitId,
        topic_id: topicId,
        subtopic_id: subtopicId,
        title: title.trim(),
        description: description.trim() || null,
        youtube_video_id: youtubeVideoId,
        bunny_video_id: null,
        duration: duration.trim() || null,
        sort_order: Number(sortOrder) || 0,
      };

      if (editingVideoId) {
        const { error: updateError } = await supabase
          .from("course_videos")
          .update(videoData)
          .eq("id", editingVideoId);

        if (updateError) throw updateError;

        setSuccess("Lecture updated successfully.");
      } else {
        const { error: insertError } = await supabase
          .from("course_videos")
          .insert({
            ...videoData,
            is_published: false,
          });

        if (insertError) throw insertError;

        setSuccess(
          "Lecture added successfully. It is currently unpublished."
        );
      }

      resetForm();
      await fetchData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save lecture."
      );
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (video: Video) => {
    setError("");
    setSuccess("");

    const { error: updateError } = await supabase
      .from("course_videos")
      .update({ is_published: !video.is_published })
      .eq("id", video.id);

    if (updateError) {
      setError(updateError.message);
    } else {
      setSuccess("Lecture publishing status updated.");
      await fetchData();
    }
  };

  const deleteVideo = async (video: Video) => {
    if (!window.confirm(`Delete "${video.title}"?`)) return;

    setError("");
    setSuccess("");

    const { error: deleteError } = await supabase
      .from("course_videos")
      .delete()
      .eq("id", video.id);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      if (editingVideoId === video.id) resetForm();

      setSuccess("Lecture deleted successfully.");
      await fetchData();
    }
  };

  const getCourseName = (id: string) =>
    courses.find((item) => item.id === id)?.title || "Unknown course";

  const getUnitName = (id: string | null) =>
    units.find((item) => item.id === id)?.title || "Unknown unit";

  const getTopicName = (id: string | null) =>
    topics.find((item) => item.id === id)?.title || "Unknown topic";

  const getSubtopicName = (id: string | null) =>
    subtopics.find((item) => item.id === id)?.title || "Not assigned";

  const getSectionName = (unitId: string | null) => {
    const unit = units.find((item) => item.id === unitId);

    return (
      sections.find((section) => section.id === unit?.section_id)?.title ||
      "Unassigned section"
    );
  };

  if (loading) {
    return (
      <main className="min-h-screen p-10 text-center">
        Loading video management...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F8FC] p-6 md:p-10">
      <div className="mx-auto max-w-7xl">
        <Link
          href="/admin"
          className="font-semibold text-[#173B70] hover:underline"
        >
          ← Back to Admin Dashboard
        </Link>

        <h1 className="mt-6 text-3xl font-bold text-[#172033]">
          Video Management
        </h1>

        <p className="mt-2 text-gray-600">
          Organise EDVORA lectures by course, section, unit, topic and subtopic.
        </p>

        {error && (
          <div className="mt-5 rounded-lg bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mt-5 rounded-lg bg-green-50 p-4 text-green-700">
            {success}
          </div>
        )}

        <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-[#173B70]">
              {editingVideoId ? "Edit Lecture" : "Add New Lecture"}
            </h2>

            {editingVideoId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Cancel Editing
              </button>
            )}
          </div>

          <form onSubmit={saveVideo} className="space-y-5">
            <div>
              <label className="mb-2 block font-medium">
                1. Select Course
              </label>

              <select
                value={courseId}
                onChange={(e) => {
                  setCourseId(e.target.value);
                  setSectionId("");
                  setUnitId("");
                  setTopicId("");
                  setSubtopicId("");
                }}
                required
                className="w-full rounded-lg border p-3"
              >
                <option value="">Choose a course</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block font-medium">
                2. Select Section
              </label>

              <select
                value={sectionId}
                onChange={(e) => {
                  setSectionId(e.target.value);
                  setUnitId("");
                  setTopicId("");
                  setSubtopicId("");
                }}
                required
                disabled={!courseId}
                className="w-full rounded-lg border p-3 disabled:bg-gray-100"
              >
                <option value="">Choose a section</option>
                {filteredSections.map((section) => (
                  <option key={section.id} value={section.id}>
                    Section {section.section_number}: {section.title}
                  </option>
                ))}
              </select>

              {courseId && filteredSections.length === 0 && (
                <p className="mt-2 text-sm text-amber-700">
                  No sections found for this course. Add sections in Course Syllabus Management first.
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block font-medium">
                3. Select Unit
              </label>

              <select
                value={unitId}
                onChange={(e) => {
                  setUnitId(e.target.value);
                  setTopicId("");
                  setSubtopicId("");
                }}
                required
                disabled={!sectionId}
                className="w-full rounded-lg border p-3 disabled:bg-gray-100"
              >
                <option value="">Choose a unit</option>
                {filteredUnits.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    Unit {unit.unit_number}: {unit.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block font-medium">
                4. Select Topic
              </label>

              <select
                value={topicId}
                onChange={(e) => {
                  setTopicId(e.target.value);
                  setSubtopicId("");
                }}
                required
                disabled={!unitId}
                className="w-full rounded-lg border p-3 disabled:bg-gray-100"
              >
                <option value="">Choose a topic</option>
                {filteredTopics.map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.topic_number}. {topic.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block font-medium">
                5. Select Subtopic
              </label>

              <select
                value={subtopicId}
                onChange={(e) => setSubtopicId(e.target.value)}
                required
                disabled={!topicId}
                className="w-full rounded-lg border p-3 disabled:bg-gray-100"
              >
                <option value="">Choose a subtopic</option>
                {filteredSubtopics.map((subtopic) => (
                  <option key={subtopic.id} value={subtopic.id}>
                    {subtopic.subtopic_number}. {subtopic.title}
                  </option>
                ))}
              </select>

              {topicId && filteredSubtopics.length === 0 && (
                <p className="mt-2 text-sm text-amber-700">
                  No subtopics found. Add subtopics in Course Syllabus Management first.
                </p>
              )}
            </div>

            <div className="rounded-lg bg-blue-50 p-4">
              <p className="mb-2 text-sm font-bold text-[#173B70]">
                Selected Learning Path
              </p>
              <p className="text-sm text-gray-700">
                {courseId
                  ? getCourseName(courseId)
                  : "Course"}
                {" → "}
                {sectionId
                  ? filteredSections.find((item) => item.id === sectionId)?.title
                  : "Section"}
                {" → "}
                {unitId ? getUnitName(unitId) : "Unit"}
                {" → "}
                {topicId ? getTopicName(topicId) : "Topic"}
                {" → "}
                {subtopicId ? getSubtopicName(subtopicId) : "Subtopic"}
              </p>
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Lecture Title
              </label>

              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="Example: Introduction to Carbohydrates"
                className="w-full rounded-lg border p-3"
              />
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Description
              </label>

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Enter lecture description"
                className="w-full rounded-lg border p-3"
              />
            </div>

            <div>
              <label className="mb-2 block font-medium">
                YouTube Video URL
              </label>

              <input
                type="url"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                required
                placeholder="Paste YouTube video or Shorts URL"
                className="w-full rounded-lg border p-3"
              />

              {youtubeUrl.trim() && (
                extractedVideoId ? (
                  <div className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-800">
                    <p className="font-semibold">
                      Valid YouTube video ID detected
                    </p>
                    <p className="mt-1">{extractedVideoId}</p>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-red-600">
                    Please enter a valid YouTube video or Shorts URL.
                  </p>
                )
              )}

              <p className="mt-2 text-xs text-gray-500">
                Supported: youtube.com/watch, youtube.com/shorts,
                youtu.be and YouTube embed links.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block font-medium">
                  Duration
                </label>

                <input
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="Example: 45:30"
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div>
                <label className="mb-2 block font-medium">
                  Lecture Order
                </label>

                <input
                  type="number"
                  min="0"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="w-full rounded-lg border p-3"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving || courses.length === 0}
              className="rounded-lg bg-[#173B70] px-6 py-3 font-semibold text-white hover:bg-[#102B54] disabled:opacity-50"
            >
              {saving
                ? editingVideoId
                  ? "Updating..."
                  : "Adding..."
                : editingVideoId
                  ? "Save Changes"
                  : "Add Lecture"}
            </button>
          </form>
        </section>

        <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-bold text-[#173B70]">
            All Lectures ({videos.length})
          </h2>

          {videos.length === 0 ? (
            <p className="text-gray-500">
              No lectures have been added yet.
            </p>
          ) : (
            <div className="space-y-4">
              {videos.map((video) => (
                <div
                  key={video.id}
                  className="rounded-lg border p-4"
                >
                  <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                    <div>
                      <h3 className="font-bold text-[#172033]">
                        {video.title}
                      </h3>

                      <p className="mt-1 text-sm text-gray-500">
                        {getCourseName(video.course_id)}
                      </p>

                      <p className="mt-1 text-sm text-gray-500">
                        {getSectionName(video.unit_id)}
                        {" → "}
                        {getUnitName(video.unit_id)}
                        {" → "}
                        {getTopicName(video.topic_id)}
                        {" → "}
                        {getSubtopicName(video.subtopic_id)}
                      </p>

                      {video.description && (
                        <p className="mt-2 text-sm text-gray-600">
                          {video.description}
                        </p>
                      )}

                      <p className="mt-2 text-sm text-gray-500">
                        Duration: {video.duration || "Not specified"} | Order: {video.sort_order}
                      </p>

                      {video.youtube_video_id && (
                        <p className="mt-2 text-sm text-blue-700">
                          YouTube ID: {video.youtube_video_id}
                        </p>
                      )}

                      <span
                        className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                          video.is_published
                            ? "bg-green-100 text-green-700"
                            : "bg-yellow-100 text-yellow-700"
                        }`}
                      >
                        {video.is_published ? "Published" : "Unpublished"}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => editVideo(video)}
                        className="rounded-lg border border-blue-700 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => togglePublish(video)}
                        className="rounded-lg border border-[#173B70] px-4 py-2 text-sm font-semibold text-[#173B70]"
                      >
                        {video.is_published ? "Unpublish" : "Publish"}
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteVideo(video)}
                        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
