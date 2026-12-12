import Link from "next/link";
import { auth, signOut } from "@/lib/auth";

export async function Header() {
  const session = await auth();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-ink/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-4 pl-8">
        <Link href="/" className="font-display text-2xl tracking-tight">Voltcart</Link>
        <nav className="hidden gap-4 text-sm text-muted md:flex">
          <Link href="/products">Shop</Link>
          <Link href="/quiz">Finder</Link>
          <Link href="/margin">Margin</Link>
          <Link href="/tools">Tools</Link>
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm">
          <button id="theme-toggle" className="border border-line px-2 py-1 font-mono text-xs uppercase" type="button">Light</button>
          <Link href="/wishlist">Wish</Link>
          <Link href="/cart">Bag</Link>
          {session?.user ? (
            <>
              <Link href="/account">Account</Link>
              {session.user.role === "ADMIN" ? <Link href="/admin">Admin</Link> : null}
              <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}>
                <button className="font-mono text-xs uppercase" type="submit">Out</button>
              </form>
            </>
          ) : (
            <Link href="/login" className="bg-lime px-3 py-2 font-medium text-ink">Sign in</Link>
          )}
        </div>
      </div>
    </header>
  );
}
