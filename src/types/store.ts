export type UserRole = "CUSTOMER" | "ATTENDANT" | "PREPARER" | "DELIVERER" | "ADMIN";
export type IngredientCategory = "BASE" | "FRUIT" | "TOPPING" | "SAUCE";

export interface UserSessionDTO {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  staffProfile?: {
    position: string;
    permissions: Record<string, boolean>;
    active: boolean;
  } | null;
}

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
}

export interface ProductDTO {
  id: string;
  categoryId: string;
  categoryName?: string;
  categorySlug?: string;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  promoPriceCents: number | null;
  imageUrl: string;
  ingredientsSummary: string | null;
  availableSizes: string[];
  availableAddons: string[];
  isFeatured: boolean;
  isBestSeller: boolean;
  isCombo: boolean;
  isPromo: boolean;
  active: boolean;
}

export interface CupSizeDTO {
  id: string;
  name: string;
  volumeMl: number;
  priceCents: number;
  maxFruits: number;
  maxToppings: number;
  maxSauces: number;
  cupHeight: number;
  cupRadiusTop: number;
  cupRadiusBottom: number;
}

export interface IngredientDTO {
  id: string;
  name: string;
  slug: string;
  category: IngredientCategory;
  priceCents: number;
  imageUrl: string;
  modelType: string;
  modelUrl: string | null;
  colorHex: string;
  accentColorHex: string;
  textureType: string;
  maxQuantity: number;
  allowedCupSizes: number[];
  stockRequiredQty: number;
  available: boolean;
  active: boolean;
}

export interface CustomBuildItemEntry {
  ingredientId: string;
  name: string;
  category: IngredientCategory;
  quantity: number;
  unitPriceCents: number;
}

export interface CustomBuildConfig {
  cupSizeId: string;
  cupSizeName: string;
  volumeMl: number;
  cupPriceCents: number;
  baseIngredientId: string;
  baseIngredientName: string;
  basePriceCents: number;
  items: CustomBuildItemEntry[];
  drawingDataUrl: string | null;
  drawingSauceId: string | null;
  drawingSauceName: string | null;
  totalPriceCents: number;
}

export interface CartItem {
  id: string;
  type: "PRODUCT" | "CUSTOM_ACAI";
  productId?: string;
  name: string;
  subtitle?: string;
  imageUrl: string;
  quantity: number;
  unitPriceCents: number;
  notes?: string;
  selectedSize?: string;
  customBuild?: CustomBuildConfig;
}

export interface StoreSettingsDTO {
  storeName: string;
  logoUrl: string;
  phone: string;
  whatsapp: string;
  instagram: string;
  address: string;
  openingHours: string;
  storeStatus: "OPEN" | "CLOSED" | "PAUSED";
  defaultDeliveryFeeCents: number;
  minOrderCents: number;
  pixKey: string;
  pixKeyType: string;
  paymentMethodsEnabled: {
    PIX: boolean;
    CASH: boolean;
    CARD_ON_DELIVERY: boolean;
  };
}

export interface DeliveryZoneDTO {
  id: string;
  name: string;
  neighborhood: string;
  feeCents: number;
  estimatedMinutes: number;
  active: boolean;
}
