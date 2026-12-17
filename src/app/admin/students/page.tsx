
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Student = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
};

type Course = {
  id: string;
  title: string;
};

type Subscription = {
  id: string;
  user_id: string;
  course_id: string;
  status: string;
  starts_at: string | null;
  ends_at: string | null;
  duration_label: string | null;
};

type Video = {
  id: string;
  course_id: string;
};

type Progress = {
  user_id: string;
  video_id: string;
  completed_at: string;
};

type StudentPerformance = {
  id: string;
  name: string;
  email: string;
  phone: string;
  courses: string[];
  completed: number;
  total: number;
  percentage: number;
  lastActivity: string | null;
  subscriptions: {
    id: string;
    course: string;
    status: string;
    duration: string;
    starts: string;
    ends: string;
  }[];
};

export default function AdminStudentsPage() {
  const router = useRouter();

  const [students, setStudents] = useState<StudentPerformance[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editingStudent, setEditingStudent] =
    useState<StudentPerformance | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [editMessage, setEditMessage] = useState("");

  const [historyStudent, setHistoryStudent] =
    useState<StudentPerformance | null>(null);

  const [accountLoading, setAccountLoading] = useState<string | null>(null);
  const [accountMessage, setAccountMessage] = useState("");
  const [blockedStudents, setBlockedStudents] = useState<
  Record<string, boolean>
>({});

  const fetchStudents = useCallback(async () => {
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

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profileError || profile?.role !== "admin") {
        router.replace("/dashboard");
        return;
      }

      const [
        studentsResult,
        coursesResult,
        subscriptionsResult,
        videosResult,
        progressResult,
      ] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name, email, phone")
          .eq("role", "student")
          .order("full_name"),

        supabase.from("courses").select("id, title"),

        supabase
          .from("course_subscriptions")
          .select(
            "id, user_id, course_id, status, starts_at, ends_at, duration_label"
          ),

        supabase
          .from("course_videos")
          .select("id, course_id")
          .eq("is_published", true),

        supabase
          .from("course_video_progress")
          .select("user_id, video_id, completed_at"),
      ]);

      const results = [
        studentsResult,
        coursesResult,
        subscriptionsResult,
        videosResult,
        progressResult,
      ];

      const failed = results.find((result) => result.error);

      if (failed?.error) {
        throw new Error(failed.error.message);
      }

      const studentList = (studentsResult.data || []) as Student[];
      const courseList = (coursesResult.data || []) as Course[];
      const subscriptions = (subscriptionsResult.data ||
        []) as Subscription[];
      const videos = (videosResult.data || []) as Video[];
      const progress = (progressResult.data || []) as Progress[];

      const now = new Date();

      const getSubscriptionStatus = (sub: Subscription) => {
        if (sub.status !== "active") return sub.status;

        const start = sub.starts_at ? new Date(sub.starts_at) : null;
        const end = sub.ends_at ? new Date(sub.ends_at) : null;

        if (start && start > now) return "upcoming";
        if (end && end < now) return "expired";

        return "active";
      };

      const activeSubscriptions = subscriptions.filter(
        (sub) => getSubscriptionStatus(sub) === "active"
      );

      const performance: StudentPerformance[] = studentList.map((student) => {
        const enrolledCourses = activeSubscriptions
          .filter((sub) => sub.user_id === student.id)
          .map((sub) => sub.course_id);

        const uniqueCourses = [...new Set(enrolledCourses)];

        const studentVideos = videos.filter((video) =>
          uniqueCourses.includes(video.course_id)
        );

        const videoIds = studentVideos.map((video) => video.id);

        const studentProgress = progress.filter(
          (item) =>
            item.user_id === student.id &&
            videoIds.includes(item.video_id)
        );

        const completedVideoIds = new Set(
          studentProgress.map((item) => item.video_id)
        );

        const completed = completedVideoIds.size;
        const total = studentVideos.length;

        const lastActivity = studentProgress.length
          ? studentProgress
              .map((item) => item.completed_at)
              .sort(
                (a, b) =>
                  new Date(b).getTime() - new Date(a).getTime()
              )[0]
          : null;

        const studentSubscriptions = subscriptions
          .filter((sub) => sub.user_id === student.id)
          .map((sub) => {
            const course = courseList.find(
              (item) => item.id === sub.course_id
            );

            return {
              id: sub.id,
              course: course?.title || "Course unavailable",
              status: getSubscriptionStatus(sub),
              duration: sub.duration_label || "Not specified",
              starts: sub.starts_at || "",
              ends: sub.ends_at || "",
            };
          })
          .sort((a, b) => {
            const dateA = a.starts ? new Date(a.starts).getTime() : 0;
            const dateB = b.starts ? new Date(b.starts).getTime() : 0;
            return dateB - dateA;
          });

        return {
          id: student.id,
          name: student.full_name || "Unnamed Student",
          email: student.email || "Not available",
          phone: student.phone || "Not available",
          courses: courseList
            .filter((course) => uniqueCourses.includes(course.id))
            .map((course) => course.title),
          completed,
          total,
          percentage:
            total > 0 ? Math.round((completed / total) * 100) : 0,
          lastActivity,
          subscriptions: studentSubscriptions,
        };
      });

      setStudents(performance);

// Retrieve account status for every student.
const {
  data: { session },
} = await supabase.auth.getSession();

if (session?.access_token) {
  const statusResults = await Promise.all(
    performance.map(async (student) => {
      try {
        const response = await fetch(
          `/api/admin/students/${student.id}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
            cache: "no-store",
          }
        );

        if (!response.ok) {
          return [student.id, false] as const;
        }

        const result = await response.json();

        return [student.id, result.blocked === true] as const;
      } catch {
        return [student.id, false] as const;
      }
    })
  );

  setBlockedStudents(Object.fromEntries(statusResults));
}
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load student information."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStudents();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchStudents]);

  const filteredStudents = students.filter((student) => {
    const searchText = search.toLowerCase();

    return (
      student.name.toLowerCase().includes(searchText) ||
      student.email.toLowerCase().includes(searchText) ||
      student.phone.toLowerCase().includes(searchText)
    );
  });

  const formatDate = (date: string | null) => {
    if (!date) return "No activity yet";

    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const formatSubscriptionDate = (date: string) => {
    if (!date) return "Not specified";

    return new Date(date).toLocaleDateString("en-IN", {
      dateStyle: "medium",
    });
  };

  const totalCompleted = students.reduce(
    (sum, student) => sum + student.completed,
    0
  );

  const activeStudents = students.filter(
    (student) => student.courses.length > 0
  ).length;

  const openEdit = (student: StudentPerformance) => {
    setEditingStudent(student);
    setEditName(student.name === "Unnamed Student" ? "" : student.name);
    setEditPhone(student.phone === "Not available" ? "" : student.phone);
    setEditMessage("");
  };

  const saveStudent = async () => {
    if (!editingStudent) return;

    if (!editName.trim()) {
      setEditMessage("Please enter the student's name.");
      return;
    }

    setSaving(true);
    setEditMessage("");

    try {
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          full_name: editName.trim(),
          phone: editPhone.trim() || null,
        })
        .eq("id", editingStudent.id)
        .eq("role", "student");

      if (updateError) throw updateError;

      setStudents((previous) =>
        previous.map((student) =>
          student.id === editingStudent.id
            ? {
                ...student,
                name: editName.trim(),
                phone: editPhone.trim() || "Not available",
              }
            : student
        )
      );

      setEditingStudent(null);
    } catch (err) {
      setEditMessage(
        err instanceof Error
          ? err.message
          : "Unable to update student details."
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleStudentAccount = async (
    studentId: string,
    action: "block" | "unblock"
  ) => {
    const confirmed = window.confirm(
      action === "block"
        ? "Are you sure you want to block this student?"
        : "Are you sure you want to unblock this student?"
    );

    if (!confirmed) return;

    setAccountLoading(studentId);
    setAccountMessage("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error("Please log in again.");
      }

      const response = await fetch(`/api/admin/students/${studentId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ action }),
      });
      console.log("Block API status:", response.status);

      const result = await response.json();
console.log("Block API response:", result);

      if (!response.ok) {
        throw new Error(result.error || "Unable to update account.");
      }

      setBlockedStudents((previous) => ({
  ...previous,
  [studentId]: action === "block",
}));

setAccountMessage(result.message);
    } catch (err) {
      setAccountMessage(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setAccountLoading(null);
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-700";
      case "cancelled":
        return "bg-red-100 text-red-700";
      case "expired":
        return "bg-gray-100 text-gray-700";
      case "pending":
        return "bg-yellow-100 text-yellow-700";
      case "upcoming":
        return "bg-blue-100 text-blue-700";
      case "rejected":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F8FC]">
        <p className="font-semibold text-[#173B70]">
          Loading student performance...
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
            href="/admin"
            className="rounded-lg bg-[#173B70] px-5 py-2 text-sm font-semibold text-white"
          >
            ← Admin Dashboard
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-10">
        <div className="mb-8">
          <p className="font-semibold tracking-widest text-[#F4B942]">
            EDVORA ADMINISTRATION
          </p>

          <h1 className="mt-2 text-3xl font-bold text-[#173B70]">
            Student Management
          </h1>

          <p className="mt-2 text-gray-500">
            Manage student details, subscriptions and learning progress.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {accountMessage && (
          <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
            {accountMessage}
          </div>
        )}

        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Registered Students</p>
            <p className="mt-2 text-3xl font-bold text-[#173B70]">
              {students.length}
            </p>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">
              Students with Active Courses
            </p>
            <p className="mt-2 text-3xl font-bold text-green-600">
              {activeStudents}
            </p>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Lessons Completed</p>
            <p className="mt-2 text-3xl font-bold text-[#173B70]">
              {totalCompleted}
            </p>
          </div>
        </div>

        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#172033]">
              All Students
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {filteredStudents.length} student(s) found
            </p>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email or phone..."
              className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#173B70] sm:w-80"
            />

            <button
              onClick={fetchStudents}
              className="shrink-0 rounded-lg bg-[#173B70] px-4 py-3 text-sm font-semibold text-white"
            >
              Refresh
            </button>
          </div>
        </div>

        <div className="space-y-5">
          {filteredStudents.length === 0 ? (
            <div className="rounded-xl bg-white p-10 text-center text-gray-500 shadow-sm">
              No students found.
            </div>
          ) : (
            filteredStudents.map((student) => (
              <div
                key={student.id}
                className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 md:flex-row">
                  <div>
                    <Link
                      href={`/admin/students/${student.id}`}
                      className="text-lg font-bold text-[#173B70] hover:text-[#F4B942]"
                    >
                      {student.name}
                    </Link>

                    <p className="mt-1 text-sm text-gray-500">
                      {student.email}
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                      {student.phone}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        onClick={() => openEdit(student)}
                        className="rounded-lg border border-[#173B70] px-3 py-2 text-xs font-semibold text-[#173B70] hover:bg-blue-50"
                      >
                        Edit Details
                      </button>

                      <button
                        onClick={() => setHistoryStudent(student)}
                        className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                      >
                        Subscription History ({student.subscriptions.length})
                      </button>

                      <button
  onClick={() =>
    toggleStudentAccount(
      student.id,
      blockedStudents[student.id] ? "unblock" : "block"
    )
  }
  disabled={accountLoading === student.id}
  className={`rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
    blockedStudents[student.id]
      ? "border-green-300 text-green-700 hover:bg-green-50"
      : "border-red-300 text-red-700 hover:bg-red-50"
  }`}
>
  {accountLoading === student.id
    ? "Processing..."
    : blockedStudents[student.id]
      ? "Unblock Student"
      : "Block Student"}
</button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <div className="rounded-lg bg-blue-50 px-4 py-3">
                      <p className="text-xs text-gray-500">Courses</p>
                      <p className="text-xl font-bold text-[#173B70]">
                        {student.courses.length}
                      </p>
                    </div>

                    <div className="rounded-lg bg-green-50 px-4 py-3">
                      <p className="text-xs text-gray-500">Completed</p>
                      <p className="text-xl font-bold text-green-700">
                        {student.completed}/{student.total}
                      </p>
                    </div>

                    <div className="rounded-lg bg-yellow-50 px-4 py-3">
                      <p className="text-xs text-gray-500">Progress</p>
                      <p className="text-xl font-bold text-[#173B70]">
                        {student.percentage}%
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="font-semibold text-gray-600">
                      Learning Progress
                    </span>
                    <span className="font-bold text-[#173B70]">
                      {student.percentage}%
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-[#173B70] transition-all"
                      style={{ width: `${student.percentage}%` }}
                    />
                  </div>
                </div>

                <div className="mt-5">
                  <p className="text-sm font-semibold text-gray-700">
                    Enrolled Courses
                  </p>

                  {student.courses.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {student.courses.map((course) => (
                        <span
                          key={course}
                          className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-[#173B70]"
                        >
                          {course}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-gray-400">
                      No active course subscriptions.
                    </p>
                  )}
                </div>

                <div className="mt-5 border-t border-gray-100 pt-4">
                  <p className="text-xs text-gray-400">
                    Last learning activity
                  </p>
                  <p className="mt-1 text-sm font-medium text-gray-600">
                    {formatDate(student.lastActivity)}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {editingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-[#173B70]">
              Edit Student Details
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Update the student&apos;s profile information.
            </p>

            <div className="mt-5">
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Full Name
              </label>
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#173B70]"
                placeholder="Student name"
              />
            </div>

            <div className="mt-4">
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Email Address
              </label>
              <input
                value={editingStudent.email}
                disabled
                className="w-full rounded-lg border border-gray-200 bg-gray-100 px-4 py-3 text-sm text-gray-500"
              />
              <p className="mt-1 text-xs text-gray-400">
                Login email is managed separately.
              </p>
            </div>

            <div className="mt-4">
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Mobile Number
              </label>
              <input
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#173B70]"
                placeholder="Mobile number"
              />
            </div>

            {editMessage && (
              <p className="mt-3 text-sm text-red-600">{editMessage}</p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setEditingStudent(null)}
                disabled={saving}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-600"
              >
                Cancel
              </button>

              <button
                onClick={saveStudent}
                disabled={saving}
                className="rounded-lg bg-[#173B70] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {historyStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[#173B70]">
                  Subscription History
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {historyStudent.name}
                </p>
              </div>

              <button
                onClick={() => setHistoryStudent(null)}
                className="rounded-lg px-3 py-1 text-xl text-gray-500 hover:bg-gray-100"
                aria-label="Close subscription history"
              >
                ×
              </button>
            </div>

            {historyStudent.subscriptions.length === 0 ? (
              <div className="mt-6 rounded-lg bg-gray-50 p-6 text-center text-sm text-gray-500">
                No subscription history found.
              </div>
            ) : (
              <div className="mt-6 max-h-[60vh] space-y-4 overflow-y-auto">
                {historyStudent.subscriptions.map((sub) => (
                  <div
                    key={sub.id}
                    className="rounded-xl border border-gray-100 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-bold text-[#173B70]">
                        {sub.course}
                      </h3>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyle(sub.status)}`}
                      >
                        {sub.status}
                      </span>
                    </div>

                    <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                      <div>
                        <p className="text-xs text-gray-400">Duration</p>
                        <p className="mt-1 font-medium text-gray-700">
                          {sub.duration}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-400">Start Date</p>
                        <p className="mt-1 font-medium text-gray-700">
                          {formatSubscriptionDate(sub.starts)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-400">Expiry Date</p>
                        <p className="mt-1 font-medium text-gray-700">
                          {sub.ends
                            ? formatSubscriptionDate(sub.ends)
                            : "Lifetime / Not specified"}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setHistoryStudent(null)}
                className="rounded-lg bg-[#173B70] px-5 py-2 text-sm font-semibold text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="bg-[#172033] px-5 py-7 text-center text-sm text-gray-300">
        <p className="font-semibold text-white">EDVORA</p>
        <p className="mt-2">LEARN · GROW · EXCEL</p>
        <p className="mt-3">© 2026 EDVORA. All rights reserved.</p>
      </footer>
    </main>
  );
}
