
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Course = {
  id: string;
  title: string;
  description: string | null;
  category: string;
  thumbnail_url: string | null;
  is_published: boolean;
  created_at: string;
};

export default function AdminCoursesPage() {
  const router = useRouter();

  const [courses, setCourses] = useState<Course[]>([]);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("CSIR-NET");
  const [description, setDescription] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [published, setPublished] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const fetchCourses = useCallback(async () => {
    const { data, error } = await supabase
      .from("courses")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Unable to load courses: " + error.message);
      return;
    }

    setCourses((data ?? []) as Course[]);
    console.log("EDVORA COURSES FROM SUPABASE:", data);
console.log("CONNECTED SUPABASE URL:", process.env.NEXT_PUBLIC_SUPABASE_URL);
  }, []);

  useEffect(() => {
    let active = true;

    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: profile, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

     console.log("EDVORA Admin Check:", {
  email: user.email,
  profile: profile,
  error: error,
});

if (error || profile?.role !== "admin") {
  alert(
    "Admin access check failed. Please check the browser console."
  );
  router.replace("/dashboard");
  return;
}

      if (active) {
        await fetchCourses();
        setLoading(false);
      }
    };

    checkAdmin();

    return () => {
      active = false;
    };
  }, [router, fetchCourses]);

  const addCourse = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");

    if (!title.trim()) {
      setMessage("Please enter a course title.");
      return;
    }

    setSaving(true);

    const { error } = await supabase.from("courses").insert({
      title: title.trim(),
      category,
      description: description.trim() || null,
      thumbnail_url: thumbnailUrl.trim() || null,
      is_published: published,
    });

    if (error) {
      setMessage("Unable to add course: " + error.message);
    } else {
      setTitle("");
      setDescription("");
      setThumbnailUrl("");
      setPublished(false);
      setMessage("Course added successfully!");
      await fetchCourses();
    }

    setSaving(false);
  };

  const togglePublish = async (course: Course) => {
    const { error } = await supabase
      .from("courses")
      .update({ is_published: !course.is_published })
      .eq("id", course.id);

    if (error) {
      setMessage("Unable to update course: " + error.message);
      return;
    }

    setMessage("Course status updated.");
    await fetchCourses();
  };

  const deleteCourse = async (course: Course) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${course.title}"?`
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("courses")
      .delete()
      .eq("id", course.id);

    if (error) {
      setMessage("Unable to delete course: " + error.message);
      return;
    }

    setMessage("Course deleted successfully.");
    await fetchCourses();
  };

  const logout = async () => {
    await supabase.auth.signOut();
    router.replace("/login");
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F8FC]">
        <p className="font-semibold text-[#173B70]">
          Loading course management...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F8FC]">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link href="/admin" className="font-bold text-[#173B70]">
            ← Admin Dashboard
          </Link>

          <button
            onClick={logout}
            className="rounded-lg bg-[#173B70] px-5 py-2 text-sm font-semibold text-white"
          >
            Logout
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-10">
        <p className="font-semibold tracking-widest text-[#F4B942]">
          EDVORA ADMINISTRATION
        </p>

        <h1 className="mt-2 text-3xl font-bold text-[#173B70]">
          Course Management
        </h1>

        <p className="mt-2 text-gray-500">
          Create and manage your examination preparation courses.
        </p>

        {message && (
          <div className="mt-6 rounded-lg border border-blue-100 bg-white p-4 text-sm text-[#173B70]">
            {message}
          </div>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <section className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="mb-6 text-xl font-bold text-[#173B70]">
              Add New Course
            </h2>

            <form onSubmit={addCourse} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Course Title
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. CSIR-NET Life Sciences"
                  required
                  className="w-full rounded-lg border p-3 outline-none focus:border-[#173B70]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Examination Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg border p-3 outline-none focus:border-[#173B70]"
                >
                  <option>CSIR-NET</option>
                  <option>GATE</option>
                  <option>DBT-BET</option>
                  <option>ICMR</option>
                  <option>Other</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Course Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe this course..."
                  rows={4}
                  className="w-full rounded-lg border p-3 outline-none focus:border-[#173B70]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Thumbnail Image URL (Optional)
                </label>
                <input
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  placeholder="https://example.com/image.jpg"
                  className="w-full rounded-lg border p-3 outline-none focus:border-[#173B70]"
                />
              </div>

              <label className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="h-4 w-4"
                />
                Publish this course immediately
              </label>

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-lg bg-[#173B70] px-5 py-3 font-semibold text-white transition hover:bg-[#102c55] disabled:opacity-50"
              >
                {saving ? "Adding Course..." : "Add Course"}
              </button>
            </form>
          </section>

          <section className="rounded-2xl bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-[#173B70]">
                All Courses
              </h2>
              <span className="rounded-full bg-[#F5F8FC] px-3 py-1 text-sm font-semibold">
                {courses.length} Courses
              </span>
            </div>

            {courses.length === 0 ? (
              <div className="rounded-lg bg-[#F5F8FC] p-8 text-center">
                <p className="font-semibold text-gray-600">
                  No courses added yet.
                </p>
                <p className="mt-2 text-sm text-gray-500">
                  Add your first course using the form.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {courses.map((course) => (
                  <article
                    key={course.id}
                    className="rounded-xl border border-gray-100 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-[#173B70]">
                          {course.title}
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">
                          {course.category}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          course.is_published
                            ? "bg-green-100 text-green-700"
                            : "bg-yellow-100 text-yellow-700"
                        }`}
                      >
                        {course.is_published ? "Published" : "Draft"}
                      </span>
                    </div>

                    {course.description && (
                      <p className="mt-3 text-sm text-gray-600">
                        {course.description}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        onClick={() => togglePublish(course)}
                        className="rounded-lg border border-[#173B70] px-3 py-2 text-sm font-semibold text-[#173B70]"
                      >
                        {course.is_published ? "Unpublish" : "Publish"}
                      </button>

                      <button
                        onClick={() => deleteCourse(course)}
                        className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600"
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}
