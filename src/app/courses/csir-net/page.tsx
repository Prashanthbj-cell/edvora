
import Link from "next/link";
import Image from "next/image";

const subjects = [
  {
    number: "01",
    name: "Molecules and Their Interaction",
    description: "Biomolecules, enzymes and metabolism",
  },
  {
    number: "02",
    name: "Cellular Organization",
    description: "Cell structure, organelles and membranes",
  },
  {
    number: "03",
    name: "Fundamental Processes",
    description: "DNA replication, transcription and translation",
  },
  {
    number: "04",
    name: "Cell Communication",
    description: "Signalling pathways and cell interactions",
  },
  {
    number: "05",
    name: "Developmental Biology",
    description: "Embryogenesis and developmental mechanisms",
  },
  {
    number: "06",
    name: "System Physiology",
    description: "Plant and animal physiology",
  },
  {
    number: "07",
    name: "Inheritance Biology",
    description: "Classical and molecular genetics",
  },
  {
    number: "08",
    name: "Diversity of Life Forms",
    description: "Classification and biodiversity",
  },
  {
    number: "09",
    name: "Ecological Principles",
    description: "Ecosystems, populations and environment",
  },
  {
    number: "10",
    name: "Evolution and Behaviour",
    description: "Evolutionary biology and animal behaviour",
  },
  {
    number: "11",
    name: "Applied Biology",
    description: "Biotechnology and applied sciences",
  },
  {
    number: "12",
    name: "Methods in Biology",
    description: "Laboratory techniques and instrumentation",
  },
];

export default function CSIRNETCourse() {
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
            href="/dashboard"
            className="rounded-lg bg-[#173B70] px-5 py-2 text-sm font-semibold text-white"
          >
            Back to Dashboard
          </Link>
        </div>
      </header>

      <section className="bg-[#173B70] px-5 py-12 text-white">
        <div className="mx-auto max-w-7xl">
          <p className="mb-3 text-sm font-semibold tracking-widest text-[#F4B942]">
            EDVORA LEARNING PROGRAM
          </p>

          <h1 className="text-3xl font-bold md:text-4xl">
            CSIR-NET Life Sciences
          </h1>

          <p className="mt-4 max-w-2xl text-blue-100">
            Explore all 12 subject areas and organise your preparation
            with structured learning resources.
          </p>

          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            <span className="rounded-full bg-white/10 px-4 py-2">
              12 Units
            </span>
            <span className="rounded-full bg-white/10 px-4 py-2">
              Study Materials
            </span>
            <span className="rounded-full bg-white/10 px-4 py-2">
              Video Lectures
            </span>
            <span className="rounded-full bg-white/10 px-4 py-2">
              Practice Tests
            </span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-12">
        <h2 className="mb-2 text-2xl font-bold text-[#172033]">
          Course Subjects
        </h2>

        <p className="mb-8 text-gray-500">
          Select a unit to explore its learning resources.
        </p>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => (
            <div
              key={subject.number}
              className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-[#F4B942]/20 font-bold text-[#173B70]">
                {subject.number}
              </div>

              <h3 className="text-lg font-bold text-[#173B70]">
                {subject.name}
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                {subject.description}
              </p>

              <Link
  href="/courses/csir-net/unit-1"
  className="mt-6 block w-full rounded-lg border border-[#173B70] py-2 text-center font-semibold text-[#173B70] transition hover:bg-[#173B70] hover:text-white"
>
  Explore Unit
</Link>
            </div>
          ))}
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
