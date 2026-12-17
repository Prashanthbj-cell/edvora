
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Course = {
  id: string;
  title: string;
};

type Unit = {
  id: string;
  course_id: string;
  title: string;
  unit_number: number;
};

type Topic = {
  id: string;
  unit_id: string;
  title: string;
  description: string | null;
  topic_number: number;
};

export default function AdminTopicsPage() {
  const router = useRouter();

  const [courses, setCourses] = useState<Course[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);

  const [courseId, setCourseId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [topicNumber, setTopicNumber] = useState("1");
  const [editingId, setEditingId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchUnits = useCallback(async (selectedCourseId: string) => {
    const { data, error: fetchError } = await supabase
      .from("course_units")
      .select("id, course_id, title, unit_number")
      .eq("course_id", selectedCourseId)
      .order("unit_number", { ascending: true });

    if (fetchError) {
      setError(fetchError.message);
      return;
    }

    setUnits(data || []);
  }, []);

  const fetchTopics = useCallback(async (selectedUnitId: string) => {
    if (!selectedUnitId) {
      setTopics([]);
      return;
    }

    const { data, error: fetchError } = await supabase
      .from("course_topics")
      .select("*")
      .eq("unit_id", selectedUnitId)
      .order("topic_number", { ascending: true });

    if (fetchError) {
      setError(fetchError.message);
      return;
    }

    setTopics(data || []);
  }, []);

  useEffect(() => {
    const checkAdmin = async () => {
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

      const { data, error: courseError } = await supabase
        .from("courses")
        .select("id, title")
        .order("created_at", { ascending: false });

      if (courseError) {
        setError(courseError.message);
      } else {
        setCourses(data || []);
      }

      setLoading(false);
    };

    checkAdmin();
  }, [router]);

  const handleCourseChange = async (id: string) => {
    setCourseId(id);
    setUnitId("");
    setUnits([]);
    setTopics([]);
    setEditingId(null);
    setError("");
    setSuccess("");

    if (id) await fetchUnits(id);
  };

  const handleUnitChange = async (id: string) => {
    setUnitId(id);
    setEditingId(null);
    setTitle("");
    setDescription("");
    setError("");
    setSuccess("");

    await fetchTopics(id);
    setTopicNumber("1");
  };

  const saveTopic = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!unitId || !title.trim()) {
      setError("Select a unit and enter a topic title.");
      return;
    }

    const number = Number(topicNumber);

    if (!Number.isInteger(number) || number < 1) {
      setError("Enter a valid positive topic number.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    const values = {
      unit_id: unitId,
      title: title.trim(),
      description: description.trim() || null,
      topic_number: number,
    };

    const result = editingId
      ? await supabase
          .from("course_topics")
          .update(values)
          .eq("id", editingId)
      : await supabase.from("course_topics").insert(values);

    if (result.error) {
      setError(result.error.message);
    } else {
      setSuccess(
        editingId
          ? "Topic updated successfully."
          : "Topic added successfully."
      );

      setEditingId(null);
      setTitle("");
      setDescription("");
      await fetchTopics(unitId);
      setTopicNumber(String(number + 1));
    }

    setSaving(false);
  };

  const editTopic = (topic: Topic) => {
    setEditingId(topic.id);
    setTitle(topic.title);
    setDescription(topic.description || "");
    setTopicNumber(String(topic.topic_number));
    setError("");
    setSuccess("");
  };

  const deleteTopic = async (topic: Topic) => {
    if (!window.confirm(`Delete "${topic.title}"?`)) return;

    setError("");
    setSuccess("");

    const { error: deleteError } = await supabase
      .from("course_topics")
      .delete()
      .eq("id", topic.id);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      setSuccess("Topic deleted successfully.");
      await fetchTopics(unitId);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Loading topic management...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F8FC] p-6 md:p-10">
      <div className="mx-auto max-w-6xl">

        <Link
          href="/admin"
          className="font-semibold text-[#173B70] hover:underline"
        >
          ← Back to Admin Dashboard
        </Link>

        <div className="mb-8 mt-6">
          <h1 className="text-3xl font-bold text-[#172033]">
            Topic Management
          </h1>
          <p className="mt-2 text-gray-600">
            Add and organise topics within your course units.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-lg bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-lg bg-green-50 p-4 text-green-700">
            {success}
          </div>
        )}

        <section className="mb-8 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-bold text-[#173B70]">
            Select Course and Unit
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block font-medium">
                Select Course
              </label>
              <select
                value={courseId}
                onChange={(e) => handleCourseChange(e.target.value)}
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
                Select Unit
              </label>
              <select
                value={unitId}
                onChange={(e) => handleUnitChange(e.target.value)}
                disabled={!courseId}
                className="w-full rounded-lg border p-3 disabled:bg-gray-100"
              >
                <option value="">Choose a unit</option>
                {units.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    Unit {unit.unit_number}: {unit.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {unitId && (
          <>
            <section className="mb-8 rounded-xl bg-white p-6 shadow-sm">
              <h2 className="mb-5 text-xl font-bold text-[#173B70]">
                {editingId ? "Edit Topic" : "Add New Topic"}
              </h2>

              <form onSubmit={saveTopic} className="space-y-4">
                <div className="grid gap-4 md:grid-cols-4">
                  <div>
                    <label className="mb-2 block font-medium">
                      Topic Number
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={topicNumber}
                      onChange={(e) => setTopicNumber(e.target.value)}
                      required
                      className="w-full rounded-lg border p-3"
                    />
                  </div>

                  <div className="md:col-span-3">
                    <label className="mb-2 block font-medium">
                      Topic Title
                    </label>
                    <input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                      placeholder="Enter topic title"
                      className="w-full rounded-lg border p-3"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block font-medium">
                    Description
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    placeholder="Enter topic description"
                    className="w-full rounded-lg border p-3"
                  />
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-[#173B70] px-6 py-3 font-semibold text-white disabled:opacity-50"
                  >
                    {saving
                      ? "Saving..."
                      : editingId
                        ? "Update Topic"
                        : "Add Topic"}
                  </button>

                  {editingId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setTitle("");
                        setDescription("");
                        setTopicNumber(String(topics.length + 1));
                      }}
                      className="rounded-lg border px-6 py-3 font-semibold"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section className="rounded-xl bg-white p-6 shadow-sm">
              <h2 className="mb-5 text-xl font-bold text-[#173B70]">
                Topics ({topics.length})
              </h2>

              {topics.length === 0 ? (
                <p className="text-gray-500">
                  No topics added to this unit yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {topics.map((topic) => (
                    <div
                      key={topic.id}
                      className="flex flex-col justify-between gap-4 rounded-lg border p-4 md:flex-row md:items-center"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#F4B942]">
                          TOPIC {String(topic.topic_number).padStart(2, "0")}
                        </p>
                        <h3 className="font-bold text-[#172033]">
                          {topic.title}
                        </h3>
                        {topic.description && (
                          <p className="mt-1 text-sm text-gray-500">
                            {topic.description}
                          </p>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => editTopic(topic)}
                          className="rounded-lg border border-[#173B70] px-4 py-2 text-sm font-semibold text-[#173B70]"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteTopic(topic)}
                          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
