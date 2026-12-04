import { useState } from 'react';
import { History, Minus, Plus, Search, Trash2, X } from 'lucide-react';
import type {
  AnimalRecord,
  AnimalStatus,
  FarmDatabase,
  LivestockCategory,
} from '../types';
import {
  formatDateTime,
  getAnimalStatusLabel,
  getLivestockLabel,
} from '../utils/format';

interface LivestockViewProps {
  farm: FarmDatabase;
  onAdjustCount: (payload: {
    category: LivestockCategory;
    delta: number;
    reason: string;
    addMeatProductId?: string;
    addMeatKg?: number;
  }) => Promise<void>;
  onAddAnimal: (payload: {
    tagNumber: string;
    category: LivestockCategory;
    breed: string;
    ageMonths: number;
    weightKg: number;
    status: AnimalStatus;
    note: string;
    incrementGroup: boolean;
  }) => Promise<void>;
  onUpdateAnimalStatus: (id: string, status: AnimalStatus) => Promise<void>;
  onDeleteAnimal: (id: string, decrementGroup: boolean) => Promise<void>;
}

const CATEGORY_FILTERS: Array<{ id: 'all' | LivestockCategory; label: string }> = [
  { id: 'all', label: 'Барлығы' },
  { id: 'cow', label: 'Сиырлар' },
  { id: 'bull', label: 'Бұқалар' },
  { id: 'calf', label: 'Бұзаулар' },
  { id: 'heifer', label: 'Құнажындар' },
];

const ANIMAL_STATUSES: AnimalStatus[] = [
  'pasture',
  'fattening',
  'milking',
  'ready_for_meat',
];

export function LivestockView({
  farm,
  onAdjustCount,
  onAddAnimal,
  onUpdateAnimalStatus,
  onDeleteAnimal,
}: LivestockViewProps) {
  const [busyGroup, setBusyGroup] = useState<LivestockCategory | null>(null);
  const [filterCat, setFilterCat] = useState<'all' | LivestockCategory>('all');
  const [searchTag, setSearchTag] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Custom adjust sheet state
  const [adjustTarget, setAdjustTarget] = useState<LivestockCategory | null>(null);
  const [adjustDirection, setAdjustDirection] = useState<1 | -1>(1);
  const [adjustAmount, setAdjustAmount] = useState('1');
  const [adjustReason, setAdjustReason] = useState('');
  const [convertToMeat, setConvertToMeat] = useState(false);
  const [meatProductId, setMeatProductId] = useState(farm.products[0]?.id ?? '');
  const [meatKg, setMeatKg] = useState('180');
  const [submittingAdjust, setSubmittingAdjust] = useState(false);

  // Add animal modal state
  const [showAddAnimal, setShowAddAnimal] = useState(false);
  const [tagNumber, setTagNumber] = useState('KZ-');
  const [newCategory, setNewCategory] = useState<LivestockCategory>('bull');
  const [newBreed, setNewBreed] = useState('Қазақтың ақбас тұқымы');
  const [newAge, setNewAge] = useState('18');
  const [newWeight, setNewWeight] = useState('480');
  const [newStatus, setNewStatus] = useState<AnimalStatus>('fattening');
  const [newNote, setNewNote] = useState('');
  const [incrementGroup, setIncrementGroup] = useState(true);
  const [submittingAnimal, setSubmittingAnimal] = useState(false);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<AnimalRecord | null>(null);
  const [deleteWithDecrement, setDeleteWithDecrement] = useState(true);

  const totalHeadcount = farm.groups.reduce((sum, g) => sum + g.count, 0);
  const cowsCount = farm.groups.find((g) => g.id === 'cow')?.count ?? 0;
  const bullsCount = farm.groups.find((g) => g.id === 'bull')?.count ?? 0;
  const youngCount = totalHeadcount - cowsCount - bullsCount;

  const filteredAnimals = farm.animals.filter((animal) => {
    if (filterCat !== 'all' && animal.category !== filterCat) return false;
    if (searchTag.trim()) {
      const q = searchTag.trim().toLowerCase();
      return (
        animal.tagNumber.toLowerCase().includes(q) ||
        animal.breed.toLowerCase().includes(q) ||
        animal.note.toLowerCase().includes(q)
      );
    }
    return true;
  });

  async function handleQuickStep(category: LivestockCategory, delta: 1 | -1) {
    setErrorMsg('');
    setBusyGroup(category);
    try {
      await onAdjustCount({
        category,
        delta,
        reason: delta > 0 ? 'Жылдам қосу (+1)' : 'Жылдам азайту (-1)',
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Қате орын алды.');
    } finally {
      setBusyGroup(null);
    }
  }

  function openAdjustSheet(category: LivestockCategory, defaultDir: 1 | -1) {
    setAdjustTarget(category);
    setAdjustDirection(defaultDir);
    setAdjustAmount('1');
    setAdjustReason(defaultDir > 0 ? 'Жаңа төл / Сатып алынды' : 'Сойылды (етке)');
    setConvertToMeat(false);
    setMeatProductId(farm.products[0]?.id ?? '');
    setMeatKg('180');
  }

  async function handleCustomAdjustSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!adjustTarget) return;
    const num = Math.max(1, Math.round(Number(adjustAmount) || 1));
    setSubmittingAdjust(true);
    setErrorMsg('');
    try {
      await onAdjustCount({
        category: adjustTarget,
        delta: adjustDirection * num,
        reason: adjustReason.trim() || (adjustDirection > 0 ? 'Табынға қосылды' : 'Шығарылды'),
        addMeatProductId:
          adjustDirection < 0 && convertToMeat ? meatProductId : undefined,
        addMeatKg:
          adjustDirection < 0 && convertToMeat ? Math.max(1, Number(meatKg) || 0) : undefined,
      });
      setAdjustTarget(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Өзгерту сәтсіз аяқталды.');
    } finally {
      setSubmittingAdjust(false);
    }
  }

  async function handleAddAnimalSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingAnimal(true);
    setErrorMsg('');
    try {
      await onAddAnimal({
        tagNumber,
        category: newCategory,
        breed: newBreed,
        ageMonths: Number(newAge) || 12,
        weightKg: Number(newWeight) || 350,
        status: newStatus,
        note: newNote,
        incrementGroup,
      });
      setShowAddAnimal(false);
      setTagNumber('KZ-');
      setNewNote('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Мал қосу мүмкін болмады.');
    } finally {
      setSubmittingAnimal(false);
    }
  }

  return (
    <div className="space-y-8 pb-8">
      {/* Header & Summary KPIs */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#161A1D]">
              Мал басын бақылау
            </h1>
            <p className="text-sm text-[#68645E] mt-1">
              Сиырлар, бұқалар және жас төлдердің нақты санын +1 / -1 арқылы жылдам жаңартыңыз
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddAnimal(true)}
            className="min-h-[46px] px-5 rounded-xl bg-[#1D5E3A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#16492D] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Сырға нөмірімен тіркеу</span>
          </button>
        </div>

        {errorMsg && (
          <div className="bg-[#FDF2F2] border border-[#F3CACA] text-[#9B2C2C] text-sm rounded-xl px-4 py-3">
            {errorMsg}
          </div>
        )}

        {/* 4 Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white border border-[#E5E2DC] rounded-2xl p-4">
            <p className="text-xs text-[#68645E]">Барлық мал басы</p>
            <p className="text-3xl font-bold font-mono-num text-[#161A1D] mt-1">
              {totalHeadcount}
            </p>
          </div>
          <div className="bg-white border border-[#E5E2DC] rounded-2xl p-4">
            <p className="text-xs text-[#68645E]">Сиырлар</p>
            <p className="text-3xl font-bold font-mono-num text-[#161A1D] mt-1">
              {cowsCount}
            </p>
          </div>
          <div className="bg-white border border-[#E5E2DC] rounded-2xl p-4">
            <p className="text-xs text-[#68645E]">Бұқалар</p>
            <p className="text-3xl font-bold font-mono-num text-[#1D5E3A] mt-1">
              {bullsCount}
            </p>
          </div>
          <div className="bg-white border border-[#E5E2DC] rounded-2xl p-4">
            <p className="text-xs text-[#68645E]">Бұзау және құнажын</p>
            <p className="text-3xl font-bold font-mono-num text-[#161A1D] mt-1">
              {youngCount}
            </p>
          </div>
        </div>
      </section>

      {/* Quick Thumb-Zone Counter Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {farm.groups.map((group) => {
          const isBusy = busyGroup === group.id;
          return (
            <div
              key={group.id}
              className="bg-white border border-[#E5E2DC] rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-[#68645E]">
                    {group.breedNote} · Орташа {group.avgWeightKg} кг
                  </p>
                  <h2 className="text-xl font-bold text-[#161A1D]">{group.label}</h2>
                  <p className="text-xs text-[#68645E]">{group.subtitle}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-4xl font-bold font-mono-num text-[#161A1D]">
                    {group.count}
                  </span>
                  <p className="text-xs text-[#68645E]">бас</p>
                </div>
              </div>

              <div className="pt-3 border-t border-[#EFECE6] flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={isBusy || group.count <= 0}
                  onClick={() => handleQuickStep(group.id, -1)}
                  className="min-h-[48px] flex-1 rounded-xl border border-[#D7D3CA] bg-[#F8F7F4] text-[#161A1D] font-semibold text-sm inline-flex items-center justify-center gap-1.5 hover:bg-[#EFECE6] active:scale-[0.98] transition-all disabled:opacity-40"
                >
                  <Minus className="w-4 h-4" />
                  <span className="font-mono-num">1</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleQuickStep(group.id, 1)}
                  className="min-h-[48px] flex-1 rounded-xl bg-[#1D5E3A] text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5 hover:bg-[#16492D] active:scale-[0.98] transition-all disabled:opacity-60"
                >
                  <Plus className="w-4 h-4" />
                  <span className="font-mono-num">1</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAdjustSheet(group.id, -1)}
                  className="min-h-[48px] px-3.5 rounded-xl border border-[#D7D3CA] bg-white text-xs font-semibold text-[#43474B] hover:bg-[#F8F7F4] whitespace-nowrap"
                >
                  Себеппен
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Individual Cattle Registry & Logs Split on Desktop */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Individual Registry */}
        <div className="lg:col-span-8 bg-white border border-[#E5E2DC] rounded-2xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#E5E2DC] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#161A1D]">
                Сырға нөмірімен тізім ({filteredAnimals.length})
              </h2>
              <div className="relative w-full sm:w-56">
                <Search className="w-4 h-4 text-[#68645E] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTag}
                  onChange={(e) => setSearchTag(e.target.value)}
                  placeholder="KZ-0401 немесе тұқым..."
                  className="w-full min-h-[40px] pl-9 pr-3 rounded-lg border border-[#D7D3CA] bg-[#F8F7F4] text-xs text-[#161A1D] focus:outline-none focus:bg-white focus:border-[#1D5E3A]"
                />
              </div>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#EFECE6] rounded-xl overflow-x-auto">
              {CATEGORY_FILTERS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterCat(tab.id)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    filterCat === tab.id
                      ? 'bg-white text-[#161A1D] shadow-xs'
                      : 'text-[#68645E] hover:text-[#161A1D]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredAnimals.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#68645E]">
              Сәйкес мал жазбасы табылмады.
            </div>
          ) : (
            <div className="divide-y divide-[#EFECE6]">
              {filteredAnimals.map((animal) => (
                <div
                  key={animal.id}
                  className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#68645E]">
                      <span className="font-mono-num font-bold text-sm text-[#161A1D]">
                        {animal.tagNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{getLivestockLabel(animal.category)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{animal.breed}</span>
                    </div>
                    <p className="text-xs text-[#5B5750] font-mono-num">
                      Жасы: {animal.ageMonths} ай · Салмағы: {animal.weightKg} кг
                    </p>
                    {animal.note && (
                      <p className="text-xs text-[#68645E] truncate max-w-lg">{animal.note}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label={`${animal.tagNumber} күйі`}
                      value={animal.status}
                      onChange={(e) =>
                        onUpdateAnimalStatus(animal.id, e.target.value as AnimalStatus)
                      }
                      className="min-h-[40px] px-2.5 rounded-lg border border-[#D7D3CA] bg-[#F8F7F4] text-xs font-medium text-[#161A1D] focus:outline-none focus:border-[#1D5E3A]"
                    >
                      {ANIMAL_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {getAnimalStatusLabel(st)}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        setDeleteTarget(animal);
                        setDeleteWithDecrement(true);
                      }}
                      aria-label={`${animal.tagNumber} өшіру`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E5E2DC] text-[#68645E] hover:text-[#9B2C2C] hover:border-[#F3CACA]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Herd Movement Log */}
        <div className="lg:col-span-4 bg-white border border-[#E5E2DC] rounded-2xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#E5E2DC] flex items-center gap-2">
            <History className="w-4 h-4 text-[#68645E]" />
            <h2 className="text-base font-bold text-[#161A1D]">Соңғы өзгерістер</h2>
          </div>

          <div className="divide-y divide-[#EFECE6] max-h-[420px] overflow-y-auto">
            {farm.logs.slice(0, 12).map((log) => (
              <div key={log.id} className="px-4 py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#161A1D]">
                    {getLivestockLabel(log.category)}
                  </p>
                  <p className="text-xs text-[#68645E] mt-0.5 leading-snug">{log.reason}</p>
                  <p className="text-[11px] text-[#8A857E] font-mono-num mt-1">
                    {formatDateTime(log.createdAt)}
                  </p>
                </div>
                <span
                  className={`font-mono-num text-sm font-bold shrink-0 ${
                    log.delta > 0 ? 'text-[#1D5E3A]' : 'text-[#9B2C2C]'
                  }`}
                >
                  {log.delta > 0 ? `+${log.delta}` : log.delta}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Adjust Count with Reason Modal */}
      {adjustTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5E2DC]">
              <h3 className="text-base font-bold text-[#161A1D]">
                {getLivestockLabel(adjustTarget)} санын өзгерту
              </h3>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#68645E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCustomAdjustSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFECE6] rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setAdjustDirection(1);
                    setAdjustReason('Жаңа төл / Сатып алынды');
                    setConvertToMeat(false);
                  }}
                  className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors ${
                    adjustDirection === 1
                      ? 'bg-white text-[#1D5E3A] shadow-xs'
                      : 'text-[#68645E]'
                  }`}
                >
                  + Қосу (Кіріс)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdjustDirection(-1);
                    setAdjustReason('Сойылды (етке)');
                  }}
                  className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors ${
                    adjustDirection === -1
                      ? 'bg-white text-[#9B2C2C] shadow-xs'
                      : 'text-[#68645E]'
                  }`}
                >
                  − Азайту (Шығыс)
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#68645E] mb-1">
                  Бас саны
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  required
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D7D3CA] font-mono-num text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#68645E] mb-1">
                  Себебі
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {(adjustDirection === 1
                    ? ['Жаңа төл туылды', 'Сатып алынды', 'Қайта есептеу']
                    : ['Сойылды (етке)', 'Тірідей сатылды', 'Басқа себеп']
                  ).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAdjustReason(preset)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs border transition-colors ${
                        adjustReason === preset
                          ? 'border-[#1D5E3A] bg-[#EEF7F2] text-[#1D5E3A] font-medium'
                          : 'border-[#E5E2DC] bg-[#F8F7F4] text-[#5B5750]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="Қысқаша түсініктеме"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D7D3CA] text-sm"
                />
              </div>

              {adjustDirection === -1 && farm.products.length > 0 && (
                <div className="border-t border-[#EFECE6] pt-3 space-y-3">
                  <label className="flex items-center gap-2.5 text-sm font-medium text-[#161A1D] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={convertToMeat}
                      onChange={(e) => setConvertToMeat(e.target.checked)}
                      className="w-4 h-4 accent-[#1D5E3A]"
                    />
                    <span>Ет дүкенінің қоймасына салмақ қосу</span>
                  </label>

                  {convertToMeat && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <select
                        value={meatProductId}
                        onChange={(e) => setMeatProductId(e.target.value)}
                        className="min-h-[42px] px-3 rounded-xl border border-[#D7D3CA] text-xs bg-[#F8F7F4]"
                      >
                        {farm.products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={1}
                        value={meatKg}
                        onChange={(e) => setMeatKg(e.target.value)}
                        placeholder="Қосылатын кг"
                        className="min-h-[42px] px-3 rounded-xl border border-[#D7D3CA] font-mono-num text-sm"
                      />
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={submittingAdjust}
                className="w-full min-h-[48px] rounded-xl bg-[#1D5E3A] text-white font-semibold text-sm hover:bg-[#16492D] disabled:opacity-60"
              >
                {submittingAdjust ? 'Сақталуда...' : 'Сақтау'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Individual Animal Modal */}
      {showAddAnimal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5E2DC]">
              <h3 className="text-base font-bold text-[#161A1D]">Жаңа малды тіркеу</h3>
              <button
                type="button"
                onClick={() => setShowAddAnimal(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#68645E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddAnimalSubmit} className="p-5 space-y-3.5 overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#68645E] mb-1">
                    Сырға нөмірі
                  </label>
                  <input
                    type="text"
                    required
                    value={tagNumber}
                    onChange={(e) => setTagNumber(e.target.value)}
                    placeholder="KZ-0450"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#D7D3CA] font-mono-num text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#68645E] mb-1">
                    Санаты
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as LivestockCategory)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#D7D3CA] text-sm bg-white"
                  >
                    <option value="cow">Сиыр</option>
                    <option value="bull">Бұқа</option>
                    <option value="calf">Бұзау</option>
                    <option value="heifer">Құнажын</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#68645E] mb-1">
                  Тұқымы
                </label>
                <input
                  type="text"
                  value={newBreed}
                  onChange={(e) => setNewBreed(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D7D3CA] text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#68645E] mb-1">
                    Жасы (ай)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={newAge}
                    onChange={(e) => setNewAge(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#D7D3CA] font-mono-num text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#68645E] mb-1">
                    Салмағы (кг)
                  </label>
                  <input
                    type="number"
                    min={20}
                    value={newWeight}
                    onChange={(e) => setNewWeight(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#D7D3CA] font-mono-num text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#68645E] mb-1">
                  Қазіргі күйі
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as AnimalStatus)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D7D3CA] text-sm bg-white"
                >
                  {ANIMAL_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {getAnimalStatusLabel(st)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#68645E] mb-1">
                  Ескерту
                </label>
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Екпе, бордақы немесе төл туралы белгі"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#D7D3CA] text-sm"
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm text-[#161A1D] pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={incrementGroup}
                  onChange={(e) => setIncrementGroup(e.target.checked)}
                  className="w-4 h-4 accent-[#1D5E3A]"
                />
                <span>Жалпы санат есептегішіне +1 қосу</span>
              </label>

              <button
                type="submit"
                disabled={submittingAnimal}
                className="w-full min-h-[48px] rounded-xl bg-[#1D5E3A] text-white font-semibold text-sm hover:bg-[#16492D] disabled:opacity-60"
              >
                {submittingAnimal ? 'Тіркелуде...' : 'Тіркеу'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Delete Animal Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-sm bg-white rounded-t-3xl sm:rounded-2xl p-5 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-[#161A1D]">
              {deleteTarget.tagNumber} жазбасын өшіру
            </h3>
            <p className="text-sm text-[#5B5750]">
              Бұл малды тізімнен алып тастағыңыз келе ме?
            </p>
            <label className="flex items-center gap-2.5 text-sm text-[#161A1D] cursor-pointer">
              <input
                type="checkbox"
                checked={deleteWithDecrement}
                onChange={(e) => setDeleteWithDecrement(e.target.checked)}
                className="w-4 h-4 accent-[#1D5E3A]"
              />
              <span>
                {getLivestockLabel(deleteTarget.category)} санынан −1 шегеру
              </span>
            </label>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-[#D7D3CA] text-sm font-medium text-[#161A1D]"
              >
                Болдырмау
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = deleteTarget;
                  setDeleteTarget(null);
                  await onDeleteAnimal(target.id, deleteWithDecrement);
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-[#9B2C2C] text-white text-sm font-semibold"
              >
                Өшіру
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
