
import Link from "next/link";
import Image from "next/image";

const categories = [
  {
    name: "CSIR-NET",
    description: "Life Sciences & other subjects",
    icon: "🧬",
    href: "/courses?category=CSIR-NET",
  },
  {
    name: "GATE",
    description: "Graduate Aptitude preparation",
    icon: "🎓",
    href: "/courses?category=GATE",
  },
  {
    name: "DBT-BET",
    description: "Biotechnology entrance preparation",
    icon: "🔬",
    href: "/courses?category=DBT-BET",
  },
  {
    name: "ICMR",
    description: "Biomedical research preparation",
    icon: "🧪",
    href: "/courses?category=ICMR",
  },
];

const features = [
  {
    number: "01",
    title: "Expert Educators",
    description: "Learn concepts from experienced educators and subject experts.",
  },
  {
    number: "02",
    title: "Quality Learning",
    description: "Access structured lessons and carefully designed study materials.",
  },
  {
    number: "03",
    title: "Learn Anywhere",
    description: "Continue your learning journey whenever and wherever you want.",
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-white text-[#172033]">
      {/* NAVIGATION */}
      <nav className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link href="/" className="flex items-center">
            <Image
              src="/edvora-logo.png"
              alt="EDVORA Logo"
              width={180}
              height={65}
              priority
              className="h-14 w-auto object-contain"
            />
          </Link>

          <div className="hidden items-center gap-8 font-medium text-gray-600 md:flex">
            <Link href="/" className="hover:text-[#173B70]">Home</Link>
            <a href="#courses" className="hover:text-[#173B70]">Courses</a>
            <a href="#about" className="hover:text-[#173B70]">About</a>
            <a href="#contact" className="hover:text-[#173B70]">Contact</a>
          </div>

          <Link
            href="/login"
            className="rounded-xl bg-[#173B70] px-6 py-3 font-semibold text-white transition hover:bg-[#102D57]"
          >
            Login / Register
          </Link>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-[#F5F8FC]">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-24 md:grid-cols-2 md:py-32">
          <div>
            <p className="mb-6 inline-block rounded-full bg-[#F4B942]/20 px-5 py-2 text-sm font-bold tracking-wider text-[#173B70]">
              LEARN · GROW · EXCEL
            </p>

            <h1 className="text-5xl font-extrabold leading-tight text-[#173B70] md:text-6xl">
              Your Knowledge.
              <br />
              Your Future.
              <br />
              <span className="text-[#D99B16]">Your Success.</span>
            </h1>

            <p className="mt-7 max-w-xl text-lg leading-8 text-gray-600">
              Discover a smarter way to learn. Build strong concepts,
              develop your skills and move closer to your academic goals
              with EDVORA.
            </p>

            <div className="mt-10 flex flex-wrap gap-4">
              <Link
                href="/login"
                className="rounded-xl bg-[#173B70] px-8 py-4 font-bold text-white shadow-lg transition hover:-translate-y-1 hover:bg-[#102D57]"
              >
                Start Learning →
              </Link>

              <a
                href="#courses"
                className="rounded-xl border-2 border-[#173B70] px-8 py-4 font-bold text-[#173B70] transition hover:bg-[#173B70] hover:text-white"
              >
                Explore Courses
              </a>
            </div>
          </div>

          {/* HERO VISUAL */}
          <div className="relative flex min-h-[350px] items-center justify-center">
            <div className="absolute h-72 w-72 rounded-full bg-[#F4B942]/30 blur-3xl" />

            <div className="relative w-full max-w-md rounded-3xl bg-[#173B70] p-10 text-white shadow-2xl">
              <div className="text-6xl">🎓</div>

              <h2 className="mt-8 text-3xl font-bold">
                Learn Without Limits
              </h2>

              <p className="mt-4 leading-7 text-blue-100">
                Knowledge opens doors. EDVORA helps you take the next step.
              </p>

              <div className="mt-10 rounded-2xl bg-white/10 p-5">
                <p className="text-sm font-semibold tracking-widest text-[#F4B942]">
                  YOUR LEARNING JOURNEY
                </p>
                <p className="mt-2 text-xl font-bold">
                  Learn. Practice. Achieve.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* COURSE CATEGORIES */}
      <section id="courses" className="mx-auto max-w-7xl px-6 py-24">
        <div className="text-center">
          <p className="font-bold tracking-widest text-[#D99B16]">
            EXPLORE YOUR POTENTIAL
          </p>

          <h2 className="mt-4 text-4xl font-extrabold text-[#173B70]">
            Explore Learning Categories
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-gray-500">
            Discover learning opportunities designed to help you prepare
            for competitive examinations and academic success.
          </p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <div
              key={category.name}
              className="rounded-2xl border border-gray-100 bg-white p-7 shadow-sm transition hover:-translate-y-2 hover:shadow-xl"
            >
              <div className="text-4xl">{category.icon}</div>

              <h3 className="mt-6 text-xl font-bold text-[#173B70]">
                {category.name}
              </h3>

              <p className="mt-3 text-sm leading-6 text-gray-500">
                {category.description}
              </p>

              <Link
                href={category.href}
                className="mt-6 inline-block font-bold text-[#173B70] hover:text-[#D99B16]"
              >
                Explore →
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* ABOUT SECTION */}
      <section id="about" className="bg-[#F5F8FC] py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-6 md:grid-cols-2">
          <div>
            <p className="font-bold tracking-widest text-[#D99B16]">
              ABOUT EDVORA
            </p>

            <h2 className="mt-4 text-4xl font-extrabold leading-tight text-[#173B70]">
              Education that empowers your ambition.
            </h2>

            <p className="mt-6 leading-8 text-gray-600">
              EDVORA is a learning platform built to make quality education
              more accessible. Our goal is to help learners strengthen
              their knowledge, improve their skills and achieve their goals.
            </p>

            <Link
              href="/login"
              className="mt-8 inline-block rounded-xl bg-[#173B70] px-8 py-4 font-bold text-white hover:bg-[#102D57]"
            >
              Join EDVORA
            </Link>
          </div>

          <div className="grid gap-5">
            {features.map((feature) => (
              <div
                key={feature.number}
                className="flex gap-5 rounded-2xl bg-white p-6 shadow-sm"
              >
                <div className="text-2xl font-extrabold text-[#D99B16]">
                  {feature.number}
                </div>

                <div>
                  <h3 className="text-xl font-bold text-[#173B70]">
                    {feature.title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="bg-[#173B70] px-6 py-20 text-center text-white">
        <h2 className="text-4xl font-extrabold">
          Ready to begin your journey?
        </h2>

        <p className="mx-auto mt-5 max-w-xl leading-7 text-blue-100">
          Take the first step towards your goals. Become part of the EDVORA
          learning community.
        </p>

        <Link
          href="/login"
          className="mt-9 inline-block rounded-xl bg-[#F4B942] px-9 py-4 font-bold text-[#172033] transition hover:bg-yellow-300"
        >
          Get Started Today →
        </Link>
      </section>

      {/* FOOTER */}
      <footer id="contact" className="bg-[#172033] px-6 py-12 text-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 md:flex-row">
          <div>
            <Image
              src="/edvora-logo.png"
              alt="EDVORA Logo"
              width={180}
              height={65}
              className="h-12 w-auto object-contain"
            />

            <p className="mt-3 text-sm tracking-widest text-[#F4B942]">
              LEARN · GROW · EXCEL
            </p>

            <p className="mt-4 text-sm text-gray-400">
              Empowering learners through education.
            </p>
          </div>

          <div>
            <h3 className="font-bold">Quick Links</h3>
            <div className="mt-4 flex flex-col gap-3 text-sm text-gray-400">
              <Link href="/" className="hover:text-white">Home</Link>
              <a href="#courses" className="hover:text-white">Courses</a>
              <a href="#about" className="hover:text-white">About</a>
              <a href="#contact" className="hover:text-white">Contact</a>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-7xl border-t border-white/10 pt-6 text-center text-sm text-gray-500">
          © 2026 EDVORA. All rights reserved.
        </div>
      </footer>
    </main>
  );
}
