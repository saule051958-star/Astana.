import { useState } from 'react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type {
  CustomerOrder,
  DeliveryMethod,
  FarmSettings,
  MeatProduct,
  PaymentMethod,
} from '../types';
import { formatKzt } from '../utils/format';

export interface CartEntry {
  productId: string;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartEntry[];
  products: MeatProduct[];
  settings: FarmSettings;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onSubmitOrder: (payload: {
    customerName: string;
    customerPhone: string;
    deliveryMethod: DeliveryMethod;
    address: string;
    paymentMethod: PaymentMethod;
    note: string;
  }) => Promise<CustomerOrder>;
  onOpenTracking: (orderCode: string) => void;
}

export function CartDrawer({
  open,
  onClose,
  cart,
  products,
  settings,
  onUpdateQty,
  onRemoveItem,
  onSubmitOrder,
  onOpenTracking,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('+7 ');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('delivery');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('kaspi');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [createdOrder, setCreatedOrder] = useState<CustomerOrder | null>(null);

  if (!open) return null;

  const resolvedCart = cart
    .map((entry) => {
      const product = products.find((p) => p.id === entry.productId);
      return product ? { entry, product } : null;
    })
    .filter((item): item is { entry: CartEntry; product: MeatProduct } => item !== null);

  const subtotal = resolvedCart.reduce(
    (sum, item) => sum + item.product.priceKzt * item.entry.quantity,
    0
  );
  const deliveryFee =
    deliveryMethod === 'pickup' || subtotal === 0 || subtotal >= settings.freeDeliveryThresholdKzt
      ? 0
      : settings.deliveryFeeKzt;
  const total = subtotal + deliveryFee;
  const freeRemaining = Math.max(0, settings.freeDeliveryThresholdKzt - subtotal);

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    if (resolvedCart.length === 0) return;

    setSubmitting(true);
    try {
      const order = await onSubmitOrder({
        customerName,
        customerPhone,
        deliveryMethod,
        address,
        paymentMethod,
        note,
      });
      setCreatedOrder(order);
      setCustomerName('');
      setAddress('');
      setNote('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Тапсырысты жіберу сәтсіз аяқталды.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    setCreatedOrder(null);
    setErrorMsg('');
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end bg-black/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Себет және тапсырыс рәсімдеу"
    >
      <div className="fixed inset-0" onClick={handleClose} aria-hidden="true" />

      <div className="relative z-10 w-full md:max-w-md bg-[#F8F7F4] rounded-t-3xl md:rounded-none md:rounded-l-2xl shadow-2xl flex flex-col max-h-[92vh] md:max-h-full overflow-hidden">
        {/* Mobile grab handle */}
        <div className="md:hidden pt-3 pb-1 flex justify-center bg-white">
          <span className="w-10 h-1.5 rounded-full bg-[#D7D3CA]" />
        </div>

        {/* Drawer Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-white border-b border-[#E5E2DC]">
          <h2 className="text-lg font-semibold text-[#161A1D]">
            {createdOrder ? 'Тапсырыс қабылданды' : 'Себет және тапсырыс'}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Жабу"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#68645E] hover:text-[#161A1D] hover:bg-[#EFECE6] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {createdOrder ? (
            <div className="bg-white border border-[#E5E2DC] rounded-2xl p-5 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#1D5E3A] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-[#68645E]">Тапсырыс нөмірі</p>
                  <p className="text-2xl font-bold font-mono-num text-[#161A1D]">
                    {createdOrder.orderCode}
                  </p>
                </div>
              </div>

              <p className="text-sm text-[#43474B] leading-relaxed">
                Рахмет, {createdOrder.customerName}! Қожалық басшысы тапсырысыңызды алды.
                Жақын арада {createdOrder.customerPhone} нөміріне хабарласып нақтылайды.
              </p>

              <div className="border-t border-[#E5E2DC] pt-3 space-y-2 text-sm">
                {createdOrder.items.map((item) => (
                  <div key={item.productId} className="flex justify-between gap-3">
                    <span className="text-[#43474B]">
                      {item.name} × {item.quantity}
                    </span>
                    <span className="font-mono-num font-medium text-[#161A1D] shrink-0">
                      {formatKzt(item.lineTotalKzt)}
                    </span>
                  </div>
                ))}
                <div className="border-t border-[#E5E2DC] pt-2 flex justify-between font-semibold text-[#161A1D]">
                  <span>Жалпы сома</span>
                  <span className="font-mono-num">{formatKzt(createdOrder.totalKzt)}</span>
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const code = createdOrder.orderCode;
                    handleClose();
                    onOpenTracking(code);
                  }}
                  className="w-full min-h-[48px] rounded-xl bg-[#1D5E3A] text-white font-semibold text-sm hover:bg-[#16492D] transition-colors"
                >
                  Тапсырыс күйін бақылау
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full min-h-[44px] rounded-xl border border-[#D7D3CA] bg-white text-[#161A1D] font-medium text-sm hover:bg-[#EFECE6] transition-colors"
                >
                  Дүкенге оралу
                </button>
              </div>
            </div>
          ) : resolvedCart.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#EFECE6] text-[#68645E] flex items-center justify-center mx-auto">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <p className="text-base font-semibold text-[#161A1D]">Себетіңіз әзірге бос</p>
              <p className="text-sm text-[#68645E] max-w-xs mx-auto">
                Дүкеннен қалаған ет кесектерін немесе отбасылық жинақты таңдап себетке салыңыз.
              </p>
            </div>
          ) : (
            <>
              {/* Free delivery progress */}
              {deliveryMethod === 'delivery' && (
                <div className="bg-white border border-[#E5E2DC] rounded-xl px-4 py-3 text-xs text-[#43474B]">
                  {freeRemaining === 0 ? (
                    <span className="font-medium text-[#1D5E3A]">
                      Тегін жеткізу шарты орындалды
                    </span>
                  ) : (
                    <span>
                      Тегін жеткізу үшін тағы{' '}
                      <strong className="font-mono-num text-[#161A1D]">
                        {formatKzt(freeRemaining)}
                      </strong>{' '}
                      қосыңыз
                    </span>
                  )}
                </div>
              )}

              {/* Cart Items */}
              <div className="bg-white border border-[#E5E2DC] rounded-2xl divide-y divide-[#E5E2DC]">
                {resolvedCart.map(({ entry, product }) => (
                  <div key={product.id} className="p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#161A1D] truncate">
                        {product.name}
                      </p>
                      <p className="text-xs text-[#68645E] mt-0.5 font-mono-num">
                        {formatKzt(product.priceKzt)} · {product.unitLabel}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(product.id, -1)}
                        aria-label="Азайту"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] text-[#161A1D] hover:bg-[#EFECE6]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center text-sm font-mono-num font-semibold">
                        {entry.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(product.id, 1)}
                        disabled={entry.quantity >= product.stockQty}
                        aria-label="Көбейту"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] text-[#161A1D] hover:bg-[#EFECE6] disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(product.id)}
                        aria-label="Өшіру"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#68645E] hover:text-[#9B2C2C]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Customer Checkout Form */}
              <form id="checkout-form" onSubmit={handleFormSubmit} className="space-y-3.5 pb-4">
                <h3 className="text-sm font-semibold text-[#161A1D]">Алушы мәліметтері</h3>

                <div>
                  <label className="block text-xs font-medium text-[#68645E] mb-1">
                    Аты-жөніңіз
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Мысалы: Арман Қасымов"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D7D3CA] bg-white text-sm text-[#161A1D] focus:outline-none focus:border-[#1D5E3A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#68645E] mb-1">
                    Телефон (WhatsApp / Kaspi)
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+7 707 123 45 67"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D7D3CA] bg-white text-sm font-mono-num text-[#161A1D] focus:outline-none focus:border-[#1D5E3A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#68645E] mb-1">
                    Алу тәсілі
                  </label>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFECE6] rounded-xl">
                    <button
                      type="button"
                      onClick={() => setDeliveryMethod('delivery')}
                      className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        deliveryMethod === 'delivery'
                          ? 'bg-white text-[#161A1D] shadow-xs'
                          : 'text-[#68645E]'
                      }`}
                    >
                      Үйге жеткізу
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryMethod('pickup')}
                      className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        deliveryMethod === 'pickup'
                          ? 'bg-white text-[#161A1D] shadow-xs'
                          : 'text-[#68645E]'
                      }`}
                    >
                      Өзім алып кетемін
                    </button>
                  </div>
                </div>

                {deliveryMethod === 'delivery' && (
                  <div>
                    <label className="block text-xs font-medium text-[#68645E] mb-1">
                      Жеткізу мекенжайы
                    </label>
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Қала / ауыл, көше, үй нөмірі"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D7D3CA] bg-white text-sm text-[#161A1D] focus:outline-none focus:border-[#1D5E3A]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#68645E] mb-1">
                    Төлем түрі
                  </label>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFECE6] rounded-xl">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('kaspi')}
                      className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        paymentMethod === 'kaspi'
                          ? 'bg-white text-[#161A1D] shadow-xs'
                          : 'text-[#68645E]'
                      }`}
                    >
                      Kaspi аударым
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('cash')}
                      className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        paymentMethod === 'cash'
                          ? 'bg-white text-[#161A1D] shadow-xs'
                          : 'text-[#68645E]'
                      }`}
                    >
                      Қолма-қол төлем
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#68645E] mb-1">
                    Қосымша тілек (қалауыңызша)
                  </label>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Мысалы: омыртқаны шауып, майын бөлек салып беріңіз"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D7D3CA] bg-white text-sm text-[#161A1D] focus:outline-none focus:border-[#1D5E3A]"
                  />
                </div>

                {errorMsg && (
                  <p className="text-xs font-medium text-[#9B2C2C] bg-[#FDF2F2] border border-[#F3CACA] rounded-xl px-3.5 py-2.5">
                    {errorMsg}
                  </p>
                )}
              </form>
            </>
          )}
        </div>

        {/* Sticky Footer CTA */}
        {!createdOrder && resolvedCart.length > 0 && (
          <div className="bg-white border-t border-[#E5E2DC] px-5 py-4 space-y-3 pb-safe">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-[#68645E]">
                <span>Өнімдер сомасы</span>
                <span className="font-mono-num">{formatKzt(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#68645E]">
                <span>Жеткізу</span>
                <span className="font-mono-num">
                  {deliveryFee === 0 ? 'Тегін' : formatKzt(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#161A1D] pt-1 border-t border-[#EFECE6]">
                <span>Барлығы</span>
                <span className="font-mono-num">{formatKzt(total)}</span>
              </div>
            </div>

            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="w-full min-h-[48px] rounded-xl bg-[#1D5E3A] text-white font-semibold text-sm hover:bg-[#16492D] active:scale-[0.99] transition-all disabled:opacity-60"
            >
              {submitting ? 'Рәсімделуде...' : `Тапсырысты рәсімдеу · ${formatKzt(total)}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
