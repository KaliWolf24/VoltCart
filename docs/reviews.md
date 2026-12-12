# Adding a review

This file is for the store owner. It is not linked from the website.

`src/reviews.json` starts empty. Nothing is shown on a product until a review is in that file.

When a shopper sends a review, check the PayPal order before you publish it. Confirm the purchase, then add one object:

```json
{
  "product_id": "drift-beam",
  "name": "A. M.",
  "rating": 5,
  "text": "The picture was bright enough for a small room.",
  "date": "2026-12-20",
  "verified": true
}
```

- `product_id` must match an `id` in `src/products.json`.
- `name` is a first name or initials.
- `rating` is a whole number from 1 to 5.
- `date` is `YYYY-MM-DD`.
- Set `verified` to `true` only after the PayPal order checks out.

Keep the file a JSON array. Then run `node scripts/build-product-pages.mjs` and publish the site so the product pages and their structured data include the review.
