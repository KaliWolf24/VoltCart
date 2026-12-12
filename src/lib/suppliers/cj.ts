import type { ImportedProduct, SupplierAdapter } from "./types";

const BASE = "https://developers.cjdropshipping.com/api2.0/v1";

type CjEnvelope<T> = { code?: number; success?: boolean; message?: string; data?: T };

async function cj<T>(path: string, init: RequestInit = {}): Promise<T> {
  const key = process.env.CJ_API_KEY;
  if (!key) throw new Error("CJ_API_KEY is not set");
  const tokenRes = await fetch(`${BASE}/authentication/getAccessToken`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ apiKey: key }),
  });
  const tokenJson = (await tokenRes.json()) as CjEnvelope<{ accessToken: string }>;
  const token = tokenJson.data?.accessToken;
  if (!token) throw new Error(tokenJson.message || "CJ authentication failed");
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "CJ-Access-Token": token,
      ...(init.headers ?? {}),
    },
  });
  const json = (await res.json()) as CjEnvelope<T>;
  if (!res.ok || json.success === false || (json.code && json.code !== 200)) {
    throw new Error(json.message || `CJ request failed (${res.status})`);
  }
  return json.data as T;
}

function cents(value: string | number | undefined) {
  const first = String(value ?? "0").split("-")[0];
  return Math.round(Number(first) * 100);
}

export const cjSupplier: SupplierAdapter = {
  id: "cj",
  async importProducts(query) {
    const data = await cj<{ content?: { productList?: Record<string, unknown>[] }[] }>(
      `/product/listV2?page=1&size=20&keyWord=${encodeURIComponent(query)}`,
    );
    const rows = (data.content ?? []).flatMap((block) => block.productList ?? []);
    return rows.map((row) => {
      const id = String(row.id ?? row.pid ?? "");
      const sku = String(row.sku ?? id);
      const price = cents((row.sellPrice as string) ?? 0);
      return {
        supplierProductId: id,
        name: String(row.nameEn ?? row.productNameEn ?? sku),
        description: String(row.description ?? row.remark ?? ""),
        image: String(row.bigImage ?? ""),
        categoryName: String(row.threeCategoryName ?? row.oneCategoryName ?? "Imported"),
        variants: [
          {
            supplierVariantId: String(row.vid ?? id),
            sku,
            name: "Default",
            priceCents: price,
            inventory: Number(row.warehouseInventoryNum ?? row.totalVerifiedInventory ?? 0),
          },
        ],
      } satisfies ImportedProduct;
    });
  },
  async syncPriceStock(skus) {
    const updates = [];
    for (const sku of skus) {
      const data = await cj<{ content?: { productList?: Record<string, unknown>[] }[] }>(
        `/product/listV2?page=1&size=5&keyWord=${encodeURIComponent(sku)}`,
      );
      const row = (data.content ?? []).flatMap((block) => block.productList ?? []).find((item) => item.sku === sku);
      if (!row) continue;
      updates.push({
        sku,
        priceCents: cents(row.sellPrice as string),
        inventory: Number(row.warehouseInventoryNum ?? 0),
      });
    }
    return updates;
  },
  async placeOrder({ orderNumber, address, lines }) {
    const data = await cj<{ orderId?: string }>("/shopping/order/createOrderV2", {
      method: "POST",
      body: JSON.stringify({
        orderNumber,
        shippingZip: address.postal,
        shippingCountryCode: address.country,
        shippingCountry: address.country,
        shippingProvince: address.region,
        shippingCity: address.city,
        shippingAddress: address.line1,
        shippingCustomerName: address.name,
        shopLogisticsType: 2,
        payType: 3,
        products: lines.map((line) => ({
          vid: line.supplierVariantId || undefined,
          sku: line.sku,
          quantity: line.quantity,
        })),
      }),
    });
    if (!data?.orderId) throw new Error("CJ did not return an order id");
    return { externalId: data.orderId };
  },
  async syncTracking(externalIds) {
    const updates = [];
    for (const externalId of externalIds) {
      const data = await cj<{ trackNumber?: string; trackingUrl?: string; orderStatus?: string }>(
        `/shopping/order/getOrderDetail?orderId=${encodeURIComponent(externalId)}`,
      );
      updates.push({
        externalId,
        trackingNumber: data.trackNumber,
        trackingUrl: data.trackingUrl,
        status: data.orderStatus,
      });
    }
    return updates;
  },
};
