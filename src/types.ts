export type LivestockCategory = 'cow' | 'bull' | 'calf' | 'heifer';

export type AnimalStatus = 'pasture' | 'fattening' | 'milking' | 'ready_for_meat';

export type MeatCategory = 'tender' | 'bone_in' | 'ground' | 'packages';

export type OrderStatus = 'new' | 'preparing' | 'delivering' | 'completed' | 'cancelled';

export type DeliveryMethod = 'delivery' | 'pickup';

export type PaymentMethod = 'kaspi' | 'cash';

export interface LivestockSummaryGroup {
  id: LivestockCategory;
  label: string;
  subtitle: string;
  count: number;
  avgWeightKg: number;
  breedNote: string;
}

export interface AnimalRecord {
  id: string;
  tagNumber: string;
  category: LivestockCategory;
  breed: string;
  ageMonths: number;
  weightKg: number;
  status: AnimalStatus;
  note: string;
  createdAt: string;
}

export interface LivestockLog {
  id: string;
  category: LivestockCategory;
  delta: number;
  reason: string;
  createdAt: string;
}

export interface MeatProduct {
  id: string;
  name: string;
  category: MeatCategory;
  categoryLabel: string;
  unitLabel: string;
  priceKzt: number;
  stockQty: number;
  imageUrl: string;
  description: string;
  available: boolean;
}

export interface OrderItem {
  productId: string;
  name: string;
  unitLabel: string;
  quantity: number;
  priceKzt: number;
  lineTotalKzt: number;
}

export interface CustomerOrder {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  deliveryMethod: DeliveryMethod;
  address: string;
  paymentMethod: PaymentMethod;
  note: string;
  items: OrderItem[];
  subtotalKzt: number;
  deliveryFeeKzt: number;
  totalKzt: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface FarmSettings {
  farmName: string;
  location: string;
  phone: string;
  freeDeliveryThresholdKzt: number;
  deliveryFeeKzt: number;
  ownerPin: string;
}

export interface FarmDatabase {
  settings: FarmSettings;
  groups: LivestockSummaryGroup[];
  animals: AnimalRecord[];
  logs: LivestockLog[];
  products: MeatProduct[];
  orders: CustomerOrder[];
}
