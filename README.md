# Voltcart

Static store for **Voltcart**. Vite builds the site into `dist/`. GitHub Pages publishes the `main` branch at [https://kaliwolf24.github.io/VoltCart/](https://kaliwolf24.github.io/VoltCart/).

This branch (`paypal-pages`) adds real checkout. It is not merged, so the live Pages site stays as it is until you merge it.

Customers pay with **PayPal, Venmo, or a debit/credit card** through the PayPal JavaScript SDK. The only account you need is a **PayPal Business** account. There is no server. Paid orders and shipping addresses show up in that PayPal account. You fulfill them by hand.

The PayPal client id is public. It is safe in the website. It cannot refund or spend money. Never put the PayPal secret in this repo.

## Check the amount before you ship

Checkout totals are calculated in the browser from `src/products.json`. Someone who edits the page in their own browser could change the amount sent to PayPal. **Before you ship, open the order in PayPal and confirm the amount matches the catalog.** Ship only what PayPal shows as paid.

## Edit the catalog

Open [`src/products.json`](src/products.json). Each product is one object:

| Field | What to put |
| --- | --- |
| `id` | Short unique slug, letters and hyphens. Used in the cart. |
| `name` | Name the customer sees. |
| `price` | Selling price in US dollars. Numbers only, such as `49` or `24.5`. |
| `cost` | Your landed cost. Used only by the margin calculator. Not charged. |
| `category` | One of `Light`, `Power`, `Carry`, `Desk`, `Train`, `Wear`, or a new label. |
| `trend` | A number for the trend sort. You choose it. |
| `description` | One or two sentences on the card. |
| `image` | Path under `public/`, such as `products/drift.svg`. |
| `art` | `ink` or `lime`. Picks the card background treatment. |
| `inStock` | `true` if you can sell it. `false` marks the whole product sold out. |
| `shipping` | Shipping fee in US dollars, charged **once per unit**. |
| `lead` | Handling window shown on the card, such as `8–14`. |
| `variants` | Options. Each has `id`, `name`, and `inStock`. |

Artwork files live in `public/products/`. Use your own SVG or PNG. Keep the path in `image`.

After you edit the file, commit and push to the branch GitHub Pages builds (`main`, once you choose to publish this checkout).

To set a public contact address, put it in [`src/config.js`](src/config.js) as `CONTACT_EMAIL`.

## Checkout

`PAYPAL_CLIENT_ID` in `src/config.js` is the live Client ID. Payments are real. The lime sandbox notice appears only when that value is `sb`.

To practice without charging anyone, temporarily set `PAYPAL_CLIENT_ID` back to `sb` and rebuild. In sandbox the page also tells PayPal the buyer is in the US, so the Venmo button can show on a test machine. With the live id, that hint is removed. Venmo then shows for US buyers on a phone, or on a desktop browser PayPal treats as eligible.

```bash
npm install
npm run dev
```

Local pages are under `http://127.0.0.1:5173/VoltCart/`. Add a product to the bag. The PayPal, Venmo, and card buttons load in the bag.

## Go live with your PayPal Client ID

The live Client ID is already in `src/config.js`. You need a PayPal Business account. Personal accounts do not create a live client id for this checkout. Use the steps below if you ever replace that id.

1. Open [https://www.paypal.com/business](https://www.paypal.com/business) and sign up or sign in. Choose a **Business** account if PayPal asks.
2. Open [https://developer.paypal.com/dashboard/applications/live](https://developer.paypal.com/dashboard/applications/live).
3. Sign in with that same PayPal Business login if it asks.
4. Open **Apps & Credentials**.
5. Switch the toggle at the top from **Sandbox** to **Live**.
6. Click **Create App**. Name it `Voltcart`. Choose the merchant account if PayPal asks.
7. Open the app. Under **Live**, copy the **Client ID**. Leave the Secret where it is. Do not paste the Secret into this site.
8. Open `src/config.js`. Replace `sb` with that Client ID:

```js
export const PAYPAL_CLIENT_ID = "YOUR_LIVE_CLIENT_ID";
```

9. Save, commit, and publish the site. The sandbox notice disappears when the id is no longer `sb`.

### Turn on Venmo

1. In the PayPal Business account, open **Account Settings** (the gear).
2. Open **Payment solutions** or **Products & Services**, then look for **Venmo** or **PayPal Checkout**.
3. Confirm Venmo is enabled for your account. PayPal includes it for US business accounts that use Checkout. If you do not see a switch, open the live app on developer.paypal.com and check that Venmo is not listed under disabled funding sources.
4. Venmo’s button shows itself to buyers in the United States, usually on a phone. A desktop buyer sees it when PayPal says that browser is eligible. You do not add a separate Venmo client id.

Card payments use the same buttons. PayPal shows **Debit or Credit Card** when the buyer’s browser is allowed to pay by card.

## Scripts

```bash
npm install
npm run dev
npm run build
npm run preview
```

`npm run build` writes `dist/`. Asset paths use the `/VoltCart/` base so GitHub project pages can load them.

[`.github/workflows/pages.yml`](.github/workflows/pages.yml) builds on every push to `main` only. In the GitHub repo, **Settings → Pages → Build and deployment → Source** should be **GitHub Actions**.

Google does not read `robots.txt` from a project site path. Submit `https://kaliwolf24.github.io/VoltCart/sitemap.xml` in Search Console. The homepage includes the Search Console verification tag.

## What stays in the browser

Theme, product finder, margin calculator, cart, and wishlist stay on the device. The Tools page is a set of operator calculators and does not take payment. Legal pages: privacy, terms, shipping and returns, and contact.
