import { useState } from 'react';
import { Lock, Minus, Phone, Plus, Settings2, Unlock, X } from 'lucide-react';
import type {
  CustomerOrder,
  FarmDatabase,
  FarmSettings,
  MeatCategory,
  OrderStatus,
} from '../types';
import { formatDateTime, formatKzt, getOrderStatusMeta } from '../utils/format';

interface FarmAdminViewProps {
  farm: FarmDatabase;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onUpdateProduct: (
    productId: string,
    payload: { stockDelta?: number; stockQty?: number; priceKzt?: number; available?: boolean }
  ) => Promise<void>;
  onAddProduct: (payload: {
    name: string;
    category: MeatCategory;
    unitLabel: string;
    priceKzt: number;
    stockQty: number;
    description: string;
  }) => Promise<void>;
  onUpdateSettings: (payload: Partial<FarmSettings>) => Promise<void>;
}

type AdminSection = 'orders' | 'stock' | 'settings';

const ORDER_FILTERS: Array<{ id: 'all' | OrderStatus; label: string }> = [
  { id: 'all', label: 'Барлығы' },
  { id: 'new', label: 'Жаңа' },
  { id: 'preparing', label: 'Дайындалуда' },
  { id: 'delivering', label: 'Жеткізуде' },
  { id: 'completed', label: 'Орындалды' },
];

export function FarmAdminView({
  farm,
  onUpdateOrderStatus,
  onUpdateProduct,
  onAddProduct,
  onUpdateSettings,
}: FarmAdminViewProps) {
  const [section, setSection] = useState<AdminSection>('orders');
  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all');
  const [unlocked, setUnlocked] = useState(!farm.settings.ownerPin);
  const [pinAttempt, setPinAttempt] = useState('');
  const [pinError, setPinError] = useState('');
  const [cancelConfirmOrder, setCancelConfirmOrder] = useState<CustomerOrder | null>(null);

  // Add product modal
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [prodName, setProdName] = useState('');
  const [prodCat, setProdCat] = useState<MeatCategory>('tender');
  const [prodUnit, setProdUnit] = useState('1 кг');
  const [prodPrice, setProdPrice] = useState('4200');
  const [prodStock, setProdStock] = useState('25');
  const [prodDesc, setProdDesc] = useState('');

  // Settings form state
  const [farmName, setFarmName] = useState(farm.settings.farmName);
  const [location, setLocation] = useState(farm.settings.location);
  const [phone, setPhone] = useState(farm.settings.phone);
  const [deliveryFee, setDeliveryFee] = useState(String(farm.settings.deliveryFeeKzt));
  const [freeThreshold, setFreeThreshold] = useState(
    String(farm.settings.freeDeliveryThresholdKzt)
  );
  const [ownerPin, setOwnerPin] = useState(farm.settings.ownerPin);
  const [settingsSaved, setSettingsSaved] = useState(false);

  if (farm.settings.ownerPin && !unlocked) {
    return (
      <div className="max-w-sm mx-auto py-12">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (pinAttempt.trim() === farm.settings.ownerPin) {
              setUnlocked(true);
              setPinError('');
            } else {
              setPinError('PIN-код сәйкес келмеді.');
            }
          }}
          className="bg-white border border-[#E5E2DC] rounded-2xl p-6 space-y-4"
        >
          <div className="w-11 h-11 rounded-xl bg-[#EFECE6] text-[#161A1D] flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#161A1D]">Фермер бөлімі қорғалған</h1>
            <p className="text-xs text-[#68645E] mt-1">
              Басқару бөліміне кіру үшін PIN-кодты енгізіңіз
            </p>
          </div>
          <input
            type="password"
            inputMode="numeric"
            value={pinAttempt}
            onChange={(e) => setPinAttempt(e.target.value)}
            placeholder="PIN-код"
            className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#D7D3CA] font-mono-num text-center text-lg tracking-widest"
          />
          {pinError && <p className="text-xs text-[#9B2C2C]">{pinError}</p>}
          <button
            type="submit"
            className="w-full min-h-[48px] rounded-xl bg-[#1D5E3A] text-white text-sm font-semibold"
          >
            Ашу
          </button>
        </form>
      </div>
    );
  }

  const activeOrdersCount = farm.orders.filter(
    (o) => o.status === 'new' || o.status === 'preparing' || o.status === 'delivering'
  ).length;
  const completedRevenue = farm.orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.totalKzt, 0);

  const visibleOrders = farm.orders.filter(
    (o) => orderFilter === 'all' || o.status === orderFilter
  );

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    await onUpdateSettings({
      farmName,
      location,
      phone,
      deliveryFeeKzt: Math.max(0, Number(deliveryFee) || 0),
      freeDeliveryThresholdKzt: Math.max(0, Number(freeThreshold) || 0),
      ownerPin,
    });
    setSettingsSaved(true);
    window.setTimeout(() => setSettingsSaved(false), 2000);
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    await onAddProduct({
      name: prodName,
      category: prodCat,
      unitLabel: prodUnit,
      priceKzt: Number(prodPrice) || 3500,
      stockQty: Number(prodStock) || 0,
      description: prodDesc,
    });
    setShowAddProduct(false);
    setProdName('');
    setProdDesc('');
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header + Sub-tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#161A1D]">
            Қожалықты басқару
          </h1>
          <p className="text-sm text-[#68645E] mt-1 font-mono-num">
            Белсенді тапсырыстар: {activeOrdersCount} · Жалпы айналым: {formatKzt(completedRevenue)}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EFECE6] rounded-xl self-start md:self-auto">
          <button
            type="button"
            onClick={() => setSection('orders')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              section === 'orders'
                ? 'bg-white text-[#161A1D] shadow-xs'
                : 'text-[#68645E] hover:text-[#161A1D]'
            }`}
          >
            Тапсырыстар ({farm.orders.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('stock')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              section === 'stock'
                ? 'bg-white text-[#161A1D] shadow-xs'
                : 'text-[#68645E] hover:text-[#161A1D]'
            }`}
          >
            Ет қоймасы
          </button>
          <button
            type="button"
            onClick={() => setSection('settings')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              section === 'settings'
                ? 'bg-white text-[#161A1D] shadow-xs'
                : 'text-[#68645E] hover:text-[#161A1D]'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
            <span>Баптаулар</span>
          </button>
        </div>
      </div>

      {/* Section: Orders */}
      {section === 'orders' && (
        <div className="space-y-4">
          <div className="flex items-center gap-1 p-1 bg-[#EFECE6] rounded-xl overflow-x-auto max-w-full">
            {ORDER_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setOrderFilter(f.id)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  orderFilter === f.id
                    ? 'bg-white text-[#161A1D] shadow-xs'
                    : 'text-[#68645E] hover:text-[#161A1D]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {visibleOrders.length === 0 ? (
            <div className="bg-white border border-[#E5E2DC] rounded-2xl p-8 text-center text-sm text-[#68645E]">
              Бұл санатта тапсырыстар жоқ.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {visibleOrders.map((order) => {
                const meta = getOrderStatusMeta(order.status);
                return (
                  <div
                    key={order.id}
                    className="bg-white border border-[#E5E2DC] rounded-2xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-xs text-[#68645E]">
                            <span className="font-mono-num font-bold text-sm text-[#161A1D]">
                              {order.orderCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num">
                              {formatDateTime(order.createdAt)}
                            </span>
                          </div>
                          <h2 className="text-base font-bold text-[#161A1D] mt-1">
                            {order.customerName}
                          </h2>
                          <a
                            href={`tel:${order.customerPhone.replace(/\s+/g, '')}`}
                            className="inline-flex items-center gap-1.5 text-xs font-mono-num font-semibold text-[#1D5E3A] mt-0.5 hover:underline"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>{order.customerPhone}</span>
                          </a>
                        </div>

                        <span
                          className={`px-2.5 py-1 rounded-lg border text-xs font-semibold shrink-0 ${meta.surfaceClass} ${meta.textClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>

                      <div className="text-xs text-[#5B5750] space-y-1">
                        <p>
                          <strong>Тәсілі:</strong>{' '}
                          {order.deliveryMethod === 'pickup'
                            ? 'Қожалықтан алып кету'
                            : `Жеткізу (${order.address})`}
                        </p>
                        <p>
                          <strong>Төлем:</strong>{' '}
                          {order.paymentMethod === 'kaspi' ? 'Kaspi аударым' : 'Қолма-қол'}
                        </p>
                        {order.note && (
                          <p className="text-[#161A1D] bg-[#F8F7F4] border border-[#EFECE6] rounded-lg px-3 py-2 mt-1">
                            Тілегі: {order.note}
                          </p>
                        )}
                      </div>

                      <div className="border-t border-[#EFECE6] pt-3 space-y-1.5 text-xs">
                        {order.items.map((item) => (
                          <div key={item.productId} className="flex justify-between gap-2">
                            <span className="text-[#43474B]">
                              {item.name} × {item.quantity}
                            </span>
                            <span className="font-mono-num font-medium text-[#161A1D]">
                              {formatKzt(item.lineTotalKzt)}
                            </span>
                          </div>
                        ))}
                        <div className="flex justify-between text-sm font-bold text-[#161A1D] pt-1.5 border-t border-[#EFECE6]">
                          <span>Жалпы сома</span>
                          <span className="font-mono-num">{formatKzt(order.totalKzt)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="pt-3 border-t border-[#EFECE6] flex flex-wrap gap-2">
                      {order.status === 'new' && (
                        <button
                          type="button"
                          onClick={() => onUpdateOrderStatus(order.id, 'preparing')}
                          className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#1D5E3A] text-white text-xs font-semibold hover:bg-[#16492D]"
                        >
                          Дайындауға алу
                        </button>
                      )}
                      {order.status === 'preparing' && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateOrderStatus(
                              order.id,
                              order.deliveryMethod === 'pickup' ? 'completed' : 'delivering'
                            )
                          }
                          className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#1D5E3A] text-white text-xs font-semibold hover:bg-[#16492D]"
                        >
                          {order.deliveryMethod === 'pickup'
                            ? 'Берілді (Орындалды)'
                            : 'Жеткізуге жіберу'}
                        </button>
                      )}
                      {order.status === 'delivering' && (
                        <button
                          type="button"
                          onClick={() => onUpdateOrderStatus(order.id, 'completed')}
                          className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#1D5E3A] text-white text-xs font-semibold hover:bg-[#16492D]"
                        >
                          Орындалды
                        </button>
                      )}
                      {order.status !== 'completed' && order.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => setCancelConfirmOrder(order)}
                          className="min-h-[42px] px-3.5 rounded-xl border border-[#F3CACA] text-[#9B2C2C] text-xs font-semibold hover:bg-[#FDF2F2]"
                        >
                          Бас тарту
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Section: Meat Stock & Prices */}
      {section === 'stock' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowAddProduct(true)}
              className="min-h-[44px] px-5 rounded-xl bg-[#1D5E3A] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#16492D]"
            >
              <Plus className="w-4 h-4" />
              <span>Жаңа ет өнімін қосу</span>
            </button>
          </div>

          <div className="bg-white border border-[#E5E2DC] rounded-2xl divide-y divide-[#EFECE6]">
            {farm.products.map((product) => (
              <div
                key={product.id}
                className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-xs text-[#68645E]">
                    {product.categoryLabel} · {product.unitLabel}
                  </p>
                  <h3 className="text-base font-bold text-[#161A1D]">{product.name}</h3>
                  <p className="text-sm font-mono-num font-semibold text-[#1D5E3A]">
                    {formatKzt(product.priceKzt)} · Қалдығы: {product.stockQty}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateProduct(product.id, { stockDelta: -5 })}
                    disabled={product.stockQty === 0}
                    className="min-h-[42px] px-3 rounded-xl border border-[#D7D3CA] bg-[#F8F7F4] text-xs font-mono-num font-semibold disabled:opacity-40"
                  >
                    <Minus className="w-3 h-3 inline mr-1" />5
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateProduct(product.id, { stockDelta: 5 })}
                    className="min-h-[42px] px-3 rounded-xl border border-[#D7D3CA] bg-[#F8F7F4] text-xs font-mono-num font-semibold"
                  >
                    +5
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateProduct(product.id, { stockDelta: 20 })}
                    className="min-h-[42px] px-3 rounded-xl bg-[#EEF7F2] border border-[#C5E3D2] text-[#1D5E3A] text-xs font-mono-num font-semibold"
                  >
                    +20
                  </button>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      aria-label={`${product.name} бағасы`}
                      defaultValue={product.priceKzt}
                      onBlur={(e) => {
                        const val = Number(e.target.value);
                        if (val > 0 && val !== product.priceKzt) {
                          onUpdateProduct(product.id, { priceKzt: val });
                        }
                      }}
                      className="w-24 min-h-[42px] px-2.5 rounded-xl border border-[#D7D3CA] font-mono-num text-xs text-right"
                    />
                    <span className="text-xs text-[#68645E]">₸</span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProduct(product.id, { available: !product.available })
                    }
                    className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold border transition-colors ${
                      product.available
                        ? 'bg-white border-[#D7D3CA] text-[#161A1D]'
                        : 'bg-[#FDF2F2] border-[#F3CACA] text-[#9B2C2C]'
                    }`}
                  >
                    {product.available ? 'Сатылымда' : 'Тоқтатылған'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Section: Farm Settings */}
      {section === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white border border-[#E5E2DC] rounded-2xl p-5 sm:p-6 max-w-xl space-y-4"
        >
          <h2 className="text-lg font-bold text-[#161A1D]">Қожалық деректері</h2>

          <div>
            <label className="block text-xs font-medium text-[#68645E] mb-1">
              Қожалық атауы
            </label>
            <input
              type="text"
              value={farmName}
              onChange={(e) => setFarmName(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D7D3CA] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#68645E] mb-1">
              Орналасқан жері
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D7D3CA] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#68645E] mb-1">
              Байланыс телефоны
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D7D3CA] font-mono-num text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#68645E] mb-1">
                Жеткізу құны (₸)
              </label>
              <input
                type="number"
                min={0}
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D7D3CA] font-mono-num text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#68645E] mb-1">
                Тегін жеткізу шегі (₸)
              </label>
              <input
                type="number"
                min={0}
                value={freeThreshold}
                onChange={(e) => setFreeThreshold(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D7D3CA] font-mono-num text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#68645E] mb-1">
              Басқару бөлімінің PIN-коды (клиенттерге сілтеме жібергенде қорғау үшін, міндетті емес)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={ownerPin}
                onChange={(e) => setOwnerPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Бос болса — ашық"
                className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-[#D7D3CA] font-mono-num text-sm"
              />
              {ownerPin ? (
                <Lock className="w-4 h-4 text-[#1D5E3A]" />
              ) : (
                <Unlock className="w-4 h-4 text-[#8A857E]" />
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="min-h-[46px] px-6 rounded-xl bg-[#1D5E3A] text-white text-sm font-semibold hover:bg-[#16492D]"
            >
              Сақтау
            </button>
            {settingsSaved && (
              <span className="text-xs font-medium text-[#1D5E3A]">Сақталды</span>
            )}
          </div>
        </form>
      )}

      {/* Cancel Order Confirmation */}
      {cancelConfirmOrder && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-sm bg-white rounded-t-3xl sm:rounded-2xl p-5 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-[#161A1D]">
              {cancelConfirmOrder.orderCode} тапсырысын тоқтату
            </h3>
            <p className="text-sm text-[#5B5750]">
              Тапсырыстан бас тартсаңыз, өнімдер салмағы қоймаға қайта қайтарылады.
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setCancelConfirmOrder(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-[#D7D3CA] text-sm font-medium"
              >
                Жоқ
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = cancelConfirmOrder;
                  setCancelConfirmOrder(null);
                  await onUpdateOrderStatus(target.id, 'cancelled');
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-[#9B2C2C] text-white text-sm font-semibold"
              >
                Бас тарту
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Meat Product Modal */}
      {showAddProduct && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5E2DC]">
              <h3 className="text-base font-bold text-[#161A1D]">Жаңа ет өнімі</h3>
              <button
                type="button"
                onClick={() => setShowAddProduct(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#68645E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[#68645E] mb-1">
                  Өнім атауы
                </label>
                <input
                  type="text"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="Мысалы: Жас бұқаның сан еті"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D7D3CA] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#68645E] mb-1">
                    Санаты
                  </label>
                  <select
                    value={prodCat}
                    onChange={(e) => setProdCat(e.target.value as MeatCategory)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#D7D3CA] text-sm bg-white"
                  >
                    <option value="tender">Жұмсақ ет</option>
                    <option value="bone_in">Сүйекті ет</option>
                    <option value="ground">Дайын өнім</option>
                    <option value="packages">Жинақтар</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#68645E] mb-1">
                    Өлшем бірлігі
                  </label>
                  <input
                    type="text"
                    value={prodUnit}
                    onChange={(e) => setProdUnit(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#D7D3CA] text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#68645E] mb-1">
                    Бағасы (₸)
                  </label>
                  <input
                    type="number"
                    min={100}
                    required
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#D7D3CA] font-mono-num text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#68645E] mb-1">
                    Қоймадағы саны
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={prodStock}
                    onChange={(e) => setProdStock(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#D7D3CA] font-mono-num text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#68645E] mb-1">
                  Сипаттамасы
                </label>
                <textarea
                  rows={2}
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  placeholder="Қай тағамға қолайлы екенін жазыңыз"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D7D3CA] text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-[#1D5E3A] text-white text-sm font-semibold"
              >
                Сөреге қосу
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
