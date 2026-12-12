export function ProductArt({ art }: { art: string }) {
  const remote = art.startsWith("http");
  return (
    <div className="relative aspect-square overflow-hidden bg-[#10140e]">
      {remote ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={art} alt="" className="h-full w-full object-cover" />
      ) : (
        <svg viewBox="0 0 400 400" className="h-full w-full" aria-hidden>
          <rect width="400" height="400" fill={art === "puck" || art === "keys" || art === "sock" ? "#d6ff3f" : "#10140e"} />
          {art === "puck" ? <circle cx="200" cy="200" r="70" fill="#07080c" /> : null}
          {art === "bottle" ? <rect x="150" y="70" width="100" height="250" rx="40" fill="#f4f5ef" /> : null}
          {art === "beam" ? <path d="M80 320 200 80l120 240Z" fill="#d6ff3f" opacity="0.7" /> : null}
          {art !== "puck" && art !== "bottle" && art !== "beam" ? <rect x="120" y="120" width="160" height="160" fill="#d6ff3f" /> : null}
        </svg>
      )}
    </div>
  );
}
