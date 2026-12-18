import Image from "next/image";
import Link from "next/link";
import detroitImg from "@/public/Detroit.jpg";
import FadeIn from "@/components/ui/FadeIn";

export default function DetroitHeroSection() {
  return (
    <section className="relative overflow-hidden px-8 md:px-16 lg:px-24 flex items-center justify-center" style={{ minHeight: '980px', background: 'var(--palette-neutral-900)' }}>
      {/* Static import gives a content-hashed URL, so browsers cache it long-term.
          Next serves a resized WebP for the visitor's screen and shows a blurred
          preview while it loads instead of a black box. */}
      <Image
        src={detroitImg}
        alt=""
        fill
        sizes="100vw"
        placeholder="blur"
        className="object-cover object-center"
      />
      {/* Lighter overlay — image stays visible */}
      <div className="absolute inset-0" style={{ background: 'rgb(var(--palette-black-rgb) / 0.58)' }} />

      {/* Centered content */}
      <FadeIn className="relative z-10 flex flex-col items-center text-center max-w-3xl mx-auto">

        <h2
          className="text-5xl md:text-6xl lg:text-[68px] font-extrabold text-white leading-[1.05] mb-5"
          style={{ letterSpacing: '-0.03em' }}
        >
          Find Jobs Before<br />Anyone Else
        </h2>

        <p className="text-[18px] text-white/80 leading-relaxed mb-10 max-w-lg">
          Greenify is built for Michigan job seekers. We follow local employers
          and match you to roles that fit, so you find the right job faster.
        </p>

        <Link
          href="/how-it-works"
          className="inline-flex items-center gap-2 px-4 py-2 text-[15px] font-bold rounded transition-all duration-200 active:scale-[0.97]"
          style={{ background: 'var(--palette-white)', color: 'var(--palette-neutral-800)' }}
        >
          How It Works
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7"/>
          </svg>
        </Link>

      </FadeIn>
    </section>
  );
}
