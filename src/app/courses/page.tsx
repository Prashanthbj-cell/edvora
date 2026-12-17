
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Course = {
  id: string;
  title: string;
  category: string;
  description: string | null;
};

type RequestStatus = {
  [courseId: string]: string;
};

export default function CoursesPage() {
  const router = useRouter();

  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [statuses, setStatuses] = useState<RequestStatus>({});
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchCourses() {
      try {
        const category = new URLSearchParams(
  window.location.search
).get("category");

setSelectedCategory(category || "");

let courseQuery = supabase
  .from("courses")
  .select("id, title, category, description")
  .eq("is_published", true);

if (category) {
  courseQuery = courseQuery.eq("category", category);
}

const { data: courseData, error: courseError } =
  await courseQuery.order("title");

        if (courseError) throw courseError;

        setCourses(courseData || []);

        const { data: authData } = await supabase.auth.getUser();

        if (authData.user) {
          const userId = authData.user.id;

          const [{ data: requests, error: requestError },
            { data: subscriptions, error: subscriptionError }] =
            await Promise.all([
              supabase
                .from("course_access_requests")
                .select("course_id, status")
                .eq("user_id", userId),

              supabase
                .from("course_subscriptions")
                .select("course_id, status, starts_at, ends_at")
                .eq("user_id", userId),
            ]);

          if (requestError) throw requestError;
          if (subscriptionError) throw subscriptionError;

          const statusMap: RequestStatus = {};
          const now = Date.now();

          (requests || []).forEach((request) => {
  const courseSubscriptions = (subscriptions || []).filter(
    (item) => item.course_id === request.course_id
  );

  const activeSubscription = courseSubscriptions.find((item) => {
    const start = item.starts_at
      ? new Date(item.starts_at).getTime()
      : null;

    const end = item.ends_at
      ? new Date(item.ends_at).getTime()
      : null;

    return (
      item.status === "active" &&
      (start === null || start <= now) &&
      (end === null || end > now)
    );
  });

  const cancelledSubscription = courseSubscriptions.some(
    (item) => item.status === "cancelled"
  );

  const expiredSubscription = courseSubscriptions.some(
    (item) =>
      item.status === "expired" ||
      (item.status === "active" &&
        item.ends_at &&
        new Date(item.ends_at).getTime() <= now)
  );

  if (activeSubscription) {
  statusMap[request.course_id] = "approved";
} else if (request.status === "pending") {
  statusMap[request.course_id] = "pending";
} else if (request.status === "rejected") {
  statusMap[request.course_id] = "rejected";
} else if (cancelledSubscription) {
  statusMap[request.course_id] = "revoked";
} else if (expiredSubscription) {
  statusMap[request.course_id] = "expired";
}
});

          setStatuses(statusMap);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load courses."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchCourses();
  }, []);

  async function requestAccess(courseId: string) {
    setMessage("");
    setError("");
    setRequesting(courseId);

    const { data: authData } = await supabase.auth.getUser();

    if (!authData.user) {
      router.push("/login");
      setRequesting("");
      return;
    }

    const { data: existing, error: existingError } = await supabase
      .from("course_access_requests")
      .select("status")
      .eq("user_id", authData.user.id)
      .eq("course_id", courseId)
      .maybeSingle();

    if (existingError) {
      setError(existingError.message);
      setRequesting("");
      return;
    }

    if (existing) {
      setMessage("You have already submitted a request for this course.");
      setRequesting("");
      return;
    }

    const { error: insertError } = await supabase
      .from("course_access_requests")
      .insert({
        user_id: authData.user.id,
        course_id: courseId,
      });

    if (insertError) {
      setError(insertError.message);
    } else {
      setStatuses((previous) => ({
        ...previous,
        [courseId]: "pending",
      }));
      setMessage("Your access request has been submitted successfully.");
    }

    setRequesting("");
  }
  async function requestAccessAgain(courseId: string) {
  setMessage("");
  setError("");
  setRequesting(courseId);

  const { data: authData } = await supabase.auth.getUser();

  if (!authData.user) {
    router.push("/login");
    setRequesting("");
    return;
  }

  const { error: requestError } = await supabase.rpc(
    "request_course_access_again",
    { p_course_id: courseId }
  );

  if (requestError) {
    setError(requestError.message);
  } else {
    setStatuses((previous) => ({
      ...previous,
      [courseId]: "pending",
    }));

    setMessage(
      "Your new access request has been submitted successfully."
    );
  }

  setRequesting("");
}

  return (
    <main className="min-h-screen bg-[#F5F8FC] px-6 py-12">
      <div className="mx-auto max-w-7xl">
        <Link
          href="/dashboard"
          className="font-semibold text-[#173B70] hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <h1 className="mt-8 text-3xl font-bold text-[#172033]">
          {selectedCategory
  ? `${selectedCategory} Courses`
  : "Explore Courses"}
        </h1>

        <p className="mt-3 text-gray-600">
          Choose a course and request access to start learning with EDVORA.
        </p>

        {message && (
          <p className="mt-6 rounded-lg bg-green-50 p-4 text-green-700">
            {message}
          </p>
        )}

        {error && (
          <p className="mt-6 rounded-lg bg-red-50 p-4 text-red-700">
            {error}
          </p>
        )}

        {loading ? (
          <p className="mt-8 text-gray-500">Loading courses...</p>
        ) : courses.length === 0 ? (
          <p className="mt-8 rounded-lg bg-white p-6 text-gray-500">
            {selectedCategory
  ? `No published ${selectedCategory} courses are available yet.`
  : "No published courses are available yet."}
          </p>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => {
              const status = statuses[course.id];

              return (
                <div
                  key={course.id}
                  className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm"
                >
                  <span className="text-sm font-semibold text-[#55749E]">
                    {course.category}
                  </span>

                  <h2 className="mt-3 text-xl font-bold text-[#172033]">
                    {course.title}
                  </h2>

                  <p className="mt-3 min-h-12 text-sm text-gray-600">
                    {course.description || "Explore this course on EDVORA."}
                  </p>

                  {status === "pending" ? (
                    <p className="mt-6 font-semibold text-amber-600">
                      Request Pending
                    </p>
                  ) : status === "approved" ? (
                    <div className="mt-6">
                      <p className="font-semibold text-green-700">
                        Access Approved
                      </p>
                      <Link
                        href={`/learn/${course.id}`}
                        className="mt-3 block rounded-lg bg-[#173B70] px-5 py-3 text-center font-semibold text-white hover:bg-[#102B54]"
                      >
                        Continue Learning →
                      </Link>
                    </div>
                  ) : status === "revoked" ? (
  <div className="mt-6">
    <p className="font-semibold text-red-600">
      Access Revoked
    </p>

    <button
      onClick={() => requestAccessAgain(course.id)}
      disabled={requesting === course.id}
      className="mt-3 rounded-lg bg-[#173B70] px-5 py-3 font-semibold text-white hover:bg-[#102B54] disabled:opacity-50"
    >
      {requesting === course.id
        ? "Submitting..."
        : "Request Access Again"}
    </button>
  </div>
                  ) : status === "expired" ? (
                    <p className="mt-6 font-semibold text-red-600">
                      Access Expired
                    </p>
                  ) : status === "rejected" ? (
  <p className="mt-6 font-semibold text-red-600">
    Request Rejected
  </p>) : (
  <button
                      onClick={() => requestAccess(course.id)}
                      disabled={requesting === course.id}
                      className="mt-6 rounded-lg bg-[#173B70] px-5 py-3 font-semibold text-white hover:bg-[#102B54] disabled:opacity-50"
                    >
                      {requesting === course.id
                        ? "Submitting..."
                        : "Request Access"}
                        
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
