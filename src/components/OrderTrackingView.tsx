import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, PackageCheck, Phone, Search, Truck, XCircle } from 'lucide-react';
import type { CustomerOrder, FarmSettings, OrderStatus } from '../types';
import { formatDateTime, formatKzt, getOrderStatusMeta } from '../utils/format';

interface OrderTrackingViewProps {
  recentOrderCodes: string[];
  allOrders: CustomerOrder[];
  settings: FarmSettings;
  initialSearchCode?: string;
}

const STEPS: Array<{ id: OrderStatus; label: string }> = [
  { id: 'new', label: 'Қабылданды' },
  { id: 'preparing', label: 'Бөлшектелуде' },
  { id: 'delivering', label: 'Жеткізуде' },
  { id: 'completed', label: 'Орындалды' },
];

function getStepIndex(status: OrderStatus): number {
  switch (status) {
    case 'new':
      return 0;
    case 'preparing':
      return 1;
    case 'delivering':
      return 2;
    case 'completed':
      return 3;
    case 'cancelled':
      return -1;
  }
}

export function OrderTrackingView({
  recentOrderCodes,
  allOrders,
  settings,
  initialSearchCode = '',
}: OrderTrackingViewProps) {
  const [query, setQuery] = useState(initialSearchCode);
  const [searchResults, setSearchResults] = useState<CustomerOrder[] | null>(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (initialSearchCode) {
      setQuery(initialSearchCode);
    }
  }, [initialSearchCode]);

  const localRecentOrders = allOrders.filter((o) =>
    recentOrderCodes.includes(o.orderCode)
  );

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchResults(null);
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(`/api/orders/lookup?q=${encodeURIComponent(trimmed)}`);
      if (res.ok) {
        const data = (await res.json()) as { orders: CustomerOrder[] };
        setSearchResults(data.orders);
      }
    } finally {
      setSearching(false);
    }
  }

  const displayedOrders = searchResults !== null ? searchResults : localRecentOrders;

  return (
    <div className="space-y-6 pb-8 max-w-4xl mx-auto">
      <div className="bg-white border border-[#E5E2DC] rounded-3xl p-5 sm:p-7 space-y-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#161A1D]">
            Тапсырыс күйін тексеру
          </h1>
          <p className="text-sm text-[#68645E] mt-1">
            Тапсырыс нөмірін (мысалы, AD-1024) немесе телефон нөміріңіздің соңғы сандарын енгізіңіз
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#68645E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (!e.target.value.trim()) setSearchResults(null);
              }}
              placeholder="AD-1024 немесе +7 777..."
              className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-[#D7D3CA] bg-[#F8F7F4] text-sm text-[#161A1D] focus:outline-none focus:bg-white focus:border-[#1D5E3A]"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="min-h-[46px] px-6 rounded-xl bg-[#1D5E3A] text-white text-sm font-semibold hover:bg-[#16492D] transition-colors whitespace-nowrap shrink-0"
          >
            {searching ? 'Іздеуде...' : 'Тексеру'}
          </button>
        </form>
      </div>

      {displayedOrders.length === 0 ? (
        <div className="bg-white border border-[#E5E2DC] rounded-2xl p-8 text-center space-y-3">
          <p className="text-base font-semibold text-[#161A1D]">
            {searchResults !== null
              ? 'Бұл сұрау бойынша тапсырыс табылмады'
              : 'Бұл құрылғыдан әлі тапсырыс берілмеген'}
          </p>
          <p className="text-sm text-[#68645E] max-w-md mx-auto">
            Егер басқа телефоннан тапсырыс берген болсаңыз, жоғарыдағы іздеу өрісіне тапсырыс нөмірін немесе телефон нөміріңізді жазыңыз.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {displayedOrders.map((order) => {
            const meta = getOrderStatusMeta(order.status);
            const activeStep = getStepIndex(order.status);

            return (
              <div
                key={order.id}
                className="bg-white border border-[#E5E2DC] rounded-2xl p-5 space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#68645E]">
                      <span className="font-mono-num">{formatDateTime(order.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {order.deliveryMethod === 'pickup' ? 'Өзі алып кету' : 'Үйге жеткізу'}
                      </span>
                    </div>
                    <h2 className="text-xl font-bold font-mono-num text-[#161A1D] mt-0.5">
                      {order.orderCode}
                    </h2>
                  </div>

                  <div
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold ${meta.surfaceClass} ${meta.textClass}`}
                  >
                    {order.status === 'new' && <Clock className="w-3.5 h-3.5" />}
                    {order.status === 'preparing' && <PackageCheck className="w-3.5 h-3.5" />}
                    {order.status === 'delivering' && <Truck className="w-3.5 h-3.5" />}
                    {order.status === 'completed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {order.status === 'cancelled' && <XCircle className="w-3.5 h-3.5" />}
                    <span>{meta.label}</span>
                  </div>
                </div>

                {/* Progress steps */}
                {order.status !== 'cancelled' && (
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {STEPS.map((step, idx) => {
                      const reached = idx <= activeStep;
                      return (
                        <div key={step.id} className="space-y-1.5">
                          <div
                            className={`h-1.5 rounded-full transition-colors ${
                              reached ? 'bg-[#1D5E3A]' : 'bg-[#E5E2DC]'
                            }`}
                          />
                          <p
                            className={`text-[11px] sm:text-xs font-medium leading-tight ${
                              reached ? 'text-[#161A1D]' : 'text-[#8A857E]'
                            }`}
                          >
                            {step.label}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="border-t border-[#EFECE6] pt-4 space-y-2 text-sm">
                  {order.items.map((item) => (
                    <div key={item.productId} className="flex justify-between gap-3">
                      <span className="text-[#43474B]">
                        {item.name} × {item.quantity}
                      </span>
                      <span className="font-mono-num font-medium text-[#161A1D]">
                        {formatKzt(item.lineTotalKzt)}
                      </span>
                    </div>
                  ))}
                  <div className="border-t border-[#EFECE6] pt-2 flex justify-between font-bold text-[#161A1D]">
                    <span>Жалпы сома</span>
                    <span className="font-mono-num">{formatKzt(order.totalKzt)}</span>
                  </div>
                </div>

                <div className="border-t border-[#EFECE6] pt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#68645E]">
                  <span>Мекенжай: {order.address}</span>
                  <a
                    href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#1D5E3A] hover:underline"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Қожалыққа қоңырау шалу</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
