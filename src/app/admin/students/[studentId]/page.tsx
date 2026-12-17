
import { Suspense } from "react";
import StudentProfileClient from "./student-profile-client";

type PageProps = {
  params: Promise<{
    studentId: string;
  }>;
};

async function StudentProfileContent({ params }: PageProps) {
  const { studentId } = await params;

  return <StudentProfileClient studentId={studentId} />;
}

export default function StudentProfilePage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F5F8FC]">
          <p className="font-semibold text-[#173B70]">
            Loading student profile...
          </p>
        </div>
      }
    >
      <StudentProfileContent params={params} />
    </Suspense>
  );
}
