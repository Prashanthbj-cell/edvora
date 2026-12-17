
import { Suspense } from "react";
import LecturesClient from "./lectures-client";

type PageProps = {
  params: Promise<{
    courseId: string;
  }>;
};

async function LecturesContent({ params }: PageProps) {
  const { courseId } = await params;

  return <LecturesClient courseId={courseId} />;
}

export default function StudentLecturesPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#F5F8FC]">
          <p className="font-semibold text-[#173B70]">
            Loading lectures...
          </p>
        </main>
      }
    >
      <LecturesContent params={params} />
    </Suspense>
  );
}
