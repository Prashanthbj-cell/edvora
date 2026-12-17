
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Course = {
  id: string;
  title: string;
  description: string | null;
  category: string;
};

type Section = {
  id: string;
  title: string;
  section_number: number;
};

type Unit = {
  id: string;
  title: string;
  description: string | null;
  unit_number: number;
  section_id: string | null;
};

type Topic = {
  id: string;
  title: string;
  description: string | null;
  topic_number: number;
  unit_id: string;
};

type Subtopic = {
  id: string;
  title: string;
  description: string | null;
  subtopic_number: number;
  topic_id: string;
};

type Material = {
  id: string;
  topic_id: string;
  title: string;
  description: string | null;
  file_type: string;
};

export default function CourseLearningPage() {
  const params = useParams<{ courseId: string }>();
  const router = useRouter();
  const courseId = params.courseId;

  const [course, setCourse] = useState<Course | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [subtopics, setSubtopics] = useState<Subtopic[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);

  const [expandedSections, setExpandedSections] = useState<string[]>([]);
  const [expandedUnit, setExpandedUnit] = useState<string | null>(null);
  const [expandedTopics, setExpandedTopics] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [downloadingId, setDownloadingId] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadCourse() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        // Check active course subscription.
        const { data: subscriptions, error: subscriptionError } =
          await supabase
            .from("course_subscriptions")
            .select("id, starts_at, ends_at")
            .eq("user_id", user.id)
            .eq("course_id", courseId)
            .eq("status", "active");

        if (subscriptionError) throw subscriptionError;

        const now = Date.now();

        const hasAccess = (subscriptions || []).some((subscription) => {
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
        });

        if (!hasAccess) {
          router.replace("/courses");
          return;
        }

        // Fetch course details.
        const { data: courseData, error: courseError } = await supabase
          .from("courses")
          .select("id, title, description, category")
          .eq("id", courseId)
          .eq("is_published", true)
          .single();

        if (courseError) throw courseError;

        // Fetch syllabus sections.
        const { data: sectionData, error: sectionError } = await supabase
          .from("course_sections")
          .select("id, title, section_number")
          .eq("course_id", courseId)
          .order("section_number", { ascending: true });

        if (sectionError) throw sectionError;

        // Fetch course units.
        const { data: unitData, error: unitError } = await supabase
          .from("course_units")
          .select("id, title, description, unit_number, section_id")
          .eq("course_id", courseId)
          .order("unit_number", { ascending: true });

        if (unitError) throw unitError;

        const unitIds = (unitData || []).map((unit) => unit.id);

        // Fetch topics.
        let topicData: Topic[] = [];

        if (unitIds.length > 0) {
          const { data, error } = await supabase
            .from("course_topics")
            .select("id, title, description, topic_number, unit_id")
            .in("unit_id", unitIds)
            .order("topic_number", { ascending: true });

          if (error) throw error;

          topicData = data || [];
        }

        const topicIds = topicData.map((topic) => topic.id);

        // Fetch subtopics.
        let subtopicData: Subtopic[] = [];

        if (topicIds.length > 0) {
          const { data, error } = await supabase
            .from("course_subtopics")
            .select("id, title, description, subtopic_number, topic_id")
            .in("topic_id", topicIds)
            .order("subtopic_number", { ascending: true });

          if (error) throw error;

          subtopicData = data || [];
        }

        // Fetch published study materials.
        let materialData: Material[] = [];

        if (topicIds.length > 0) {
          const { data, error } = await supabase
            .from("course_materials")
            .select("id, topic_id, title, description, file_type")
            .in("topic_id", topicIds)
            .eq("is_published", true);

          if (error) throw error;

          materialData = data || [];
        }

        if (!cancelled) {
          setCourse(courseData);
          setSections(sectionData || []);
          setUnits(unitData || []);
          setTopics(topicData);
          setSubtopics(subtopicData);
          setMaterials(materialData);

          // Expand the first section automatically.
          if (sectionData && sectionData.length > 0) {
            setExpandedSections([sectionData[0].id]);
          }
        }
      } catch (error) {
        if (!cancelled) {
          setMessage(
            error instanceof Error
              ? error.message
              : "Unable to load course."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadCourse();

    return () => {
      cancelled = true;
    };
  }, [courseId, router]);

  async function downloadMaterial(materialId: string) {
    try {
      setDownloadingId(materialId);
      setMessage("");

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/login");
        return;
      }

      const response = await fetch("/api/materials/download", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ materialId }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.details
            ? `${result.error}: ${result.details}`
            : result.error || "Download failed."
        );
      }

      const downloadWindow = window.open(
        result.downloadUrl,
        "_blank",
        "noopener,noreferrer"
      );

      if (!downloadWindow) {
        setMessage("Please allow pop-ups to download your PDF.");
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to download this material."
      );
    } finally {
      setDownloadingId("");
    }
  }

  function toggleSection(sectionId: string) {
    setExpandedSections((previous) =>
      previous.includes(sectionId)
        ? previous.filter((id) => id !== sectionId)
        : [...previous, sectionId]
    );
  }

  function toggleTopic(topicId: string) {
    setExpandedTopics((previous) =>
      previous.includes(topicId)
        ? previous.filter((id) => id !== topicId)
        : [...previous, topicId]
    );
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F8FC] p-10">
        <p className="font-semibold text-[#173B70]">
          Loading your course...
        </p>
      </main>
    );
  }

  if (!course) {
    return (
      <main className="min-h-screen bg-[#F5F8FC] p-10 text-center">
        <p className="text-red-600">
          {message || "Course not found or unavailable."}
        </p>

        <Link
          href="/my-courses"
          className="mt-5 inline-block font-semibold text-[#173B70]"
        >
          Back to My Courses
        </Link>
      </main>
    );
  }

  const unassignedUnits = units.filter((unit) => !unit.section_id);

  return (
    <main className="min-h-screen bg-[#F5F8FC] px-5 py-10">
      <div className="mx-auto max-w-5xl">

        <Link
          href="/my-courses"
          className="font-semibold text-[#173B70] hover:underline"
        >
          ← Back to My Courses
        </Link>

        {/* Course Header */}
        <section className="mt-7 rounded-2xl bg-[#173B70] p-8 text-white">
          <p className="text-sm font-semibold tracking-widest text-[#F4B942]">
            EDVORA LEARNING
          </p>

          <p className="mt-4 text-sm text-blue-100">
            {course.category}
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            {course.title}
          </h1>

          <p className="mt-4 text-blue-100">
            {course.description || "Welcome to your learning programme."}
          </p>

          <div className="mt-6 flex flex-wrap gap-4 text-sm">
            <span className="rounded-lg bg-white/10 px-4 py-2">
              {sections.length} Sections
            </span>

            <span className="rounded-lg bg-white/10 px-4 py-2">
              {units.length} Units
            </span>

            <span className="rounded-lg bg-white/10 px-4 py-2">
              {topics.length} Topics
            </span>

            <span className="rounded-lg bg-white/10 px-4 py-2">
              {subtopics.length} Subtopics
            </span>
          </div>

          <Link
            href={`/learn/${courseId}/lectures`}
            className="mt-7 inline-flex items-center gap-2 rounded-lg bg-[#F4B942] px-6 py-3 font-bold text-[#172033] transition hover:bg-yellow-300"
          >
            <span>▶</span>
            View Course Lectures
          </Link>
        </section>

        {message && (
          <div className="mt-5 rounded-lg bg-red-50 p-4 text-red-700">
            {message}
          </div>
        )}

        {/* Curriculum Heading */}
        <div className="mt-10">
          <h2 className="text-2xl font-bold text-[#172033]">
            Course Curriculum
          </h2>

          <p className="mt-2 text-gray-600">
            Explore sections, units, topics and subtopics in your course.
          </p>
        </div>

        {units.length === 0 ? (
          <div className="mt-6 rounded-xl bg-white p-8 text-center">
            No units have been added to this course yet.
          </div>
        ) : (
          <div className="mt-6 space-y-8">

            {/* Section-wise Curriculum */}
            {sections.map((section) => {
              const sectionUnits = units.filter(
                (unit) => unit.section_id === section.id
              );

              const sectionExpanded = expandedSections.includes(section.id);

              return (
                <section
                  key={section.id}
                  className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
                >
                  {/* Section Header */}
                  <button
                    type="button"
                    onClick={() => toggleSection(section.id)}
                    className="flex w-full items-center justify-between gap-4 bg-[#173B70] p-5 text-left text-white transition hover:bg-[#102B52]"
                  >
                    <div>
                      <p className="text-sm font-semibold tracking-wider text-[#F4B942]">
                        SECTION {section.section_number}
                      </p>

                      <h3 className="mt-1 text-xl font-bold">
                        {section.title}
                      </h3>

                      <p className="mt-1 text-sm text-blue-100">
                        {sectionUnits.length} Units
                      </p>
                    </div>

                    <span className="text-2xl">
                      {sectionExpanded ? "−" : "+"}
                    </span>
                  </button>

                  {sectionExpanded && (
                    <div className="space-y-3 p-4">

                      {sectionUnits.map((unit) => {
                        const unitTopics = topics.filter(
                          (topic) => topic.unit_id === unit.id
                        );

                        const isExpanded = expandedUnit === unit.id;

                        return (
                          <div
                            key={unit.id}
                            className="overflow-hidden rounded-xl border border-gray-200"
                          >
                            {/* Unit Header */}
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedUnit(
                                  isExpanded ? null : unit.id
                                )
                              }
                              className="flex w-full items-center justify-between gap-4 p-5 text-left transition hover:bg-gray-50"
                            >
                              <div className="flex items-center gap-4">
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#173B70] font-bold text-white">
                                  {String(unit.unit_number).padStart(2, "0")}
                                </div>

                                <div>
                                  <h4 className="font-bold text-[#172033]">
                                    {unit.title}
                                  </h4>

                                  <p className="mt-1 text-sm text-gray-500">
                                    {unitTopics.length} Topics
                                  </p>
                                </div>
                              </div>

                              <span className="text-xl text-[#173B70]">
                                {isExpanded ? "−" : "+"}
                              </span>
                            </button>

                            {/* Unit Content */}
                            {isExpanded && (
                              <div className="border-t bg-[#F8FAFD] p-5">

                                {unit.description && (
                                  <p className="mb-4 text-sm text-gray-600">
                                    {unit.description}
                                  </p>
                                )}

                                {unitTopics.length === 0 ? (
                                  <p className="text-sm text-gray-500">
                                    Topics will be added soon.
                                  </p>
                                ) : (
                                  <div className="space-y-3">
                                    {unitTopics.map((topic) => {
                                      const topicMaterials = materials.filter(
                                        (material) =>
                                          material.topic_id === topic.id
                                      );

                                      const topicSubtopics = subtopics.filter(
                                        (subtopic) =>
                                          subtopic.topic_id === topic.id
                                      );

                                      const topicExpanded =
                                        expandedTopics.includes(topic.id);

                                      return (
                                        <div
                                          key={topic.id}
                                          className="overflow-hidden rounded-lg border bg-white"
                                        >
                                          {/* Topic Header */}
                                          <button
                                            type="button"
                                            onClick={() =>
                                              toggleTopic(topic.id)
                                            }
                                            className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-gray-50"
                                          >
                                            <div>
                                              <p className="font-semibold text-[#173B70]">
                                                {topic.topic_number}. {topic.title}
                                              </p>

                                              <p className="mt-1 text-xs text-gray-500">
                                                {topicSubtopics.length} Subtopics
                                                {" · "}
                                                {topicMaterials.length} Materials
                                              </p>
                                            </div>

                                            <span className="text-lg text-[#173B70]">
                                              {topicExpanded ? "−" : "+"}
                                            </span>
                                          </button>

                                          {/* Topic Details */}
                                          {topicExpanded && (
                                            <div className="space-y-4 border-t bg-[#F8FAFD] p-4">

                                              {topic.description && (
                                                <p className="text-sm text-gray-600">
                                                  {topic.description}
                                                </p>
                                              )}

                                              {/* Subtopics */}
                                              {topicSubtopics.length > 0 && (
                                                <div>
                                                  <h5 className="mb-2 text-sm font-bold text-[#172033]">
                                                    Subtopics
                                                  </h5>

                                                  <div className="space-y-2">
                                                    {topicSubtopics.map(
                                                      (subtopic) => (
                                                        <div
                                                          key={subtopic.id}
                                                          className="rounded-lg bg-white p-3 text-sm text-gray-700"
                                                        >
                                                          <span className="mr-2 font-semibold text-[#173B70]">
                                                            {topic.topic_number}.{subtopic.subtopic_number}
                                                          </span>

                                                          {subtopic.title}

                                                          {subtopic.description && (
                                                            <p className="mt-1 text-xs text-gray-500">
                                                              {subtopic.description}
                                                            </p>
                                                          )}
                                                        </div>
                                                      )
                                                    )}
                                                  </div>
                                                </div>
                                              )}

                                              {/* Study Materials */}
                                              <div>
                                                <h5 className="mb-2 text-sm font-bold text-[#172033]">
                                                  Study Materials
                                                </h5>

                                                {topicMaterials.length === 0 ? (
                                                  <p className="text-sm text-gray-500">
                                                    No study material available.
                                                  </p>
                                                ) : (
                                                  <div className="space-y-3">
                                                    {topicMaterials.map(
                                                      (material) => (
                                                        <div
                                                          key={material.id}
                                                          className="flex flex-col justify-between gap-3 rounded-lg bg-white p-3 sm:flex-row sm:items-center"
                                                        >
                                                          <div>
                                                            <p className="font-semibold text-gray-800">
                                                              {material.title}
                                                            </p>

                                                            {material.description && (
                                                              <p className="mt-1 text-sm text-gray-600">
                                                                {material.description}
                                                              </p>
                                                            )}

                                                            <span className="mt-2 inline-block text-xs font-semibold text-[#173B70]">
                                                              {material.file_type}
                                                            </span>
                                                          </div>

                                                          <button
                                                            type="button"
                                                            onClick={() =>
                                                              downloadMaterial(
                                                                material.id
                                                              )
                                                            }
                                                            disabled={
                                                              downloadingId === material.id
                                                            }
                                                            className="rounded-lg bg-[#173B70] px-4 py-2 text-sm font-semibold text-white hover:bg-[#102B52] disabled:opacity-50"
                                                          >
                                                            {downloadingId === material.id
                                                              ? "Preparing..."
                                                              : "Download PDF"}
                                                          </button>
                                                        </div>
                                                      )
                                                    )}
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {sectionUnits.length === 0 && (
                        <p className="p-4 text-sm text-gray-500">
                          No units have been added to this section.
                        </p>
                      )}
                    </div>
                  )}
                </section>
              );
            })}

            {/* Units not assigned to a section */}
            {unassignedUnits.length > 0 && (
              <section className="overflow-hidden rounded-xl border bg-white shadow-sm">
                <div className="border-b bg-gray-100 p-5">
                  <h3 className="text-lg font-bold text-[#172033]">
                    Other Units
                  </h3>

                  <p className="mt-1 text-sm text-gray-500">
                    Units not yet assigned to a syllabus section.
                  </p>
                </div>

                <div className="space-y-3 p-4">
                  {unassignedUnits.map((unit) => {
                    const unitTopics = topics.filter(
                      (topic) => topic.unit_id === unit.id
                    );

                    const isExpanded = expandedUnit === unit.id;

                    return (
                      <div
                        key={unit.id}
                        className="rounded-lg border"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedUnit(isExpanded ? null : unit.id)
                          }
                          className="flex w-full items-center justify-between p-4 text-left"
                        >
                          <div>
                            <p className="font-bold text-[#172033]">
                              UNIT {unit.unit_number}: {unit.title}
                            </p>

                            <p className="mt-1 text-sm text-gray-500">
                              {unitTopics.length} Topics
                            </p>
                          </div>

                          <span className="text-xl text-[#173B70]">
                            {isExpanded ? "−" : "+"}
                          </span>
                        </button>

                        {isExpanded && (
                          <div className="border-t bg-[#F8FAFD] p-4">
                            {unitTopics.map((topic) => (
                              <div
                                key={topic.id}
                                className="border-b py-3 last:border-0"
                              >
                                <p className="font-semibold text-[#173B70]">
                                  {topic.topic_number}. {topic.title}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
