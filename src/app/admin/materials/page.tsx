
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
  title: string;
  unit_number: number;
};

type Topic = {
  id: string;
  title: string;
  topic_number: number;
};

type Material = {
  id: string;
  title: string;
  description: string | null;
  file_type: string;
  is_published: boolean;
  storage_path: string | null;
  topic_id: string;
};

export default function AdminMaterialsPage() {
  const router = useRouter();

  const [courses, setCourses] = useState<Course[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);

  const [courseId, setCourseId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [topicId, setTopicId] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const checkAdmin = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return false;
    }

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (error || profile?.role !== "admin") {
      router.replace("/dashboard");
      return false;
    }

    return true;
  }, [router]);

  const fetchCourses = useCallback(async () => {
    const { data, error } = await supabase
      .from("courses")
      .select("id, title")
      .order("title");

    if (error) throw error;

    setCourses(data || []);
  }, []);

  const fetchUnits = useCallback(async (selectedCourse: string) => {
    setUnits([]);
    setTopics([]);
    setUnitId("");
    setTopicId("");

    if (!selectedCourse) return;

    const { data, error } = await supabase
      .from("course_units")
      .select("id, title, unit_number")
      .eq("course_id", selectedCourse)
      .order("unit_number");

    if (error) throw error;

    setUnits(data || []);
  }, []);

  const fetchTopics = useCallback(async (selectedUnit: string) => {
    setTopics([]);
    setTopicId("");

    if (!selectedUnit) return;

    const { data, error } = await supabase
      .from("course_topics")
      .select("id, title, topic_number")
      .eq("unit_id", selectedUnit)
      .order("topic_number");

    if (error) throw error;

    setTopics(data || []);
  }, []);

  const fetchMaterials = useCallback(async () => {
    const { data, error } = await supabase
      .from("course_materials")
      .select("id, title, description, file_type, is_published, storage_path, topic_id")
      .order("created_at", { ascending: false });

    if (error) throw error;

    setMaterials(data || []);
  }, []);

  useEffect(() => {
  let cancelled = false;

  async function initialize() {
    try {
      const allowed = await checkAdmin();

      if (!allowed || cancelled) return;

      await fetchCourses();
      if (cancelled) return;

      await fetchMaterials();
    } catch (error) {
      if (!cancelled) {
        setMessage(
          error instanceof Error
            ? error.message
            : "Unable to load materials."
        );
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  }

  initialize();

  return () => {
    cancelled = true;
  };
}, [checkAdmin, fetchCourses, fetchMaterials]);

  async function addMaterial(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!courseId || !unitId || !topicId || !title.trim() || !file) {
      setMessage("Please select a course, unit, topic and PDF file.");
      return;
    }

    if (file.type !== "application/pdf") {
      setMessage("Please upload a PDF file only.");
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      setMessage("PDF size must be 25 MB or less.");
      return;
    }

    try {
      setSaving(true);
      setMessage("");

      const { data: { user } } = await supabase.auth.getUser();

      if (!user) throw new Error("Please log in again.");

      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const storagePath = `${user.id}/${crypto.randomUUID()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("edvora-materials")
        .upload(storagePath, file, {
          contentType: "application/pdf",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { error: insertError } = await supabase
        .from("course_materials")
        .insert({
          topic_id: topicId,
          title: title.trim(),
          description: description.trim(),
          file_url: "",
          storage_path: storagePath,
          file_type: "PDF",
          file_size: file.size,
          is_published: false,
        });

      if (insertError) {
        await supabase.storage
          .from("edvora-materials")
          .remove([storagePath]);

        throw insertError;
      }

      setTitle("");
      setDescription("");
      setFile(null);

      const input = document.getElementById("material-file") as HTMLInputElement;
      if (input) input.value = "";

      setMessage("PDF uploaded successfully as an unpublished material.");

      await fetchMaterials();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to upload PDF."
      );
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(material: Material) {
    const { error } = await supabase
      .from("course_materials")
      .update({ is_published: !material.is_published })
      .eq("id", material.id);

    if (error) {
      setMessage(error.message);
      return;
    }

    await fetchMaterials();
  }

  async function deleteMaterial(material: Material) {
    if (!window.confirm(`Delete "${material.title}" permanently?`)) return;

    try {
      if (material.storage_path) {
        const { error: storageError } = await supabase.storage
          .from("edvora-materials")
          .remove([material.storage_path]);

        if (storageError) throw storageError;
      }

      const { error } = await supabase
        .from("course_materials")
        .delete()
        .eq("id", material.id);

      if (error) throw error;

      await fetchMaterials();
      setMessage("Material deleted successfully.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to delete material."
      );
    }
  }

  if (loading) {
    return <div className="p-10 text-center">Loading materials...</div>;
  }

  return (
    <main className="min-h-screen bg-[#F5F8FC] p-6">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/admin"
          className="font-semibold text-[#173B70] hover:underline"
        >
          ← Back to Admin Dashboard
        </Link>

        <h1 className="mt-6 text-3xl font-bold text-[#172033]">
          Study Materials Management
        </h1>

        <p className="mt-2 text-gray-600">
          Upload and manage PDF notes for individual course topics.
        </p>

        {message && (
          <div className="mt-5 rounded-lg bg-blue-50 p-4 text-blue-800">
            {message}
          </div>
        )}

        <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#173B70]">
            Upload New PDF
          </h2>

          <form onSubmit={addMaterial} className="mt-5 space-y-4">
            <div>
              <label className="mb-2 block font-medium">Course</label>
              <select
                value={courseId}
                onChange={(e) => {
                  const value = e.target.value;
                  setCourseId(value);
                  setUnitId("");
                  setTopicId("");
                  setTopics([]);
                  fetchUnits(value).catch((error) =>
                    setMessage(error.message)
                  );
                }}
                className="w-full rounded-lg border p-3"
                required
              >
                <option value="">Select Course</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block font-medium">Unit</label>
              <select
                value={unitId}
                onChange={(e) => {
                  const value = e.target.value;
                  setUnitId(value);
                  fetchTopics(value).catch((error) =>
                    setMessage(error.message)
                  );
                }}
                className="w-full rounded-lg border p-3"
                required
                disabled={!courseId}
              >
                <option value="">Select Unit</option>
                {units.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    Unit {unit.unit_number}: {unit.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block font-medium">Topic</label>
              <select
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                className="w-full rounded-lg border p-3"
                required
                disabled={!unitId}
              >
                <option value="">Select Topic</option>
                {topics.map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.topic_number}. {topic.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block font-medium">Material Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Example: Carbohydrates - Complete Notes"
                className="w-full rounded-lg border p-3"
                required
              />
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Description (Optional)
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief description of this PDF"
                className="w-full rounded-lg border p-3"
                rows={3}
              />
            </div>

            <div>
              <label className="mb-2 block font-medium">PDF File</label>
              <input
                id="material-file"
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full rounded-lg border p-3"
                required
              />
              <p className="mt-1 text-sm text-gray-500">
                PDF only · Maximum 25 MB
              </p>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#173B70] px-6 py-3 font-semibold text-white hover:bg-[#102B52] disabled:opacity-50"
            >
              {saving ? "Uploading..." : "Upload PDF"}
            </button>
          </form>
        </section>

        <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#173B70]">
            Uploaded Materials ({materials.length})
          </h2>

          {materials.length === 0 ? (
            <p className="mt-5 text-gray-500">
              No study materials uploaded yet.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {materials.map((material) => (
                <div
                  key={material.id}
                  className="flex flex-col justify-between gap-4 rounded-lg border p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <h3 className="font-bold text-[#172033]">
                      {material.title}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {material.file_type} · {material.description}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      {material.storage_path || "Storage path unavailable"}
                    </p>
                    <span
                      className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                        material.is_published
                          ? "bg-green-100 text-green-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      {material.is_published ? "Published" : "Unpublished"}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => togglePublish(material)}
                      className="rounded-lg border px-3 py-2 text-sm font-semibold text-[#173B70]"
                    >
                      {material.is_published ? "Unpublish" : "Publish"}
                    </button>

                    <button
                      onClick={() => deleteMaterial(material)}
                      className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white"
                    >
                      Delete
                    </button>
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
