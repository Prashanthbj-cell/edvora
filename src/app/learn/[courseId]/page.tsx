import { Suspense } from "react";
import CourseLearningClient from "./course-learning-client";

type PageProps = {
  params: Promise<{
    courseId: string;
  }>;
};

async function CourseLearningContent({ params }: PageProps) {
  const { courseId } = await params;
  return <CourseLearningClient courseId={courseId} />;
}

export default function CourseLearningPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#F5F8FC]">
          <p className="font-semibold text-[#173B70]">
            Loading your course...
          </p>
        </main>
      }
    >
      <CourseLearningContent params={params} />
    </Suspense>
  );
}