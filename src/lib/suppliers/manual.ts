import type { SupplierAdapter } from "./types";

export const manualSupplier: SupplierAdapter = {
  id: "manual",
  async importProducts() {
    return [];
  },
  async syncPriceStock() {
    return [];
  },
  async placeOrder({ orderNumber }) {
    return { externalId: `manual-${orderNumber}` };
  },
  async syncTracking(externalIds) {
    return externalIds.map((externalId) => ({ externalId }));
  },
};
