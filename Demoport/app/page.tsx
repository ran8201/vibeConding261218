import type { ReactNode } from "react";
import { CopyEmailButton } from "@/components/copy-email-button";
import { WeldSection } from "@/components/weld-section";
import { profile } from "@/lib/profile";
import { getSections } from "@/lib/sections";

const container = "mx-auto w-full max-w-6xl px-5 sm:px-8";

function CareerContent() {
  return (
    <div className="space-y-10">
      {profile.careers.length > 0 && (
        <ol className="space-y-6">
          {profile.careers.map((career) => (
            <li key={`${career.period}-${career.organization}`}>
              <p>{career.period}</p>
              <h3 className="text-xl font-bold">{career.organization}</h3>
              <p>{career.role}</p>
            </li>
          ))}
        </ol>
      )}
      {profile.certificates.length > 0 && (
        <div>
          <h3 className="text-xl font-bold">보유 자격</h3>
          <ul className="mt-3 space-y-2">
            {profile.certificates.map((certificate) => (
              <li key={certificate.name}>
                {certificate.name}
                {certificate.year && ` (${certificate.year})`}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

const contents: Record<string, ReactNode> = {
  about: (
    <div className="text-xl leading-relaxed sm:text-2xl sm:leading-relaxed">
      {profile.introduction.map((sentence) => (
        <p key={sentence}>{sentence}</p>
      ))}
    </div>
  ),
  fields: (
    <dl className="grid gap-10 sm:grid-cols-2">
      {profile.fields.map((field) => (
        <div key={field.name}>
          <dt className="text-2xl font-bold">{field.name}</dt>
          <dd className="mt-3 leading-loose">{field.description}</dd>
        </div>
      ))}
    </dl>
  ),
  career: <CareerContent />,
  contact: (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
      <a
        href={`mailto:${profile.email}`}
        className="inline-flex min-h-11 items-center text-xl font-bold text-blue underline decoration-2 underline-offset-8 sm:text-3xl"
      >
        {profile.email}
      </a>
      <CopyEmailButton email={profile.email} />
    </div>
  ),
};

export default function Home() {
  const sections = getSections(profile);

  return (
    <>
      <header className={`${container} flex flex-wrap items-center justify-between gap-x-6 py-3`}>
        <a href="#top" className="inline-flex min-h-11 items-center font-bold">
          {profile.name}
        </a>
        <nav aria-label="주요 메뉴">
          <ul className="flex flex-wrap gap-x-5 sm:gap-x-8">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="inline-flex min-h-11 items-center underline-offset-8 hover:underline"
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main id="top">
        <div className={`${container} pt-10 sm:pt-16`}>
          <h1 className="text-7xl leading-none font-black tracking-tight sm:text-9xl">
            {profile.name}
          </h1>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
            <p className="text-xl leading-relaxed sm:text-2xl">
              <span className="block font-bold">{profile.title}</span>
              <span className="block">{profile.organization} 근무</span>
            </p>
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex min-h-12 items-center rounded-sm bg-blue px-6 font-bold text-white hover:bg-ink"
            >
              이메일 보내기
            </a>
          </div>
        </div>

        <WeldSection />

        <div className={`${container} space-y-20 py-16 sm:space-y-28 sm:py-24`}>
          {sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-title`}
              className="grid scroll-mt-10 gap-5 md:grid-cols-[14rem_1fr]"
            >
              <h2 id={`${section.id}-title`} className="text-2xl font-black">
                {section.label}
              </h2>
              {contents[section.id]}
            </section>
          ))}
        </div>
      </main>
    </>
  );
}
