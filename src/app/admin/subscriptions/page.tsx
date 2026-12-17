
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Subscription = {
  id: string;
  user_id: string;
  course_id: string;
  status: string;
  amount_paid: number | null;
  currency: string;
  starts_at: string | null;
  ends_at: string | null;
  duration_label: string | null;
  created_at: string;
  studentName?: string;
studentEmail?: string;
studentPhone?: string;
courseName?: string;
};

type AccessRequest = {
  id: string;
  user_id: string;
  course_id: string;
  status: string;
  requested_at: string;
  studentName: string;
  courseName: string;
};

const durations = [
  { label: "1 Month", value: "1_month" },
  { label: "3 Months", value: "3_months" },
  { label: "6 Months", value: "6_months" },
  { label: "12 Months", value: "12_months" },
  { label: "Lifetime", value: "lifetime" },
  { label: "Custom (Days)", value: "custom" },
];

function toDateInput(value: string | null) {
  if (!value) return "";

  const date = new Date(value);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function startOfDate(dateValue: string) {
  const [year, month, day] = dateValue.split("-").map(Number);

  return new Date(year, month - 1, day, 0, 0, 0, 0).toISOString();
}

function endOfDate(dateValue: string) {
  const [year, month, day] = dateValue.split("-").map(Number);

  return new Date(year, month - 1, day, 23, 59, 59, 999).toISOString();
}

function calculateDurationDays(start: string, end: string) {
  const startParts = start.split("-").map(Number);
  const endParts = end.split("-").map(Number);

  const startUTC = Date.UTC(
    startParts[0],
    startParts[1] - 1,
    startParts[2]
  );

  const endUTC = Date.UTC(
    endParts[0],
    endParts[1] - 1,
    endParts[2]
  );

  return Math.floor((endUTC - startUTC) / 86400000) + 1;
}

export default function AdminSubscriptionsPage() {
  const router = useRouter();

  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [requests, setRequests] = useState<AccessRequest[]>([]);

  const [durationsSelected, setDurationsSelected] = useState<
    Record<string, string>
  >({});

  const [customDays, setCustomDays] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState("");

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Subscription editing states
  const [editingSubscriptionId, setEditingSubscriptionId] = useState<
    string | null
  >(null);

  const [editStartsAt, setEditStartsAt] = useState("");
  const [editEndsAt, setEditEndsAt] = useState("");
  const [editSaving, setEditSaving] = useState(false);

  useEffect(() => {
    const checkAdminAndFetch = async () => {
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
      setLoading(false);
    };

    checkAdminAndFetch();
  }, [router]);

  async function fetchData() {
    setError("");

    const { data: subscriptionData, error: subscriptionError } =
      await supabase
        .from("course_subscriptions")
        .select("*")
        .order("created_at", { ascending: false });

    if (subscriptionError) {
      setError(subscriptionError.message);
    } else {
      const enrichedSubscriptions = await Promise.all(
        (subscriptionData || []).map(async (item) => {
          const [{ data: profile }, { data: course }] = await Promise.all([
            supabase
  .from("profiles")
  .select("full_name, email, phone")
  .eq("id", item.user_id)
  .maybeSingle(),

            supabase
              .from("courses")
              .select("title")
              .eq("id", item.course_id)
              .maybeSingle(),
          ]);

          return {
  ...item,
  studentName: profile?.full_name || "Unknown Student",
  studentEmail: profile?.email || "Not available",
  studentPhone: profile?.phone || "Not available",
  courseName: course?.title || "Unknown Course",
};
        })
      );

      setSubscriptions(enrichedSubscriptions);
    }

    const { data: requestData, error: requestError } = await supabase
      .from("course_access_requests")
      .select("*")
      .order("requested_at", { ascending: false });

    if (requestError) {
      setError((previous) =>
        previous
          ? `${previous} | ${requestError.message}`
          : requestError.message
      );
      return;
    }

    const enrichedRequests = await Promise.all(
      (requestData || []).map(async (request) => {
        const [{ data: profile }, { data: course }] = await Promise.all([
          supabase
            .from("profiles")
            .select("full_name")
            .eq("id", request.user_id)
            .maybeSingle(),

          supabase
            .from("courses")
            .select("title")
            .eq("id", request.course_id)
            .maybeSingle(),
        ]);

        return {
          ...request,
          studentName: profile?.full_name || "Student",
          courseName: course?.title || "Course",
        };
      })
    );

    setRequests(enrichedRequests);
  }

  function calculateExpiry(
    start: Date,
    duration: string,
    days: string
  ) {
    const expiry = new Date(start);

    switch (duration) {
      case "1_month":
        expiry.setMonth(expiry.getMonth() + 1);
        break;

      case "3_months":
        expiry.setMonth(expiry.getMonth() + 3);
        break;

      case "6_months":
        expiry.setMonth(expiry.getMonth() + 6);
        break;

      case "12_months":
        expiry.setFullYear(expiry.getFullYear() + 1);
        break;

      case "custom":
        expiry.setDate(expiry.getDate() + Number(days));
        break;

      case "lifetime":
        return null;
    }

    return expiry.toISOString();
  }

  async function reviewRequest(
    request: AccessRequest,
    decision: "approved" | "rejected"
  ) {
    setProcessing(request.id);
    setError("");
    setMessage("");

    const { data: authData } = await supabase.auth.getUser();

    if (!authData.user) {
      router.replace("/login");
      setProcessing("");
      return;
    }

    if (decision === "approved") {
      const duration = durationsSelected[request.id] || "3_months";
      const days = customDays[request.id] || "";

      if (
        duration === "custom" &&
        (!Number.isInteger(Number(days)) ||
          Number(days) < 1 ||
          Number(days) > 3650)
      ) {
        setError("Enter a custom duration between 1 and 3650 days.");
        setProcessing("");
        return;
      }

      const { data: existing, error: existingError } = await supabase
        .from("course_subscriptions")
        .select("id")
        .eq("user_id", request.user_id)
        .eq("course_id", request.course_id)
        .eq("status", "active")
        .maybeSingle();

      if (existingError) {
        setError(existingError.message);
        setProcessing("");
        return;
      }

      if (!existing) {
        const start = new Date();
        const expiry = calculateExpiry(start, duration, days);

        const selectedLabel =
          duration === "custom"
            ? `${days} Days`
            : durations.find((item) => item.value === duration)?.label ||
              "3 Months";

        const { error: insertError } = await supabase
          .from("course_subscriptions")
          .insert({
            user_id: request.user_id,
            course_id: request.course_id,
            status: "active",
            currency: "INR",
            starts_at: start.toISOString(),
            ends_at: expiry,
            duration_label: selectedLabel,
          });

        if (insertError) {
          setError(insertError.message);
          setProcessing("");
          return;
        }
      }
    }

    const { error: updateError } = await supabase
      .from("course_access_requests")
      .update({
        status: decision,
        reviewed_at: new Date().toISOString(),
        reviewed_by: authData.user.id,
      })
      .eq("id", request.id);

    if (updateError) {
      setError(updateError.message);
      setProcessing("");
      return;
    }

    setMessage(
      decision === "approved"
        ? "Student approved and subscription activated."
        : "Student request rejected."
    );

    await fetchData();
    setProcessing("");
  }

  // Open subscription editor
  function editSubscription(item: Subscription) {
    setError("");
    setMessage("");

    setEditingSubscriptionId(item.id);
    setEditStartsAt(toDateInput(item.starts_at));
    setEditEndsAt(
      item.duration_label === "Lifetime" ? "" : toDateInput(item.ends_at)
    );

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Cancel editing
  function cancelEditing() {
    setEditingSubscriptionId(null);
    setEditStartsAt("");
    setEditEndsAt("");
  }

  // Save subscription changes
  async function saveSubscriptionChanges() {
    if (!editingSubscriptionId) return;

    setError("");
    setMessage("");

    if (!editStartsAt) {
      setError("Please select a subscription start date.");
      return;
    }

    if (editEndsAt && editEndsAt < editStartsAt) {
      setError("Expiry date cannot be earlier than the start date.");
      return;
    }

    setEditSaving(true);
    setProcessing(editingSubscriptionId);

    try {
      const updatedDuration = editEndsAt
        ? `Custom (${calculateDurationDays(editStartsAt, editEndsAt)} Days)`
        : "Lifetime";

      const { error: updateError } = await supabase
        .from("course_subscriptions")
        .update({
          starts_at: startOfDate(editStartsAt),
          ends_at: editEndsAt ? endOfDate(editEndsAt) : null,
          duration_label: updatedDuration,
        })
        .eq("id", editingSubscriptionId);

      if (updateError) throw updateError;

      setMessage("Subscription dates and duration updated successfully.");

      cancelEditing();
      await fetchData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update subscription."
      );
    } finally {
      setEditSaving(false);
      setProcessing("");
    }
  }

  async function cancelSubscription(item: Subscription) {
    const confirmed = window.confirm(
      `Are you sure you want to cancel ${item.studentName}'s subscription for ${item.courseName}?`
    );

    if (!confirmed) return;

    setProcessing(item.id);
    setError("");
    setMessage("");

    const { error: updateError } = await supabase
      .from("course_subscriptions")
      .update({ status: "cancelled" })
      .eq("id", item.id)
      .eq("status", "active");

    if (updateError) {
      setError(updateError.message);
    } else {
      setMessage("Subscription cancelled successfully.");
      await fetchData();
    }

    setProcessing("");
  }

  const activeCount = subscriptions.filter(
    (item) => item.status === "active"
  ).length;

  const pendingCount = requests.filter(
    (item) => item.status === "pending"
  ).length;

  const expiredCount = subscriptions.filter(
    (item) => item.status === "expired"
  ).length;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading subscriptions...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F8FC] p-6 md:p-10">
      <div className="max-w-7xl mx-auto">
        <Link
          href="/admin"
          className="text-[#173B70] font-semibold hover:underline"
        >
          ← Back to Admin Dashboard
        </Link>

        <div className="mt-6 mb-8">
          <h1 className="text-3xl font-bold text-[#172033]">
            Subscription Management
          </h1>

          <p className="mt-2 text-gray-600">
            Review student course requests and manage subscriptions.
          </p>
        </div>

        {message && (
          <p className="mb-6 rounded-lg bg-green-50 p-4 text-green-700">
            {message}
          </p>
        )}

        {error && (
          <p className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">
            {error}
          </p>
        )}

        {/* Subscription Editor */}
        {editingSubscriptionId && (
          <section className="mb-8 rounded-xl border border-blue-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-[#173B70]">
                Edit Subscription
              </h2>

              <button
                type="button"
                onClick={cancelEditing}
                className="rounded-lg border px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Cancel Editing
              </button>
            </div>

            <p className="mb-5 text-sm text-gray-600">
              Change the dates below to reduce or extend the student&apos;s course
access. The selected expiry date includes the entire day.
            </p>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block font-medium text-gray-700">
                  Subscription Start Date
                </label>

                <input
                  type="date"
                  value={editStartsAt}
                  onChange={(e) => setEditStartsAt(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 p-3"
                />
              </div>

              <div>
                <label className="mb-2 block font-medium text-gray-700">
                  Expiry Date
                </label>

                <input
                  type="date"
                  min={editStartsAt || undefined}
                  value={editEndsAt}
                  onChange={(e) => setEditEndsAt(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 p-3"
                />

                <p className="mt-2 text-xs text-gray-500">
                  Leave blank to provide Lifetime access.
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-lg bg-[#F5F8FC] p-4">
              <p className="text-sm font-medium text-gray-600">
                Updated duration
              </p>

              <p className="mt-1 font-bold text-[#173B70]">
                {!editEndsAt
                  ? "Lifetime"
                  : editStartsAt
                    ? `${calculateDurationDays(editStartsAt, editEndsAt)} Days`
                    : "Select a start date"}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={saveSubscriptionChanges}
                disabled={editSaving || processing !== ""}
                className="rounded-lg bg-[#173B70] px-6 py-3 font-semibold text-white hover:bg-[#102B54] disabled:opacity-50"
              >
                {editSaving ? "Saving Changes..." : "Save Changes"}
              </button>

              <button
                type="button"
                onClick={cancelEditing}
                disabled={editSaving}
                className="rounded-lg border border-gray-300 px-6 py-3 font-semibold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </section>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <p className="text-gray-500">Active Subscriptions</p>
            <h2 className="text-3xl font-bold text-green-600 mt-2">
              {activeCount}
            </h2>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <p className="text-gray-500">Pending Requests</p>
            <h2 className="text-3xl font-bold text-yellow-600 mt-2">
              {pendingCount}
            </h2>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <p className="text-gray-500">Expired Subscriptions</p>
            <h2 className="text-3xl font-bold text-red-600 mt-2">
              {expiredCount}
            </h2>
          </div>
        </div>

        {/* Student Access Requests */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <h2 className="text-xl font-bold text-[#172033]">
              Student Access Requests
            </h2>

            <button
              onClick={fetchData}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-[#173B70]"
            >
              Refresh
            </button>
          </div>

          {requests.length === 0 ? (
            <p className="text-gray-500">No student requests found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F5F8FC] text-[#173B70]">
                  <tr>
                    <th className="p-3">Student</th>
                    <th className="p-3">Course</th>
                    <th className="p-3">Requested</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Duration</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {requests.map((request) => (
                    <tr key={request.id} className="border-b">
                      <td className="p-3">{request.studentName}</td>
                      <td className="p-3">{request.courseName}</td>

                      <td className="p-3">
                        {new Date(request.requested_at).toLocaleDateString()}
                      </td>

                      <td className="p-3 capitalize">{request.status}</td>

                      <td className="p-3 min-w-48">
                        {request.status === "pending" ? (
                          <div className="space-y-2">
                            <select
                              value={durationsSelected[request.id] || "3_months"}
                              onChange={(e) =>
                                setDurationsSelected((prev) => ({
                                  ...prev,
                                  [request.id]: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-gray-300 p-2"
                            >
                              {durations.map((duration) => (
                                <option
                                  key={duration.value}
                                  value={duration.value}
                                >
                                  {duration.label}
                                </option>
                              ))}
                            </select>

                            {durationsSelected[request.id] === "custom" && (
                              <input
                                type="number"
                                min="1"
                                max="3650"
                                placeholder="Enter days"
                                value={customDays[request.id] || ""}
                                onChange={(e) =>
                                  setCustomDays((prev) => ({
                                    ...prev,
                                    [request.id]: e.target.value,
                                  }))
                                }
                                className="w-full rounded-lg border border-gray-300 p-2"
                              />
                            )}
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>

                      <td className="p-3">
                        {request.status === "pending" ? (
                          <div className="flex gap-2">
                            <button
                              onClick={() => reviewRequest(request, "approved")}
                              disabled={processing === request.id}
                              className="rounded-lg bg-green-600 px-3 py-2 text-white disabled:opacity-50"
                            >
                              Approve
                            </button>

                            <button
                              onClick={() => reviewRequest(request, "rejected")}
                              disabled={processing === request.id}
                              className="rounded-lg bg-red-600 px-3 py-2 text-white disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-gray-400">Reviewed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* All Subscriptions */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-xl font-bold text-[#172033] mb-5">
            All Subscriptions
          </h2>

          {subscriptions.length === 0 ? (
            <p className="text-gray-500">No subscriptions found yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F5F8FC] text-[#173B70]">
                  <tr>
                    <th className="p-3">Student Name</th>
<th className="p-3">Email ID</th>
<th className="p-3">Phone Number</th>
<th className="p-3">Course Name</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Duration</th>
                    <th className="p-3">Start Date</th>
                    <th className="p-3">Expiry Date</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {subscriptions.map((item) => (
                    <tr key={item.id} className="border-b">
                      <td className="p-3 font-medium">{item.studentName}</td>
<td className="p-3">{item.studentEmail}</td>
<td className="p-3">{item.studentPhone}</td>
<td className="p-3">{item.courseName}</td>

                      <td className="p-3">
                        {item.amount_paid !== null
                          ? `${item.currency} ${item.amount_paid}`
                          : "Not paid"}
                      </td>

                      <td className="p-3 capitalize">{item.status}</td>

                      <td className="p-3">
                        {item.duration_label || "Not set"}
                      </td>

                      <td className="p-3">
                        {item.starts_at
                          ? new Date(item.starts_at).toLocaleDateString()
                          : "—"}
                      </td>

                      <td className="p-3">
                        {item.duration_label === "Lifetime"
                          ? "Lifetime"
                          : item.ends_at
                            ? new Date(item.ends_at).toLocaleDateString()
                            : "—"}
                      </td>

                      <td className="p-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => editSubscription(item)}
                            disabled={processing !== ""}
                            className="rounded-lg border border-blue-700 px-3 py-2 font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                          >
                            Edit
                          </button>

                          {item.status === "active" && (
                            <button
                              type="button"
                              onClick={() => cancelSubscription(item)}
                              disabled={processing === item.id}
                              className="rounded-lg bg-red-600 px-3 py-2 text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              {processing === item.id ? "Cancelling..." : "Cancel"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
