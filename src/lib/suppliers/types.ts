export type ImportedProduct = {
  supplierProductId: string;
  name: string;
  description: string;
  image: string;
  categoryName: string;
  variants: { supplierVariantId: string; sku: string; name: string; priceCents: number; inventory: number }[];
};

export type SupplierOrderLine = { sku: string; supplierVariantId?: string | null; quantity: number };
export type SupplierAddress = {
  name: string;
  line1: string;
  city: string;
  region: string;
  postal: string;
  country: string;
};

export interface SupplierAdapter {
  id: "cj" | "manual";
  importProducts(query: string): Promise<ImportedProduct[]>;
  syncPriceStock(skus: string[]): Promise<{ sku: string; priceCents: number; inventory: number }[]>;
  placeOrder(input: { orderNumber: string; address: SupplierAddress; lines: SupplierOrderLine[] }): Promise<{ externalId: string }>;
  syncTracking(externalIds: string[]): Promise<{ externalId: string; trackingNumber?: string; trackingUrl?: string; status?: string }[]>;
}
