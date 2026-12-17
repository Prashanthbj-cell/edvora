
import Link from "next/link";
import Image from "next/image";

const topics = [
  "Structure and function of carbohydrates",
  "Amino acids and protein structure",
  "Protein folding and stability",
  "Lipids and biological membranes",
  "Nucleic acids: DNA and RNA",
  "Enzymes and enzyme kinetics",
  "Bioenergetics and metabolism",
  "Vitamins and cofactors",
];

export default function UnitOnePage() {
  return (
    <main className="min-h-screen bg-[#F5F8FC]">

      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link href="/dashboard">
            <Image
              src="/edvora-logo.png"
              alt="EDVORA Logo"
              width={180}
              height={60}
              className="h-12 w-auto object-contain"
            />
          </Link>

          <Link
            href="/courses/csir-net"
            className="rounded-lg bg-[#173B70] px-5 py-2 text-sm font-semibold text-white"
          >
            Back to Units
          </Link>
        </div>
      </header>

      <section className="bg-[#173B70] px-5 py-12 text-white">
        <div className="mx-auto max-w-7xl">
          <p className="font-semibold tracking-widest text-[#F4B942]">
            CSIR-NET LIFE SCIENCES
          </p>

          <h1 className="mt-3 text-3xl font-bold md:text-4xl">
            Unit 1: Molecules and Their Interaction
          </h1>

          <p className="mt-4 max-w-2xl text-blue-100">
            Understand the fundamental biomolecules that form the
            foundation of biological systems.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-10">

        <div className="grid gap-5 md:grid-cols-3">
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Total Topics</p>
            <h2 className="mt-2 text-3xl font-bold text-[#173B70]">
              8
            </h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Video Lectures</p>
            <h2 className="mt-2 text-xl font-bold text-[#173B70]">
              Coming Soon
            </h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Practice Questions</p>
            <h2 className="mt-2 text-xl font-bold text-[#173B70]">
              Coming Soon
            </h2>
          </div>
        </div>

        <div className="mt-10">
          <h2 className="text-2xl font-bold text-[#172033]">
            Learning Topics
          </h2>

          <p className="mt-2 text-gray-500">
            Follow the topics in sequence to build your understanding.
          </p>

          <div className="mt-6 space-y-4">
            {topics.map((topic, index) => (
              <div
                key={topic}
                className="flex items-center justify-between gap-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F4B942]/20 font-bold text-[#173B70]">
                    {index + 1}
                  </div>

                  <div>
                    <h3 className="font-semibold text-[#173B70]">
                      {topic}
                    </h3>

                    <p className="mt-1 text-xs text-gray-500">
                      Learning material coming soon
                    </p>
                  </div>
                </div>

                <span className="shrink-0 rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-500">
                  Locked
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 rounded-xl border border-yellow-200 bg-yellow-50 p-6">
          <h3 className="font-bold text-[#173B70]">
            Your Learning Journey Starts Here!
          </h3>

          <p className="mt-2 text-sm text-gray-600">
            EDVORA will bring together video lessons, downloadable
            notes and practice questions in one place.
          </p>
        </div>

      </section>

      <footer className="bg-[#172033] px-5 py-7 text-center text-sm text-gray-300">
        <p className="font-semibold text-white">EDVORA</p>
        <p className="mt-2">LEARN · GROW · EXCEL</p>
        <p className="mt-3">© 2026 EDVORA. All rights reserved.</p>
      </footer>

    </main>
  );
}
