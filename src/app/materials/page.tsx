
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Material = {
  id: string;
  title: string;
  description: string | null;
  file_type: string;
  course_topics: {
    title: string;
    course_units: {
      title: string;
      courses: {
        title: string;
      };
    };
  };
};

export default function StudentMaterialsPage() {
  const router = useRouter();

  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [downloadingId, setDownloadingId] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadMaterials() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        const { data, error } = await supabase
          .from("course_materials")
          .select(`
            id,
            title,
            description,
            file_type,
            course_topics!inner (
              title,
              course_units!inner (
                title,
                courses!inner (
                  title
                )
              )
            )
          `)
          .eq("is_published", true)
          .order("created_at", { ascending: false });

        if (error) throw error;

        if (!cancelled) {
          setMaterials((data || []) as unknown as Material[]);
        }
      } catch (error) {
        if (!cancelled) {
          setMessage(
            error instanceof Error
              ? error.message
              : "Unable to load study materials."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadMaterials();

    return () => {
      cancelled = true;
    };
  }, [router]);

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
    ? `${result.error}: ${result.details} (Code: ${result.code || "N/A"})`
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

  if (loading) {
    return (
      <main className="min-h-screen bg-[#F5F8FC] p-10 text-center">
        Loading study materials...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F8FC] px-5 py-10">
      <div className="mx-auto max-w-5xl">

        <Link
          href="/dashboard"
          className="font-semibold text-[#173B70] hover:underline"
        >
          ← Back to Dashboard
        </Link>

        <h1 className="mt-6 text-3xl font-bold text-[#172033]">
          Study Materials
        </h1>

        <p className="mt-2 text-gray-600">
          Access PDF notes and learning resources for your subscribed courses.
        </p>

        {message && (
          <div className="mt-6 rounded-lg bg-red-50 p-4 text-red-700">
            {message}
          </div>
        )}

        {materials.length === 0 ? (
          <div className="mt-8 rounded-2xl bg-white p-8 text-center shadow-sm">
            <h2 className="text-xl font-semibold text-[#173B70]">
              No materials available yet
            </h2>

            <p className="mt-2 text-gray-600">
              Published materials from your subscribed courses will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-5">
            {materials.map((material) => (
              <div
                key={material.id}
                className="rounded-2xl bg-white p-6 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

                  <div>
                    <h2 className="text-lg font-bold text-[#173B70]">
                      {material.title}
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                      {material.course_topics.course_units.courses.title}
                    </p>

                    <p className="mt-1 text-sm text-gray-500">
                      {material.course_topics.course_units.title}
                      {" → "}
                      {material.course_topics.title}
                    </p>

                    {material.description && (
                      <p className="mt-3 text-gray-700">
                        {material.description}
                      </p>
                    )}

                    <span className="mt-3 inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#173B70]">
                      {material.file_type}
                    </span>
                  </div>

                  <button
                    onClick={() => downloadMaterial(material.id)}
                    disabled={downloadingId === material.id}
                    className="rounded-lg bg-[#173B70] px-5 py-3 font-semibold text-white hover:bg-[#102B52] disabled:opacity-50"
                  >
                    {downloadingId === material.id
                      ? "Preparing..."
                      : "Download PDF"}
                  </button>

                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </main>
  );
}
