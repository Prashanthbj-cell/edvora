
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: NextRequest) {
  try {
    const authorization = request.headers.get("authorization");
    const accessToken = authorization?.replace(/^Bearer\s+/i, "");

    if (!accessToken) {
      return NextResponse.json(
        { error: "Please log in first." },
        { status: 401 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!serviceKey) {
      throw new Error("Server storage configuration is missing.");
    }

    // Verify the student's login token.
    const authClient = createClient(supabaseUrl, anonKey);

    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser(accessToken);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Your session is invalid. Please log in again." },
        { status: 401 }
      );
    }

    // Server-only client for protected database and storage operations.
    const adminClient = createClient(supabaseUrl, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const body = await request.json();
    const materialId = body.materialId;

    if (typeof materialId !== "string" || !materialId) {
      return NextResponse.json(
        { error: "Material ID is required." },
        { status: 400 }
      );
    }

    
// Find the material by its ID.
const { data: material, error: materialError } = await adminClient
  .from("course_materials")
  .select("id, topic_id, storage_path, is_published")
  .eq("id", materialId)
  .maybeSingle();

// Check database errors.
if (materialError) {
  return NextResponse.json(
    {
      error: "Database lookup failed.",
      details: materialError.message,
      code: materialError.code,
      hint: materialError.hint,
    },
    { status: 500 }
  );
}

// Check whether the material exists.
if (!material) {
  return NextResponse.json(
    {
      error: "Material ID was not found.",
      receivedId: materialId,
    },
    { status: 404 }
  );
}

// Check publication status.
if (!material.is_published) {
  return NextResponse.json(
    { error: "This material is not published." },
    { status: 403 }
  );
}

// Check storage path.
if (!material.storage_path) {
  return NextResponse.json(
    { error: "Storage path is missing." },
    { status: 404 }
  );
}


    // Find the course containing this topic.
    const { data: topic, error: topicError } = await adminClient
      .from("course_topics")
      .select("unit_id")
      .eq("id", material.topic_id)
      .single();

    if (topicError || !topic) {
      return NextResponse.json(
        { error: "Course topic not found." },
        { status: 404 }
      );
    }

    const { data: unit, error: unitError } = await adminClient
      .from("course_units")
      .select("course_id")
      .eq("id", topic.unit_id)
      .single();

    if (unitError || !unit) {
      return NextResponse.json(
        { error: "Course unit not found." },
        { status: 404 }
      );
    }

    // Check for an active subscription belonging to this student.
    const now = new Date().toISOString();

    const { data: subscriptions, error: subscriptionError } =
      await adminClient
        .from("course_subscriptions")
        .select("id")
        .eq("user_id", user.id)
        .eq("course_id", unit.course_id)
        .eq("status", "active")
        .or(`starts_at.is.null,starts_at.lte.${now}`)
        .or(`ends_at.is.null,ends_at.gt.${now}`)
        .limit(1);

    if (subscriptionError) {
      throw subscriptionError;
    }

    if (!subscriptions || subscriptions.length === 0) {
      return NextResponse.json(
        { error: "An active subscription is required to download this material." },
        { status: 403 }
      );
    }

    // Generate a short-lived download URL (60 seconds).
    const { data: signedFile, error: signedError } =
      await adminClient.storage
        .from("edvora-materials")
        .createSignedUrl(material.storage_path, 60);

    if (signedError || !signedFile) {
      throw signedError || new Error("Could not create download link.");
    }

    return NextResponse.json({
      downloadUrl: signedFile.signedUrl,
    });
  } catch (error) {
    console.error("Material download error:", error);

    return NextResponse.json(
      { error: "Unable to generate the download link." },
      { status: 500 }
    );
  }
}
