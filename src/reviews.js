import reviews from "./reviews.json";

export function reviewsFor(productId) {
  if (!Array.isArray(reviews)) return [];
  return reviews.filter(
    (review) =>
      review &&
      review.product_id === productId &&
      review.verified === true &&
      Number(review.rating) >= 1 &&
      Number(review.rating) <= 5 &&
      typeof review.text === "string" &&
      review.text.trim() &&
      typeof review.name === "string" &&
      review.name.trim() &&
      typeof review.date === "string",
  );
}

export function reviewSummary(list) {
  if (!list.length) return null;
  const total = list.reduce((sum, review) => sum + Number(review.rating), 0);
  return { count: list.length, average: total / list.length };
}

export function starText(rating) {
  const filled = Math.max(0, Math.min(5, Math.round(Number(rating))));
  return `${"★".repeat(filled)}${"☆".repeat(5 - filled)}`;
}

/** Returns null when this product has no verified reviews, so the page stays quiet. */
export function reviewBlock(productId) {
  const list = reviewsFor(productId);
  const summary = reviewSummary(list);
  if (!summary) return null;
  const wrap = document.createElement("section");
  wrap.className = "reviews";
  const heading = document.createElement("h3");
  const countLabel = summary.count === 1 ? "review" : "reviews";
  heading.textContent = `${summary.average.toFixed(1)} out of 5 · ${summary.count} ${countLabel}`;
  wrap.append(heading);
  list.forEach((review) => {
    const article = document.createElement("article");
    const meta = document.createElement("p");
    const stars = document.createElement("span");
    stars.setAttribute("aria-label", `${review.rating} out of 5`);
    stars.textContent = starText(review.rating);
    meta.append(stars, document.createTextNode(` ${review.name.trim()} · ${review.date}`));
    if (review.verified === true) {
      const badge = document.createElement("span");
      badge.className = "verified";
      badge.textContent = "Verified buyer";
      meta.append(document.createTextNode(" · "), badge);
    }
    const text = document.createElement("p");
    text.textContent = review.text.trim();
    article.append(meta, text);
    wrap.append(article);
  });
  return wrap;
}

export function schemaRating(productId) {
  const summary = reviewSummary(reviewsFor(productId));
  if (!summary) return null;
  return {
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: summary.average.toFixed(1),
      reviewCount: String(summary.count),
      bestRating: "5",
      worstRating: "1",
    },
    review: reviewsFor(productId).map((review) => ({
      "@type": "Review",
      author: { "@type": "Person", name: review.name.trim() },
      datePublished: review.date,
      reviewBody: review.text.trim(),
      reviewRating: {
        "@type": "Rating",
        ratingValue: String(review.rating),
        bestRating: "5",
        worstRating: "1",
      },
    })),
  };
}
