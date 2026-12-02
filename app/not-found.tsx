import Link from "next/link";

export default function NotFound() {
  return (
    <div className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <p className="eyebrow">404 · Reel missing</p>
      <h1 className="mt-4 font-serif text-6xl italic">Lost in the projection booth.</h1>
      <p className="mt-4 max-w-sm text-mist">This page didn&apos;t make the final cut.</p>
      <Link href="/" className="mt-8 rounded-full bg-paper px-6 py-3 text-sm font-semibold text-ink">
        Meetboxd
      </Link>
    </div>
  );
}
