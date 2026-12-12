import { signUp } from "@/lib/actions";

export const metadata = { title: "Create account" };

export default function SignupPage() {
  return (
    <main className="mx-auto max-w-md px-5 py-10">
      <form action={signUp} className="grid gap-3">
        <h1 className="font-display text-5xl">Create account</h1>
        <input name="name" required placeholder="Name" className="border border-line bg-transparent p-3" />
        <input name="email" type="email" required placeholder="Email" className="border border-line bg-transparent p-3" />
        <input name="password" type="password" required minLength={8} placeholder="Password" className="border border-line bg-transparent p-3" />
        <button className="bg-lime px-4 py-3 text-ink" type="submit">Create account</button>
      </form>
    </main>
  );
}
