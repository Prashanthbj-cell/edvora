
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

type RouteContext = {
  params: Promise<{ studentId: string }>;
};

async function verifyAdmin(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    throw new Error("Server environment variables are missing.");
  }

  const authorization = request.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";

  if (!token) {
    return { error: "Authentication required.", status: 401 as const };
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const {
    data: { user },
    error: authError,
  } = await authClient.auth.getUser(token);

  if (authError || !user) {
    return { error: "Invalid or expired session.", status: 401 as const };
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { data: profile, error: profileError } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profileError || profile?.role !== "admin") {
    return {
      error: "Administrator access required.",
      status: 403 as const,
    };
  }

  return { adminClient, user };
}

function validStudentId(studentId: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    studentId
  );
}

// GET: Retrieve student account status.
export async function GET(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const auth = await verifyAdmin(request);

    if ("error" in auth) {
      return NextResponse.json(
        { error: auth.error },
        { status: auth.status }
      );
    }

    const { studentId } = await params;

    if (!validStudentId(studentId)) {
      return NextResponse.json(
        { error: "Invalid student ID." },
        { status: 400 }
      );
    }

    const { data: profile, error: profileError } = await auth.adminClient
      .from("profiles")
      .select("role")
      .eq("id", studentId)
      .single();

    if (profileError || profile?.role !== "student") {
      return NextResponse.json(
        { error: "Student account not found." },
        { status: 404 }
      );
    }

    const { data, error } =
      await auth.adminClient.auth.admin.getUserById(studentId);

    if (error || !data.user) {
      return NextResponse.json(
        { error: error?.message || "Unable to retrieve student account." },
        { status: 400 }
      );
    }

    const bannedUntil = data.user.banned_until || null;
    const isBlocked =
      bannedUntil !== null &&
      new Date(bannedUntil).getTime() > Date.now();

    return NextResponse.json({
      success: true,
      blocked: isBlocked,
      bannedUntil,
    });
  } catch (error) {
    console.error("Student status error:", error);

    return NextResponse.json(
      { error: "Unable to retrieve student status." },
      { status: 500 }
    );
  }
}

// POST: Block or unblock student.
export async function POST(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const auth = await verifyAdmin(request);

    if ("error" in auth) {
      return NextResponse.json(
        { error: auth.error },
        { status: auth.status }
      );
    }

    const { studentId } = await params;

    if (!validStudentId(studentId)) {
      return NextResponse.json(
        { error: "Invalid student ID." },
        { status: 400 }
      );
    }

    if (studentId === auth.user.id) {
      return NextResponse.json(
        { error: "You cannot block your own admin account." },
        { status: 400 }
      );
    }

    const { data: profile, error: profileError } =
      await auth.adminClient
        .from("profiles")
        .select("role")
        .eq("id", studentId)
        .single();

    if (profileError || profile?.role !== "student") {
      return NextResponse.json(
        { error: "Student account not found." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const action = body.action;

    if (action !== "block" && action !== "unblock") {
      return NextResponse.json(
        { error: "Invalid action." },
        { status: 400 }
      );
    }

    const { error: updateError } =
      await auth.adminClient.auth.admin.updateUserById(studentId, {
        ban_duration: action === "block" ? "876000h" : "none",
      });

    if (updateError) {
      return NextResponse.json(
        { error: updateError.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      blocked: action === "block",
      message:
        action === "block"
          ? "Student account blocked successfully."
          : "Student account unblocked successfully.",
    });
  } catch (error) {
    console.error("Student account management error:", error);

    return NextResponse.json(
      { error: "Unable to update student account." },
      { status: 500 }
    );
  }
}
