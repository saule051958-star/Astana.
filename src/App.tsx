import { useCallback, useEffect, useState } from 'react';
import { ClipboardList, Layers, ShoppingBag, SlidersHorizontal, Store } from 'lucide-react';
import { CartDrawer, type CartEntry } from './components/CartDrawer';
import { FarmAdminView } from './components/FarmAdminView';
import { LivestockView } from './components/LivestockView';
import { OrderTrackingView } from './components/OrderTrackingView';
import { StorefrontView } from './components/StorefrontView';
import type {
  AnimalStatus,
  CustomerOrder,
  DeliveryMethod,
  FarmDatabase,
  FarmSettings,
  LivestockCategory,
  MeatCategory,
  OrderStatus,
  PaymentMethod,
} from './types';

type ActiveTab = 'storefront' | 'tracking' | 'livestock' | 'admin';

const CART_STORAGE_KEY = 'aqdala_cart_v1';
const ORDERS_STORAGE_KEY = 'aqdala_recent_orders_v1';

async function apiRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Сұрауды орындау мүмкін болмады.');
  }
  return data;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('storefront');
  const [farm, setFarm] = useState<FarmDatabase | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [trackingQueryInit, setTrackingQueryInit] = useState('');

  const [cart, setCart] = useState<CartEntry[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartEntry[]) : [];
    } catch {
      return [];
    }
  });

  const [recentOrderCodes, setRecentOrderCodes] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(ORDERS_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(recentOrderCodes));
    } catch {
      // ignore storage errors
    }
  }, [recentOrderCodes]);

  const fetchFarm = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await apiRequest<FarmDatabase>('/api/farm');
      setFarm(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Деректерді жүктеу сәтсіз аяқталды.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFarm();
  }, [fetchFarm]);

  function handleAddToCart(productId: string, qty: number) {
    if (!farm) return;
    const product = farm.products.find((p) => p.id === productId);
    if (!product) return;

    setCart((prev) => {
      const existing = prev.find((c) => c.productId === productId);
      if (existing) {
        const nextQty = Math.min(product.stockQty, existing.quantity + qty);
        return prev.map((c) => (c.productId === productId ? { ...c, quantity: nextQty } : c));
      }
      return [...prev, { productId, quantity: Math.min(product.stockQty, qty) }];
    });
  }

  function handleUpdateCartQty(productId: string, delta: number) {
    if (!farm) return;
    const product = farm.products.find((p) => p.id === productId);
    const maxQty = product ? product.stockQty : 99;

    setCart((prev) =>
      prev
        .map((c) =>
          c.productId === productId
            ? { ...c, quantity: Math.min(maxQty, c.quantity + delta) }
            : c
        )
        .filter((c) => c.quantity > 0)
    );
  }

  function handleRemoveCartItem(productId: string) {
    setCart((prev) => prev.filter((c) => c.productId !== productId));
  }

  async function handleSubmitOrder(payload: {
    customerName: string;
    customerPhone: string;
    deliveryMethod: DeliveryMethod;
    address: string;
    paymentMethod: PaymentMethod;
    note: string;
  }): Promise<CustomerOrder> {
    const res = await apiRequest<{ order: CustomerOrder; farm: FarmDatabase }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        items: cart,
      }),
    });
    setFarm(res.farm);
    setCart([]);
    setRecentOrderCodes((prev) => [res.order.orderCode, ...prev].slice(0, 15));
    return res.order;
  }

  async function handleAdjustLivestock(payload: {
    category: LivestockCategory;
    delta: number;
    reason: string;
    addMeatProductId?: string;
    addMeatKg?: number;
  }) {
    const updated = await apiRequest<FarmDatabase>('/api/livestock/adjust', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setFarm(updated);
  }

  async function handleAddAnimal(payload: {
    tagNumber: string;
    category: LivestockCategory;
    breed: string;
    ageMonths: number;
    weightKg: number;
    status: AnimalStatus;
    note: string;
    incrementGroup: boolean;
  }) {
    const updated = await apiRequest<FarmDatabase>('/api/livestock/animals', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setFarm(updated);
  }

  async function handleUpdateAnimalStatus(id: string, status: AnimalStatus) {
    const updated = await apiRequest<FarmDatabase>(`/api/livestock/animals/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setFarm(updated);
  }

  async function handleDeleteAnimal(id: string, decrementGroup: boolean) {
    const updated = await apiRequest<FarmDatabase>(
      `/api/livestock/animals/${id}?decrement=${decrementGroup}`,
      { method: 'DELETE' }
    );
    setFarm(updated);
  }

  async function handleUpdateOrderStatus(orderId: string, status: OrderStatus) {
    const updated = await apiRequest<FarmDatabase>(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setFarm(updated);
  }

  async function handleUpdateProduct(
    productId: string,
    payload: { stockDelta?: number; stockQty?: number; priceKzt?: number; available?: boolean }
  ) {
    const updated = await apiRequest<FarmDatabase>(`/api/products/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    setFarm(updated);
  }

  async function handleAddProduct(payload: {
    name: string;
    category: MeatCategory;
    unitLabel: string;
    priceKzt: number;
    stockQty: number;
    description: string;
  }) {
    const updated = await apiRequest<FarmDatabase>('/api/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setFarm(updated);
  }

  async function handleUpdateSettings(payload: Partial<FarmSettings>) {
    const updated = await apiRequest<FarmDatabase>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    setFarm(updated);
  }

  const totalCartItems = cart.reduce((sum, c) => sum + c.quantity, 0);
  const brandTitle = farm?.settings.farmName || 'Ақдала';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4] text-[#161A1D]">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-30 h-[52px] md:h-16 bg-white/95 backdrop-blur-md border-b border-[#E5E2DC]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('storefront')}
            className="font-display text-xl font-bold tracking-tight text-[#161A1D] whitespace-nowrap shrink-0 text-left"
          >
            {brandTitle}
          </button>

          {/* Zone 2: Desktop single-line navigation links */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium"
            aria-label="Негізгі мәзір"
          >
            <button
              type="button"
              onClick={() => setActiveTab('storefront')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'storefront'
                  ? 'border-[#1D5E3A] text-[#161A1D] font-semibold'
                  : 'border-transparent text-[#68645E] hover:text-[#161A1D]'
              }`}
            >
              Ет дүкені
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tracking')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'tracking'
                  ? 'border-[#1D5E3A] text-[#161A1D] font-semibold'
                  : 'border-transparent text-[#68645E] hover:text-[#161A1D]'
              }`}
            >
              Тапсырыстарым
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('livestock')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'livestock'
                  ? 'border-[#1D5E3A] text-[#161A1D] font-semibold'
                  : 'border-transparent text-[#68645E] hover:text-[#161A1D]'
              }`}
            >
              Мал басы
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('admin')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'admin'
                  ? 'border-[#1D5E3A] text-[#161A1D] font-semibold'
                  : 'border-transparent text-[#68645E] hover:text-[#161A1D]'
              }`}
            >
              Басқару
            </button>
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="min-h-[40px] md:min-h-[42px] px-4 rounded-xl bg-[#1D5E3A] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#16492D] transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="font-mono-num">
                {totalCartItems > 0 ? `Себет · ${totalCartItems}` : 'Себет'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-24 md:pb-12">
        {loading ? (
          <div className="space-y-6 animate-pulse">
            <div className="h-64 bg-[#EFECE6] rounded-3xl" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="h-24 bg-[#EFECE6] rounded-2xl" />
              <div className="h-24 bg-[#EFECE6] rounded-2xl" />
              <div className="h-24 bg-[#EFECE6] rounded-2xl" />
              <div className="h-24 bg-[#EFECE6] rounded-2xl" />
            </div>
          </div>
        ) : loadError || !farm ? (
          <div className="bg-white border border-[#E5E2DC] rounded-2xl p-8 text-center space-y-4 max-w-md mx-auto mt-8">
            <p className="text-base font-semibold text-[#161A1D]">
              Деректерді жүктеу мүмкін болмады
            </p>
            <p className="text-sm text-[#68645E]">{loadError}</p>
            <button
              type="button"
              onClick={fetchFarm}
              className="min-h-[44px] px-5 rounded-xl bg-[#1D5E3A] text-white text-sm font-semibold"
            >
              Қайта жүктеу
            </button>
          </div>
        ) : (
          <>
            {activeTab === 'storefront' && (
              <StorefrontView
                farm={farm}
                cart={cart}
                onAddToCart={handleAddToCart}
                onOpenCart={() => setCartOpen(true)}
              />
            )}
            {activeTab === 'tracking' && (
              <OrderTrackingView
                recentOrderCodes={recentOrderCodes}
                allOrders={farm.orders}
                settings={farm.settings}
                initialSearchCode={trackingQueryInit}
              />
            )}
            {activeTab === 'livestock' && (
              <LivestockView
                farm={farm}
                onAdjustCount={handleAdjustLivestock}
                onAddAnimal={handleAddAnimal}
                onUpdateAnimalStatus={handleUpdateAnimalStatus}
                onDeleteAnimal={handleDeleteAnimal}
              />
            )}
            {activeTab === 'admin' && (
              <FarmAdminView
                farm={farm}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                onUpdateProduct={handleUpdateProduct}
                onAddProduct={handleAddProduct}
                onUpdateSettings={handleUpdateSettings}
              />
            )}
          </>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="hidden md:block border-t border-[#E5E2DC] bg-white">
        <div className="max-w-6xl mx-auto px-6 py-6 flex items-center justify-between text-xs text-[#68645E]">
          <span>
            {brandTitle} шаруа қожалығы · {farm?.settings.location}
          </span>
          <span>
            Байланыс:{' '}
            <a
              href={`tel:${(farm?.settings.phone || '').replace(/\s+/g, '')}`}
              className="font-mono-num font-medium text-[#161A1D] hover:underline"
            >
              {farm?.settings.phone}
            </a>
          </span>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (64px) */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-[#E5E2DC] pb-safe"
        aria-label="Мобильді мәзір"
      >
        <div className="grid grid-cols-4 h-full items-center">
          <button
            type="button"
            onClick={() => setActiveTab('storefront')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
              activeTab === 'storefront' ? 'text-[#1D5E3A]' : 'text-[#68645E]'
            }`}
          >
            <Store className="w-5 h-5" strokeWidth={activeTab === 'storefront' ? 2.2 : 1.7} />
            <span className="text-[11px] font-semibold tracking-tight">Дүкен</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tracking')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
              activeTab === 'tracking' ? 'text-[#1D5E3A]' : 'text-[#68645E]'
            }`}
          >
            <ClipboardList
              className="w-5 h-5"
              strokeWidth={activeTab === 'tracking' ? 2.2 : 1.7}
            />
            <span className="text-[11px] font-semibold tracking-tight">Тапсырыс</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('livestock')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
              activeTab === 'livestock' ? 'text-[#1D5E3A]' : 'text-[#68645E]'
            }`}
          >
            <Layers className="w-5 h-5" strokeWidth={activeTab === 'livestock' ? 2.2 : 1.7} />
            <span className="text-[11px] font-semibold tracking-tight">Мал басы</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('admin')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
              activeTab === 'admin' ? 'text-[#1D5E3A]' : 'text-[#68645E]'
            }`}
          >
            <SlidersHorizontal
              className="w-5 h-5"
              strokeWidth={activeTab === 'admin' ? 2.2 : 1.7}
            />
            <span className="text-[11px] font-semibold tracking-tight">Басқару</span>
          </button>
        </div>
      </nav>

      {/* Cart & Checkout Drawer */}
      {farm && (
        <CartDrawer
          open={cartOpen}
          onClose={() => setCartOpen(false)}
          cart={cart}
          products={farm.products}
          settings={farm.settings}
          onUpdateQty={handleUpdateCartQty}
          onRemoveItem={handleRemoveCartItem}
          onSubmitOrder={handleSubmitOrder}
          onOpenTracking={(code) => {
            setTrackingQueryInit(code);
            setActiveTab('tracking');
          }}
        />
      )}
    </div>
  );
}
