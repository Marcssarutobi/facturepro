// Types partagés du module Stock & Vente (plan Business)

export type LocationType = "boutique" | "magasin"

export type Location = {
  id: number
  organization_id: number
  name: string
  type: LocationType
  address: string | null
  is_default: boolean
  stocks_count?: number
}

export type ProductCategory = {
  id: number
  organization_id: number
  name: string
  products_count?: number
}

export type ProductStock = {
  id: number
  product_id: number
  location_id: number
  quantity: number
  sellable?: number
  location?: Location
}

export type Product = {
  id: number
  organization_id: number
  category_id: number | null
  name: string
  description: string | null
  barcode: string | null
  sku: string | null
  purchase_price: string | null
  unit_price: string
  vat_rate: string
  low_stock_threshold: number
  is_active: boolean
  tracks_expiry?: boolean
  requires_prescription?: boolean
  category?: ProductCategory | null
  stocks?: ProductStock[]
}

export type StockMovement = {
  id: number
  product_id: number
  type: "transfer" | "stock_in" | "stock_out" | "sale"
  from_location_id: number | null
  to_location_id: number | null
  quantity: number
  note: string | null
  created_at: string
  product?: Product
  from_location?: Location
  to_location?: Location
}

export const BUSINESS_ROLE_LABELS: Record<string, string> = {
  gerant: "Gérant",
  vendeur: "Vendeur",
  magasinier: "Magasinier",
}
