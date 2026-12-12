import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-5 py-16">
      <h1 className="font-display text-5xl">That page is not on the floor.</h1>
      <Link href="/" className="mt-6 inline-block bg-lime px-4 py-3 text-ink">Back to Voltcart</Link>
    </main>
  );
}
