const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

function bind() {
  const nodes = [...document.querySelectorAll("[data-parallax]")];
  if (!nodes.length || reduced.matches) {
    nodes.forEach((node) => {
      node.style.transform = "none";
    });
    return;
  }
  let frame = 0;
  const paint = () => {
    frame = 0;
    const y = window.scrollY || 0;
    nodes.forEach((node) => {
      const speed = Number(node.dataset.parallax) || 0;
      const shift = Math.max(-80, Math.min(140, y * speed));
      node.style.transform = `translate3d(0, ${shift.toFixed(2)}px, 0)`;
    });
  };
  const request = () => {
    if (frame) return;
    frame = requestAnimationFrame(paint);
  };
  paint();
  window.addEventListener("scroll", request, { passive: true });
  reduced.addEventListener("change", () => {
    if (reduced.matches) {
      nodes.forEach((node) => {
        node.style.transform = "none";
      });
    } else paint();
  });
}

bind();
