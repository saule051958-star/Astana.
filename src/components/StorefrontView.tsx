import { useState } from 'react';
import { Check, Minus, Phone, Plus, ShoppingBag } from 'lucide-react';
import type { FarmDatabase, MeatCategory, MeatProduct } from '../types';
import { formatKzt } from '../utils/format';
import { ResilientImage } from './ResilientImage';
import type { CartEntry } from './CartDrawer';

interface StorefrontViewProps {
  farm: FarmDatabase;
  cart: CartEntry[];
  onAddToCart: (productId: string, qty: number) => void;
  onOpenCart: () => void;
}

const FILTER_TABS: Array<{ id: 'all' | MeatCategory; label: string }> = [
  { id: 'all', label: 'Барлығы' },
  { id: 'tender', label: 'Жұмсақ ет' },
  { id: 'bone_in', label: 'Сүйекті ет' },
  { id: 'ground', label: 'Дайын өнім' },
  { id: 'packages', label: 'Жинақтар' },
];

export function StorefrontView({
  farm,
  cart,
  onAddToCart,
  onOpenCart,
}: StorefrontViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | MeatCategory>('all');
  const [draftQty, setDraftQty] = useState<Record<string, number>>({});
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const totalCattle = farm.groups.reduce((sum, g) => sum + g.count, 0);
  const bullsCount = farm.groups.find((g) => g.id === 'bull')?.count ?? 0;
  const totalMeatKg = farm.products
    .filter((p) => p.category !== 'packages')
    .reduce((sum, p) => sum + p.stockQty, 0);

  const visibleProducts = farm.products.filter(
    (p) => selectedCategory === 'all' || p.category === selectedCategory
  );

  function getQty(product: MeatProduct): number {
    return draftQty[product.id] ?? 1;
  }

  function stepQty(product: MeatProduct, delta: number) {
    const current = getQty(product);
    const next = Math.max(1, Math.min(Math.max(1, product.stockQty), current + delta));
    setDraftQty((prev) => ({ ...prev, [product.id]: next }));
  }

  function handleAdd(product: MeatProduct) {
    if (!product.available || product.stockQty <= 0) return;
    const qty = getQty(product);
    onAddToCart(product.id, qty);
    setJustAddedId(product.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1200);
  }

  function getCartQty(productId: string): number {
    return cart.find((c) => c.productId === productId)?.quantity ?? 0;
  }

  return (
    <div className="space-y-10 pb-8">
      {/* Section 1: Hero Split + 4-Column Proof Strip */}
      <section className="space-y-5">
        <div className="bg-white border border-[#E5E2DC] rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs font-medium text-[#68645E]">
                {farm.settings.location} · Халал сойыс · Делдалсыз баға
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.12] tracking-tight text-[#161A1D] text-balance">
                Өз қожалығымыздың балғын сиыр еті
              </h1>
              <p className="text-sm sm:text-base text-[#43474B] leading-relaxed max-w-xl">
                Жайылымда өсіп, табиғи жеммен бордақыланған ақбас сиыр мен бұқа еті.
                Таңертең сойылып, сол күні қалауыңызша бөлшектеліп жеткізіледі.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#meat-catalog"
                className="min-h-[48px] px-6 inline-flex items-center justify-center rounded-xl bg-[#1D5E3A] text-white text-sm font-semibold hover:bg-[#16492D] transition-colors whitespace-nowrap shrink-0"
              >
                Ет таңдау
              </a>
              <a
                href={`tel:${farm.settings.phone.replace(/\s+/g, '')}`}
                className="min-h-[48px] px-5 inline-flex items-center gap-2 rounded-xl border border-[#D7D3CA] bg-[#F8F7F4] text-sm font-medium text-[#161A1D] hover:bg-[#EFECE6] transition-colors whitespace-nowrap shrink-0"
              >
                <Phone className="w-4 h-4 text-[#1D5E3A]" />
                <span className="font-mono-num">{farm.settings.phone}</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 min-h-[220px] sm:min-h-[280px] lg:min-h-[360px] bg-[#EFECE6]">
            <ResilientImage
              src="/src/assets/images/hero_steppe_cattle_1796379428282.jpg"
              alt="Жайылымдағы сиырлар мен бұқалар"
              fallbackLabel="Ақдала шаруа қожалығының жайылымы"
              className="w-full h-full lg:h-full object-cover aspect-[16/9] lg:aspect-auto"
            />
          </div>
        </div>

        {/* Full-width 4-column KPI strip below hero */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white border border-[#E5E2DC] rounded-2xl px-4 py-4">
            <p className="text-xs text-[#68645E]">Табындағы мал</p>
            <p className="text-2xl font-bold font-mono-num text-[#161A1D] mt-1">
              {totalCattle} бас
            </p>
          </div>
          <div className="bg-white border border-[#E5E2DC] rounded-2xl px-4 py-4">
            <p className="text-xs text-[#68645E]">Бордақы бұқалар</p>
            <p className="text-2xl font-bold font-mono-num text-[#161A1D] mt-1">
              {bullsCount} бас
            </p>
          </div>
          <div className="bg-white border border-[#E5E2DC] rounded-2xl px-4 py-4">
            <p className="text-xs text-[#68645E]">Қоймадағы балғын ет</p>
            <p className="text-2xl font-bold font-mono-num text-[#1D5E3A] mt-1">
              {totalMeatKg} кг
            </p>
          </div>
          <div className="bg-white border border-[#E5E2DC] rounded-2xl px-4 py-4">
            <p className="text-xs text-[#68645E]">Тегін жеткізу</p>
            <p className="text-2xl font-bold font-mono-num text-[#161A1D] mt-1">
              {formatKzt(farm.settings.freeDeliveryThresholdKzt)}+
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Meat Catalog & Ordering */}
      <section id="meat-catalog" className="space-y-5 scroll-mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#161A1D]">
              Бүгінгі ет сөресі
            </h2>
            <p className="text-sm text-[#68645E] mt-1">
              Қажетті бөлікті және салмақты таңдап тапсырыс беріңіз
            </p>
          </div>

          <div
            className="flex items-center gap-1 p-1 bg-[#EFECE6] rounded-xl overflow-x-auto max-w-full"
            role="tablist"
            aria-label="Ет түрлері"
          >
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selectedCategory === tab.id}
                onClick={() => setSelectedCategory(tab.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === tab.id
                    ? 'bg-white text-[#161A1D] shadow-xs'
                    : 'text-[#68645E] hover:text-[#161A1D]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {visibleProducts.length === 0 ? (
          <div className="bg-white border border-[#E5E2DC] rounded-2xl p-10 text-center text-sm text-[#68645E]">
            Бұл санатта әзірге өнім жоқ.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleProducts.map((product) => {
              const qty = getQty(product);
              const inCart = getCartQty(product.id);
              const isOut = !product.available || product.stockQty <= 0;
              const isJustAdded = justAddedId === product.id;

              return (
                <article
                  key={product.id}
                  className="bg-white border border-[#E5E2DC] rounded-2xl overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <div className="aspect-[4/3] bg-[#EFECE6] overflow-hidden">
                    <ResilientImage
                      src={product.imageUrl}
                      alt={product.name}
                      fallbackLabel={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-xs text-[#68645E]">
                        <span>{product.categoryLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{product.unitLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-mono-num ${
                            isOut ? 'text-[#9B2C2C] font-medium' : 'text-[#1D5E3A] font-medium'
                          }`}
                        >
                          {isOut ? 'Қалмады' : `Бар: ${product.stockQty}`}
                        </span>
                      </div>

                      <h3 className="text-base font-semibold text-[#161A1D] leading-snug">
                        {product.name}
                      </h3>

                      <p className="text-xs sm:text-sm text-[#5B5750] leading-relaxed line-clamp-2">
                        {product.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#EFECE6] space-y-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-lg font-bold font-mono-num text-[#161A1D]">
                          {formatKzt(product.priceKzt)}
                        </span>
                        {inCart > 0 && (
                          <button
                            type="button"
                            onClick={onOpenCart}
                            className="text-xs font-semibold text-[#1D5E3A] hover:underline whitespace-nowrap"
                          >
                            Себетте: {inCart}
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex items-center border border-[#D7D3CA] rounded-xl bg-[#F8F7F4]">
                          <button
                            type="button"
                            onClick={() => stepQty(product, -1)}
                            disabled={isOut || qty <= 1}
                            aria-label="Санын азайту"
                            className="min-h-[44px] min-w-[40px] flex items-center justify-center text-[#161A1D] disabled:opacity-35"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-sm font-mono-num font-semibold">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => stepQty(product, 1)}
                            disabled={isOut || qty >= product.stockQty}
                            aria-label="Санын көбейту"
                            className="min-h-[44px] min-w-[40px] flex items-center justify-center text-[#161A1D] disabled:opacity-35"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={isOut}
                          onClick={() => handleAdd(product)}
                          className={`flex-1 min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                            isOut
                              ? 'bg-[#EFECE6] text-[#8A857E] cursor-not-allowed'
                              : isJustAdded
                                ? 'bg-[#15452A] text-white'
                                : 'bg-[#1D5E3A] text-white hover:bg-[#16492D]'
                          }`}
                        >
                          {isJustAdded ? (
                            <>
                              <Check className="w-4 h-4" />
                              <span>Қосылды</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-4 h-4" />
                              <span>{isOut ? 'Таусылды' : 'Себетке'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: Farm Standards */}
      <section className="bg-white border border-[#E5E2DC] rounded-3xl p-6 sm:p-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
          <div className="space-y-1.5">
            <p className="text-xs font-mono-num text-[#68645E]">01. Табиғи өсіру</p>
            <h3 className="text-base font-semibold text-[#161A1D]">Таза жайылым мен жем</h3>
            <p className="text-sm text-[#5B5750] leading-relaxed">
              Мал басы көктемнен күзге дейін тау бөктеріндегі шүйгін жайылымда жайылады, қыста табиғи арпа-сұлымен бордақыланады.
            </p>
          </div>
          <div className="space-y-1.5 border-t md:border-t-0 md:border-l border-[#EFECE6] pt-5 md:pt-0 md:pl-8">
            <p className="text-xs font-mono-num text-[#68645E]">02. Халал талаптары</p>
            <h3 className="text-base font-semibold text-[#161A1D]">Ветеринарлық бақылау</h3>
            <p className="text-sm text-[#5B5750] leading-relaxed">
              Әр малдың сырға нөмірі мен екпе тарихы тіркелген. Сойыс толығымен шариғат және тазалық талаптарына сай жүргізіледі.
            </p>
          </div>
          <div className="space-y-1.5 border-t md:border-t-0 md:border-l border-[#EFECE6] pt-5 md:pt-0 md:pl-8">
            <p className="text-xs font-mono-num text-[#68645E]">03. Жылдам жеткізу</p>
            <h3 className="text-base font-semibold text-[#161A1D]">Тоңазытқышсыз балғын күйде</h3>
            <p className="text-sm text-[#5B5750] leading-relaxed">
              Мұздатылмаған жаңа ет арнайы термоқаптамада жеткізіледі. {formatKzt(farm.settings.freeDeliveryThresholdKzt)}-ден асса жеткізу тегін.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
