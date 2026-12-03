import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col justify-end gap-4 p-5 sm:p-10">
      <p className="mono">404 / Reel missing</p>
      <h1 className="display text-[5rem] text-paper sm:text-[9rem]">Lost in the projection booth.</h1>
      <p className="max-w-sm text-[15px] text-mist">This page didn&apos;t make the final cut.</p>
      <Link href="/" className="press display mt-4 inline-grid h-14 place-items-center self-start bg-cobalt px-6 text-[1.8rem] text-white hover:bg-cobalt-hover">
        Back to Meetboxd →
      </Link>
    </div>
  );
}
