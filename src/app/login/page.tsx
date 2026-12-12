import { sendMagicLink, signInPassword } from "@/lib/actions";
import Link from "next/link";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="mx-auto grid max-w-4xl gap-8 px-5 py-10 md:grid-cols-2">
      <form action={signInPassword} className="grid gap-3 border border-line p-5">
        <h1 className="font-display text-4xl">Sign in</h1>
        <input name="email" type="email" required placeholder="Email" className="border border-line bg-transparent p-3" />
        <input name="password" type="password" required placeholder="Password" className="border border-line bg-transparent p-3" />
        <button className="bg-lime px-4 py-3 text-ink" type="submit">Continue</button>
      </form>
      <form action={sendMagicLink} className="grid gap-3 border border-line p-5">
        <h2 className="font-display text-3xl">Email a sign-in link</h2>
        <input name="email" type="email" required placeholder="Email" className="border border-line bg-transparent p-3" />
        <button className="border border-line px-4 py-3" type="submit">Send link</button>
        <Link href="/signup">Create an account</Link>
      </form>
    </main>
  );
}
