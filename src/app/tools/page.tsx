import { ToolsBrowser } from "@/components/tools-browser";

export const metadata = { title: "Tools" };

export default function ToolsPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <p className="font-mono text-xs uppercase tracking-[0.16em] text-lime">Add-ons</p>
      <h1 className="font-display text-5xl">Tools</h1>
      <ToolsBrowser />
    </main>
  );
}
