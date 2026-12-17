
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Announcement = {
  id: string;
  title: string;
  content: string;
  category: string;
  priority: "normal" | "important" | "urgent";
  status: "draft" | "published";
  publish_at: string | null;
  expires_at: string | null;
  created_at: string;
};

const emptyForm = {
  title: "",
  content: "",
  category: "General",
  priority: "normal" as "normal" | "important" | "urgent",
  status: "draft" as "draft" | "published",
  publish_at: "",
  expires_at: "",
};

export default function AdminAnnouncementsPage() {
  const router = useRouter();

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("all");

  const fetchAnnouncements = useCallback(async () => {
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") {
      router.replace("/dashboard");
      return;
    }

    const { data, error } = await supabase
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
    } else {
      setAnnouncements((data || []) as Announcement[]);
    }

    setLoading(false);
  }, [router]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchAnnouncements();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchAnnouncements]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage("");

    if (!form.title.trim() || !form.content.trim()) {
      setMessage("Please enter an announcement title and content.");
      return;
    }

    if (form.expires_at && form.publish_at) {
      if (
        new Date(form.expires_at).getTime() <=
        new Date(form.publish_at).getTime()
      ) {
        setMessage("Expiry date must be later than the publish date.");
        return;
      }
    }

    setSaving(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setMessage("Please log in again.");
      setSaving(false);
      return;
    }

    const payload = {
      title: form.title.trim(),
      content: form.content.trim(),
      category: form.category,
      priority: form.priority,
      status: form.status,
      publish_at: form.publish_at
        ? new Date(form.publish_at).toISOString()
        : new Date().toISOString(),
      expires_at: form.expires_at
        ? new Date(form.expires_at).toISOString()
        : null,
      created_by: user.id,
      updated_at: new Date().toISOString(),
    };

    const result = editingId
      ? await supabase
          .from("announcements")
          .update(payload)
          .eq("id", editingId)
      : await supabase.from("announcements").insert(payload);

    if (result.error) {
      setMessage(result.error.message);
    } else {
      setMessage(
        editingId
          ? "Announcement updated successfully."
          : "Announcement created successfully."
      );
      resetForm();
      await fetchAnnouncements();
    }

    setSaving(false);
  };

  const handleEdit = (announcement: Announcement) => {
    const toLocalInput = (value: string | null) => {
      if (!value) return "";

      const date = new Date(value);
      const offset = date.getTimezoneOffset() * 60000;

      return new Date(date.getTime() - offset)
        .toISOString()
        .slice(0, 16);
    };

    setForm({
      title: announcement.title,
      content: announcement.content,
      category: announcement.category,
      priority: announcement.priority,
      status: announcement.status,
      publish_at: toLocalInput(announcement.publish_at),
      expires_at: toLocalInput(announcement.expires_at),
    });

    setEditingId(announcement.id);

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this announcement?")) {
      return;
    }

    setDeletingId(id);
    setMessage("");

    const { error } = await supabase
      .from("announcements")
      .delete()
      .eq("id", id);

    if (error) {
      setMessage(error.message);
    } else {
      setAnnouncements((previous) =>
        previous.filter((item) => item.id !== id)
      );
      setMessage("Announcement deleted successfully.");

      if (editingId === id) resetForm();
    }

    setDeletingId(null);
  };

  const togglePublish = async (announcement: Announcement) => {
    const nextStatus =
      announcement.status === "published" ? "draft" : "published";

    const { error } = await supabase
      .from("announcements")
      .update({
        status: nextStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", announcement.id);

    if (error) {
      setMessage(error.message);
    } else {
      setMessage(
        nextStatus === "published"
          ? "Announcement published."
          : "Announcement moved to drafts."
      );
      await fetchAnnouncements();
    }
  };

  const filteredAnnouncements = announcements.filter((item) => {
    if (filter === "all") return true;
    return item.status === filter;
  });

  const formatDate = (date: string | null) => {
    if (!date) return "Not scheduled";

    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-slate-500">Loading announcements...</p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-8">

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/admin"
              className="text-sm text-blue-600 hover:underline"
            >
              ← Back to Admin Dashboard
            </Link>

            <h1 className="mt-3 text-3xl font-bold text-slate-900">
              Announcements
            </h1>

            <p className="mt-2 text-slate-500">
              Create and manage announcements for EDVORA students.
            </p>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 px-5 py-3">
            <p className="text-sm text-slate-500">Total Announcements</p>
            <p className="text-2xl font-bold text-slate-900">
              {announcements.length}
            </p>
          </div>
        </div>

        {message && (
          <div
            className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800"
            role="status"
          >
            {message}
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">
            {editingId ? "Edit Announcement" : "Create Announcement"}
          </h2>

          <form onSubmit={handleSave} className="mt-6 space-y-5">

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Announcement Title *
              </label>

              <input
                required
                value={form.title}
                onChange={(e) =>
                  setForm({ ...form, title: e.target.value })
                }
                placeholder="Enter announcement title"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Announcement Content *
              </label>

              <textarea
                required
                rows={5}
                value={form.content}
                onChange={(e) =>
                  setForm({ ...form, content: e.target.value })
                }
                placeholder="Write your announcement here..."
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Category
                </label>

                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-3"
                >
                  <option>General</option>
                  <option>Academic</option>
                  <option>Examination</option>
                  <option>Courses</option>
                  <option>Events</option>
                  <option>Technical</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Priority
                </label>

                <select
                  value={form.priority}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      priority: e.target.value as typeof form.priority,
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-3"
                >
                  <option value="normal">Normal</option>
                  <option value="important">Important</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Status
                </label>

                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value as typeof form.status,
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-3"
                >
                  <option value="draft">Save as Draft</option>
                  <option value="published">Published</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Publish Date
                </label>

                <input
                  type="datetime-local"
                  value={form.publish_at}
                  onChange={(e) =>
                    setForm({ ...form, publish_at: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-3"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Expiry Date (Optional)
              </label>

              <input
                type="datetime-local"
                value={form.expires_at}
                onChange={(e) =>
                  setForm({ ...form, expires_at: e.target.value })
                }
                className="w-full sm:w-1/2 rounded-xl border border-slate-300 px-3 py-3"
              />

              <p className="mt-1 text-xs text-slate-500">
                Leave empty if the announcement should not expire.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Announcement"
                    : "Create Announcement"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel Editing
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-xl font-bold text-slate-900">
              Manage Announcements
            </h2>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2"
            >
              <option value="all">All Announcements</option>
              <option value="published">Published</option>
              <option value="draft">Drafts</option>
            </select>
          </div>

          {filteredAnnouncements.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="font-medium text-slate-700">
                No announcements found.
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Create your first announcement above.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredAnnouncements.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-slate-900">
                          {item.title}
                        </h3>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            item.status === "published"
                              ? "bg-green-100 text-green-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {item.status}
                        </span>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            item.priority === "urgent"
                              ? "bg-red-100 text-red-700"
                              : item.priority === "important"
                                ? "bg-amber-100 text-amber-700"
                                : "bg-blue-100 text-blue-700"
                          }`}
                        >
                          {item.priority}
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-slate-500">
                        {item.category} · Created{" "}
                        {formatDate(item.created_at)}
                      </p>

                      <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                        {item.content}
                      </p>

                      <div className="mt-3 text-xs text-slate-500 space-y-1">
                        <p>Publish: {formatDate(item.publish_at)}</p>
                        <p>
                          Expiry:{" "}
                          {item.expires_at
                            ? formatDate(item.expires_at)
                            : "No expiry"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                    <button
                      onClick={() => handleEdit(item)}
                      className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => togglePublish(item)}
                      className="rounded-lg border border-blue-200 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
                    >
                      {item.status === "published"
                        ? "Unpublish"
                        : "Publish"}
                    </button>

                    <button
                      onClick={() => handleDelete(item.id)}
                      disabled={deletingId === item.id}
                      className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      {deletingId === item.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
