import Link from "next/link";

export default function NotFound() {
  return (
    <div className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <p className="text-[13px] text-mist">404 · Reel missing</p>
      <h1 className="mt-4 pb-1 font-serif text-[3.4rem] leading-[1.05] italic sm:text-6xl">Lost in the projection booth.</h1>
      <p className="mt-4 max-w-sm text-[15px] text-mist">This page didn&apos;t make the final cut.</p>
      <Link href="/" className="press mt-8 inline-flex h-11 items-center rounded-full bg-paper px-6 text-[14px] font-medium text-ink hover:bg-white">
        Back to Meetboxd
      </Link>
    </div>
  );
}
