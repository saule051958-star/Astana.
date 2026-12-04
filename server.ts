import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import type {
  AnimalRecord,
  AnimalStatus,
  CustomerOrder,
  DeliveryMethod,
  FarmDatabase,
  LivestockCategory,
  MeatCategory,
  MeatProduct,
  OrderItem,
  OrderStatus,
  PaymentMethod,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'farm-db.json');

function createSeedDatabase(): FarmDatabase {
  const now = new Date().toISOString();
  const earlier = new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString();
  const yesterday = new Date(Date.now() - 1000 * 60 * 60 * 28).toISOString();

  return {
    settings: {
      farmName: 'Ақдала',
      location: 'Алматы облысы, Жамбыл ауданы',
      phone: '+7 707 482 19 30',
      freeDeliveryThresholdKzt: 25000,
      deliveryFeeKzt: 1500,
      ownerPin: '',
    },
    groups: [
      {
        id: 'cow',
        label: 'Сиырлар',
        subtitle: 'Аналық және сауын сиырлар',
        count: 24,
        avgWeightKg: 485,
        breedNote: 'Қазақтың ақбас сиыры',
      },
      {
        id: 'bull',
        label: 'Бұқалар',
        subtitle: 'Бордақыдағы және аталық бұқалар',
        count: 18,
        avgWeightKg: 540,
        breedNote: 'Ақбас және Ангус',
      },
      {
        id: 'calf',
        label: 'Бұзаулар',
        subtitle: 'Биылғы жас төлдер',
        count: 11,
        avgWeightKg: 145,
        breedNote: 'Енесінің бауырында',
      },
      {
        id: 'heifer',
        label: 'Құнажындар',
        subtitle: '1–2 жасар жас мал',
        count: 7,
        avgWeightKg: 340,
        breedNote: 'Табын толықтыру',
      },
    ],
    animals: [
      {
        id: 'anm_1',
        tagNumber: 'KZ-0401',
        category: 'bull',
        breed: 'Ангус',
        ageMonths: 22,
        weightKg: 590,
        status: 'ready_for_meat',
        note: 'Бордақылау кезеңі аяқталды, ет сапасы жоғары',
        createdAt: yesterday,
      },
      {
        id: 'anm_2',
        tagNumber: 'KZ-0408',
        category: 'bull',
        breed: 'Қазақтың ақбас тұқымы',
        ageMonths: 19,
        weightKg: 535,
        status: 'fattening',
        note: 'Құнарлы жемде, тәуліктік салмақ қосуы жақсы',
        createdAt: yesterday,
      },
      {
        id: 'anm_3',
        tagNumber: 'KZ-0215',
        category: 'cow',
        breed: 'Қазақтың ақбас тұқымы',
        ageMonths: 46,
        weightKg: 495,
        status: 'pasture',
        note: 'Көктемгі төлдеуден кейін жайылымда',
        createdAt: yesterday,
      },
      {
        id: 'anm_4',
        tagNumber: 'KZ-0219',
        category: 'cow',
        breed: 'Симментал',
        ageMonths: 38,
        weightKg: 510,
        status: 'milking',
        note: 'Сүттілігі жоғары, денсаулығы қалыпты',
        createdAt: earlier,
      },
      {
        id: 'anm_5',
        tagNumber: 'KZ-0512',
        category: 'calf',
        breed: 'Ақбас будан',
        ageMonths: 5,
        weightKg: 155,
        status: 'pasture',
        note: 'Екпесі уақытылы салынған',
        createdAt: earlier,
      },
    ],
    logs: [
      {
        id: 'log_1',
        category: 'bull',
        delta: 2,
        reason: 'Көрші шаруашылықтан бордақыға алынды',
        createdAt: yesterday,
      },
      {
        id: 'log_2',
        category: 'calf',
        delta: 1,
        reason: 'Жаңа төл (сиыр KZ-0215)',
        createdAt: earlier,
      },
      {
        id: 'log_3',
        category: 'bull',
        delta: -1,
        reason: 'Сойылды · балғын ет дүкенге түсті',
        createdAt: now,
      },
    ],
    products: [
      {
        id: 'meat_ribeye',
        name: 'Сүбе және Рибай (Мәрмәр ет)',
        category: 'tender',
        categoryLabel: 'Жұмсақ ет',
        unitLabel: '1 кг',
        priceKzt: 4600,
        stockQty: 42,
        imageUrl: '/src/assets/images/meat_ribeye_marbled_1796379428491.jpg',
        description: 'Сүйексіз таңдаулы жұмсақ кесек. Стейк, қуырдақ және бефстроганов үшін өте қолайлы.',
        available: true,
      },
      {
        id: 'meat_spine',
        name: 'Жая және Омыртқа (Асыл ет)',
        category: 'bone_in',
        categoryLabel: 'Сүйекті ет',
        unitLabel: '1 кг',
        priceKzt: 3800,
        stockQty: 65,
        imageUrl: '/src/assets/images/meat_whole_box_1796379429651.jpg',
        description: 'Ет тағамдары мен қонақасыға арналған сүйекті таңдаулы бөлік. Жас бұқаның балғын еті.',
        available: true,
      },
      {
        id: 'meat_brisket',
        name: 'Төс және Қабырға (Сорпалық)',
        category: 'bone_in',
        categoryLabel: 'Сүйекті ет',
        unitLabel: '1 кг',
        priceKzt: 3400,
        stockQty: 58,
        imageUrl: '/src/assets/images/meat_brisket_stew_1796379428626.jpg',
        description: 'Қою сорпа, палау және бұқтыруға арналған майлылығы теңдестірілген төс пен қабырға.',
        available: true,
      },
      {
        id: 'meat_mince',
        name: 'Таза тартылған ет (Фарш)',
        category: 'ground',
        categoryLabel: 'Дайын өнім',
        unitLabel: '1 кг',
        priceKzt: 3600,
        stockQty: 30,
        imageUrl: '/src/assets/images/meat_minced_beef_1796379428636.jpg',
        description: 'Тапсырыс күні таңертең таза сан етінен тартылады. Мәнті, тұшпара және котлетке дайын.',
        available: true,
      },
      {
        id: 'meat_family_box',
        name: '«Отбасылық» ет жинағы (15 кг)',
        category: 'packages',
        categoryLabel: 'Жинақтар',
        unitLabel: '15 кг жинақ',
        priceKzt: 52500,
        stockQty: 8,
        imageUrl: '/src/assets/images/meat_whole_box_1796379429651.jpg',
        description: '5 кг жұмсақ ет, 6 кг сүйекті ет, 2 кг қабырға, 2 кг тартылған ет. Вакуумды қаптамада.',
        available: true,
      },
      {
        id: 'meat_quarter_bull',
        name: 'Бұқа еті — 1 жілік (шамамен 45 кг)',
        category: 'packages',
        categoryLabel: 'Жинақтар',
        unitLabel: '1 жілік (~45 кг)',
        priceKzt: 144000,
        stockQty: 4,
        imageUrl: '/src/assets/images/meat_brisket_stew_1796379428626.jpg',
        description: 'Қожалықта сойылған бордақы бұқаның ширек бөлігі (3 200 ₸/кг). Қалауыңызша бөлшектеп береміз.',
        available: true,
      },
    ],
    orders: [
      {
        id: 'ord_seed_1',
        orderCode: 'AD-1024',
        customerName: 'Нұрлан Сәрсенов',
        customerPhone: '+7 777 312 45 90',
        deliveryMethod: 'delivery',
        address: 'Алматы қ., Ақсай-4 ықшамауданы, 18-үй, 42-пәтер',
        paymentMethod: 'kaspi',
        note: 'Омыртқаны қазанға сиятындай орташа бөлшектеп берсеңіздер',
        items: [
          {
            productId: 'meat_spine',
            name: 'Жая және Омыртқа (Асыл ет)',
            unitLabel: '1 кг',
            quantity: 6,
            priceKzt: 3800,
            lineTotalKzt: 22800,
          },
          {
            productId: 'meat_mince',
            name: 'Таза тартылған ет (Фарш)',
            unitLabel: '1 кг',
            quantity: 2,
            priceKzt: 3600,
            lineTotalKzt: 7200,
          },
        ],
        subtotalKzt: 30000,
        deliveryFeeKzt: 0,
        totalKzt: 30000,
        status: 'preparing',
        createdAt: earlier,
        updatedAt: now,
      },
      {
        id: 'ord_seed_2',
        orderCode: 'AD-1025',
        customerName: 'Әйгерім Төлеуова',
        customerPhone: '+7 701 890 12 34',
        deliveryMethod: 'pickup',
        address: 'Қожалықтан алып кету',
        paymentMethod: 'cash',
        note: 'Кешкі сағат 17:00-де келіп алып кетеміз',
        items: [
          {
            productId: 'meat_ribeye',
            name: 'Сүбе және Рибай (Мәрмәр ет)',
            unitLabel: '1 кг',
            quantity: 3,
            priceKzt: 4600,
            lineTotalKzt: 13800,
          },
        ],
        subtotalKzt: 13800,
        deliveryFeeKzt: 0,
        totalKzt: 13800,
        status: 'new',
        createdAt: now,
        updatedAt: now,
      },
    ],
  };
}

function ensureDbFile(): FarmDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedDatabase();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as FarmDatabase;
    if (!parsed.groups || !parsed.products || !parsed.orders || !parsed.settings) {
      throw new Error('Malformed JSON DB');
    }
    return parsed;
  } catch {
    const seed = createSeedDatabase();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
}

let dbCache: FarmDatabase = ensureDbFile();

function saveDb(nextDb: FarmDatabase): FarmDatabase {
  dbCache = nextDb;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(nextDb, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
  return dbCache;
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '');
}

const VALID_CATEGORIES: LivestockCategory[] = ['cow', 'bull', 'calf', 'heifer'];
const VALID_ANIMAL_STATUSES: AnimalStatus[] = ['pasture', 'fattening', 'milking', 'ready_for_meat'];
const VALID_MEAT_CATEGORIES: MeatCategory[] = ['tender', 'bone_in', 'ground', 'packages'];
const VALID_ORDER_STATUSES: OrderStatus[] = ['new', 'preparing', 'delivering', 'completed', 'cancelled'];

function getCategoryLabel(category: MeatCategory): string {
  switch (category) {
    case 'tender':
      return 'Жұмсақ ет';
    case 'bone_in':
      return 'Сүйекті ет';
    case 'ground':
      return 'Дайын өнім';
    case 'packages':
      return 'Жинақтар';
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Full farm state for dashboard & storefront
  app.get('/api/farm', (_req, res) => {
    res.json(dbCache);
  });

  // Adjust herd headcount (+1 / -1 or custom delta) with optional meat stock conversion
  app.post('/api/livestock/adjust', (req, res) => {
    const { category, delta, reason, addMeatProductId, addMeatKg } = req.body as {
      category?: LivestockCategory;
      delta?: number;
      reason?: string;
      addMeatProductId?: string;
      addMeatKg?: number;
    };

    if (!category || !VALID_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Мал санаты дұрыс көрсетілмеген.' });
      return;
    }
    if (typeof delta !== 'number' || !Number.isInteger(delta) || delta === 0 || Math.abs(delta) > 500) {
      res.status(400).json({ error: 'Өзгеріс саны бүтін сан болуы тиіс.' });
      return;
    }

    const groupIndex = dbCache.groups.findIndex((g) => g.id === category);
    if (groupIndex === -1) {
      res.status(404).json({ error: 'Мал тобы табылмады.' });
      return;
    }

    const currentCount = dbCache.groups[groupIndex].count;
    const nextCount = currentCount + delta;
    if (nextCount < 0) {
      res.status(400).json({ error: 'Мал саны 0-ден төмен бола алмайды.' });
      return;
    }

    const cleanReason =
      typeof reason === 'string' && reason.trim().length > 0
        ? reason.trim().slice(0, 140)
        : delta > 0
          ? 'Табынға қосылды'
          : 'Табыннан шығарылды';

    const updatedGroups = dbCache.groups.map((g, idx) =>
      idx === groupIndex ? { ...g, count: nextCount } : g
    );

    let updatedProducts = dbCache.products;
    if (typeof addMeatKg === 'number' && addMeatKg > 0 && addMeatProductId) {
      updatedProducts = dbCache.products.map((p) =>
        p.id === addMeatProductId
          ? {
              ...p,
              stockQty: p.stockQty + Math.round(addMeatKg),
              available: true,
            }
          : p
      );
    }

    const newLog = {
      id: makeId('log'),
      category,
      delta,
      reason: cleanReason,
      createdAt: new Date().toISOString(),
    };

    const nextDb = saveDb({
      ...dbCache,
      groups: updatedGroups,
      products: updatedProducts,
      logs: [newLog, ...dbCache.logs].slice(0, 80),
    });

    res.json(nextDb);
  });

  // Add individual animal record
  app.post('/api/livestock/animals', (req, res) => {
    const { tagNumber, category, breed, ageMonths, weightKg, status, note, incrementGroup } = req.body as {
      tagNumber?: string;
      category?: LivestockCategory;
      breed?: string;
      ageMonths?: number;
      weightKg?: number;
      status?: AnimalStatus;
      note?: string;
      incrementGroup?: boolean;
    };

    if (!tagNumber || tagNumber.trim().length === 0) {
      res.status(400).json({ error: 'Сырға нөмірін енгізіңіз.' });
      return;
    }
    if (!category || !VALID_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Мал түрін таңдаңыз.' });
      return;
    }

    const cleanStatus: AnimalStatus =
      status && VALID_ANIMAL_STATUSES.includes(status) ? status : 'pasture';

    const newAnimal: AnimalRecord = {
      id: makeId('anm'),
      tagNumber: tagNumber.trim().slice(0, 30),
      category,
      breed: (breed || 'Қазақтың ақбас тұқымы').trim().slice(0, 60),
      ageMonths: Math.max(1, Math.min(240, Number(ageMonths) || 12)),
      weightKg: Math.max(20, Math.min(1500, Number(weightKg) || 350)),
      status: cleanStatus,
      note: (note || '').trim().slice(0, 200),
      createdAt: new Date().toISOString(),
    };

    let updatedGroups = dbCache.groups;
    let updatedLogs = dbCache.logs;

    if (incrementGroup) {
      updatedGroups = dbCache.groups.map((g) =>
        g.id === category ? { ...g, count: g.count + 1 } : g
      );
      updatedLogs = [
        {
          id: makeId('log'),
          category,
          delta: 1,
          reason: `Тіркелді: ${newAnimal.tagNumber} (${newAnimal.breed})`,
          createdAt: new Date().toISOString(),
        },
        ...dbCache.logs,
      ].slice(0, 80);
    }

    const nextDb = saveDb({
      ...dbCache,
      groups: updatedGroups,
      animals: [newAnimal, ...dbCache.animals],
      logs: updatedLogs,
    });

    res.status(201).json(nextDb);
  });

  // Update individual animal record
  app.patch('/api/livestock/animals/:id', (req, res) => {
    const { id } = req.params;
    const { status, weightKg, note, ageMonths } = req.body as {
      status?: AnimalStatus;
      weightKg?: number;
      note?: string;
      ageMonths?: number;
    };

    const existing = dbCache.animals.find((a) => a.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Мал жазбасы табылмады.' });
      return;
    }

    const updatedAnimals = dbCache.animals.map((a) => {
      if (a.id !== id) return a;
      return {
        ...a,
        status: status && VALID_ANIMAL_STATUSES.includes(status) ? status : a.status,
        weightKg: typeof weightKg === 'number' && weightKg > 0 ? Math.min(1500, Math.round(weightKg)) : a.weightKg,
        ageMonths: typeof ageMonths === 'number' && ageMonths > 0 ? Math.min(240, Math.round(ageMonths)) : a.ageMonths,
        note: typeof note === 'string' ? note.trim().slice(0, 200) : a.note,
      };
    });

    const nextDb = saveDb({
      ...dbCache,
      animals: updatedAnimals,
    });
    res.json(nextDb);
  });

  // Delete individual animal record
  app.delete('/api/livestock/animals/:id', (req, res) => {
    const { id } = req.params;
    const decrementGroup = req.query.decrement === 'true';
    const reason = typeof req.query.reason === 'string' ? req.query.reason.trim() : '';

    const existing = dbCache.animals.find((a) => a.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Мал жазбасы табылмады.' });
      return;
    }

    const updatedAnimals = dbCache.animals.filter((a) => a.id !== id);
    let updatedGroups = dbCache.groups;
    let updatedLogs = dbCache.logs;

    if (decrementGroup) {
      updatedGroups = dbCache.groups.map((g) =>
        g.id === existing.category ? { ...g, count: Math.max(0, g.count - 1) } : g
      );
      updatedLogs = [
        {
          id: makeId('log'),
          category: existing.category,
          delta: -1,
          reason: reason || `Тізімнен шығарылды: ${existing.tagNumber}`,
          createdAt: new Date().toISOString(),
        },
        ...dbCache.logs,
      ].slice(0, 80);
    }

    const nextDb = saveDb({
      ...dbCache,
      groups: updatedGroups,
      animals: updatedAnimals,
      logs: updatedLogs,
    });

    res.json(nextDb);
  });

  // Add new meat product
  app.post('/api/products', (req, res) => {
    const { name, category, unitLabel, priceKzt, stockQty, description } = req.body as {
      name?: string;
      category?: MeatCategory;
      unitLabel?: string;
      priceKzt?: number;
      stockQty?: number;
      description?: string;
    };

    if (!name || name.trim().length < 2) {
      res.status(400).json({ error: 'Өнім атауын енгізіңіз.' });
      return;
    }
    const cleanCat: MeatCategory =
      category && VALID_MEAT_CATEGORIES.includes(category) ? category : 'tender';
    const price = Number(priceKzt);
    if (!Number.isFinite(price) || price <= 0) {
      res.status(400).json({ error: 'Бағасы 0-ден жоғары болуы тиіс.' });
      return;
    }

    const imageByCategory: Record<MeatCategory, string> = {
      tender: '/src/assets/images/meat_ribeye_marbled_1796379428491.jpg',
      bone_in: '/src/assets/images/meat_brisket_stew_1796379428626.jpg',
      ground: '/src/assets/images/meat_minced_beef_1796379428636.jpg',
      packages: '/src/assets/images/meat_whole_box_1796379429651.jpg',
    };

    const stock = Math.max(0, Math.round(Number(stockQty) || 0));
    const newProduct: MeatProduct = {
      id: makeId('meat'),
      name: name.trim().slice(0, 80),
      category: cleanCat,
      categoryLabel: getCategoryLabel(cleanCat),
      unitLabel: (unitLabel || '1 кг').trim().slice(0, 30),
      priceKzt: Math.round(price),
      stockQty: stock,
      imageUrl: imageByCategory[cleanCat],
      description: (description || 'Қожалықтың балғын халал сиыр еті.').trim().slice(0, 200),
      available: stock > 0,
    };

    const nextDb = saveDb({
      ...dbCache,
      products: [newProduct, ...dbCache.products],
    });
    res.status(201).json(nextDb);
  });

  // Update meat product price, stock, or availability
  app.patch('/api/products/:id', (req, res) => {
    const { id } = req.params;
    const { priceKzt, stockQty, stockDelta, available, name, description } = req.body as {
      priceKzt?: number;
      stockQty?: number;
      stockDelta?: number;
      available?: boolean;
      name?: string;
      description?: string;
    };

    const existing = dbCache.products.find((p) => p.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Ет өнімі табылмады.' });
      return;
    }

    const updatedProducts = dbCache.products.map((p) => {
      if (p.id !== id) return p;
      let nextStock = p.stockQty;
      if (typeof stockQty === 'number' && Number.isFinite(stockQty)) {
        nextStock = Math.max(0, Math.round(stockQty));
      } else if (typeof stockDelta === 'number' && Number.isFinite(stockDelta)) {
        nextStock = Math.max(0, p.stockQty + Math.round(stockDelta));
      }
      const nextAvailable =
        typeof available === 'boolean'
          ? available
          : nextStock === 0
            ? false
            : p.stockQty === 0 && nextStock > 0
              ? true
              : p.available;
      return {
        ...p,
        name: typeof name === 'string' && name.trim() ? name.trim().slice(0, 80) : p.name,
        description:
          typeof description === 'string' ? description.trim().slice(0, 200) : p.description,
        priceKzt:
          typeof priceKzt === 'number' && priceKzt > 0 ? Math.round(priceKzt) : p.priceKzt,
        stockQty: nextStock,
        available: nextAvailable,
      };
    });

    const nextDb = saveDb({
      ...dbCache,
      products: updatedProducts,
    });
    res.json(nextDb);
  });

  // Lookup customer orders by order code or phone number
  app.get('/api/orders/lookup', (req, res) => {
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!query) {
      res.json({ orders: [] });
      return;
    }

    const upper = query.toUpperCase();
    const digits = normalizePhone(query);

    const matched = dbCache.orders.filter((order) => {
      if (order.orderCode.toUpperCase() === upper) return true;
      if (digits.length >= 4 && normalizePhone(order.customerPhone).endsWith(digits)) return true;
      if (digits.length >= 7 && normalizePhone(order.customerPhone).includes(digits)) return true;
      return false;
    });

    res.json({ orders: matched });
  });

  // Create customer order
  app.post('/api/orders', (req, res) => {
    const {
      customerName,
      customerPhone,
      deliveryMethod,
      address,
      paymentMethod,
      note,
      items,
    } = req.body as {
      customerName?: string;
      customerPhone?: string;
      deliveryMethod?: DeliveryMethod;
      address?: string;
      paymentMethod?: PaymentMethod;
      note?: string;
      items?: Array<{ productId: string; quantity: number }>;
    };

    if (!customerName || customerName.trim().length < 2) {
      res.status(400).json({ error: 'Аты-жөніңізді енгізіңіз.' });
      return;
    }
    if (!customerPhone || normalizePhone(customerPhone).length < 10) {
      res.status(400).json({ error: 'Байланыс телефон нөмірін дұрыс енгізіңіз.' });
      return;
    }
    const cleanDelivery: DeliveryMethod = deliveryMethod === 'pickup' ? 'pickup' : 'delivery';
    if (cleanDelivery === 'delivery' && (!address || address.trim().length < 5)) {
      res.status(400).json({ error: 'Жеткізу мекенжайын толық көрсетіңіз.' });
      return;
    }
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Себет бос. Кемінде бір өнім таңдаңыз.' });
      return;
    }

    const resolvedItems: OrderItem[] = [];
    const stockDeductions = new Map<string, number>();

    for (const reqItem of items) {
      const qty = Math.round(Number(reqItem.quantity));
      if (!reqItem.productId || !Number.isFinite(qty) || qty <= 0) {
        res.status(400).json({ error: 'Тауар саны дұрыс емес.' });
        return;
      }
      const product = dbCache.products.find((p) => p.id === reqItem.productId);
      if (!product || !product.available) {
        res.status(400).json({ error: 'Таңдалған өнімдердің бірі сатылымда жоқ.' });
        return;
      }
      const totalRequestedForProduct = (stockDeductions.get(product.id) || 0) + qty;
      if (totalRequestedForProduct > product.stockQty) {
        res.status(400).json({
          error: `«${product.name}» бойынша қолда бар қалдық жеткіліксіз (қалғаны: ${product.stockQty}).`,
        });
        return;
      }
      stockDeductions.set(product.id, totalRequestedForProduct);
      resolvedItems.push({
        productId: product.id,
        name: product.name,
        unitLabel: product.unitLabel,
        quantity: qty,
        priceKzt: product.priceKzt,
        lineTotalKzt: product.priceKzt * qty,
      });
    }

    const subtotalKzt = resolvedItems.reduce((sum, item) => sum + item.lineTotalKzt, 0);
    const deliveryFeeKzt =
      cleanDelivery === 'pickup' || subtotalKzt >= dbCache.settings.freeDeliveryThresholdKzt
        ? 0
        : dbCache.settings.deliveryFeeKzt;
    const totalKzt = subtotalKzt + deliveryFeeKzt;

    const nextOrderNum = 1026 + dbCache.orders.length;
    const orderCode = `AD-${nextOrderNum}`;
    const now = new Date().toISOString();

    const newOrder: CustomerOrder = {
      id: makeId('ord'),
      orderCode,
      customerName: customerName.trim().slice(0, 80),
      customerPhone: customerPhone.trim().slice(0, 30),
      deliveryMethod: cleanDelivery,
      address:
        cleanDelivery === 'pickup'
          ? 'Қожалықтан алып кету'
          : (address || '').trim().slice(0, 180),
      paymentMethod: paymentMethod === 'cash' ? 'cash' : 'kaspi',
      note: (note || '').trim().slice(0, 240),
      items: resolvedItems,
      subtotalKzt,
      deliveryFeeKzt,
      totalKzt,
      status: 'new',
      createdAt: now,
      updatedAt: now,
    };

    const updatedProducts = dbCache.products.map((p) => {
      const deduct = stockDeductions.get(p.id) || 0;
      if (deduct === 0) return p;
      const nextStock = Math.max(0, p.stockQty - deduct);
      return {
        ...p,
        stockQty: nextStock,
        available: nextStock > 0 ? p.available : false,
      };
    });

    const nextDb = saveDb({
      ...dbCache,
      products: updatedProducts,
      orders: [newOrder, ...dbCache.orders],
    });

    res.status(201).json({ order: newOrder, farm: nextDb });
  });

  // Update order status (admin)
  app.patch('/api/orders/:id/status', (req, res) => {
    const { id } = req.params;
    const { status } = req.body as { status?: OrderStatus };

    if (!status || !VALID_ORDER_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Тапсырыс мәртебесі дұрыс емес.' });
      return;
    }

    const order = dbCache.orders.find((o) => o.id === id);
    if (!order) {
      res.status(404).json({ error: 'Тапсырыс табылмады.' });
      return;
    }

    let updatedProducts = dbCache.products;
    // Restore stock if cancelling an active order
    if (order.status !== 'cancelled' && status === 'cancelled') {
      updatedProducts = dbCache.products.map((p) => {
        const orderQty = order.items
          .filter((item) => item.productId === p.id)
          .reduce((sum, item) => sum + item.quantity, 0);
        if (orderQty === 0) return p;
        return {
          ...p,
          stockQty: p.stockQty + orderQty,
          available: true,
        };
      });
    } else if (order.status === 'cancelled' && status !== 'cancelled') {
      // Deduct stock again if reopening a cancelled order
      for (const item of order.items) {
        const prod = updatedProducts.find((p) => p.id === item.productId);
        if (!prod || prod.stockQty < item.quantity) {
          res.status(400).json({ error: `Қоймада «${item.name}» қалдығы жеткіліксіз.` });
          return;
        }
      }
      updatedProducts = updatedProducts.map((p) => {
        const orderQty = order.items
          .filter((item) => item.productId === p.id)
          .reduce((sum, item) => sum + item.quantity, 0);
        if (orderQty === 0) return p;
        const nextStock = Math.max(0, p.stockQty - orderQty);
        return {
          ...p,
          stockQty: nextStock,
          available: nextStock > 0 ? p.available : false,
        };
      });
    }

    const updatedOrders = dbCache.orders.map((o) =>
      o.id === id ? { ...o, status, updatedAt: new Date().toISOString() } : o
    );

    const nextDb = saveDb({
      ...dbCache,
      products: updatedProducts,
      orders: updatedOrders,
    });

    res.json(nextDb);
  });

  // Update farm settings
  app.patch('/api/settings', (req, res) => {
    const { farmName, location, phone, freeDeliveryThresholdKzt, deliveryFeeKzt, ownerPin } =
      req.body as Partial<FarmDatabase['settings']>;

    const nextSettings = {
      ...dbCache.settings,
      farmName:
        typeof farmName === 'string' && farmName.trim()
          ? farmName.trim().slice(0, 60)
          : dbCache.settings.farmName,
      location:
        typeof location === 'string' && location.trim()
          ? location.trim().slice(0, 120)
          : dbCache.settings.location,
      phone:
        typeof phone === 'string' && phone.trim()
          ? phone.trim().slice(0, 30)
          : dbCache.settings.phone,
      freeDeliveryThresholdKzt:
        typeof freeDeliveryThresholdKzt === 'number' && freeDeliveryThresholdKzt >= 0
          ? Math.round(freeDeliveryThresholdKzt)
          : dbCache.settings.freeDeliveryThresholdKzt,
      deliveryFeeKzt:
        typeof deliveryFeeKzt === 'number' && deliveryFeeKzt >= 0
          ? Math.round(deliveryFeeKzt)
          : dbCache.settings.deliveryFeeKzt,
      ownerPin:
        typeof ownerPin === 'string' ? ownerPin.replace(/\D/g, '').slice(0, 6) : dbCache.settings.ownerPin,
    };

    const nextDb = saveDb({
      ...dbCache,
      settings: nextSettings,
    });
    res.json(nextDb);
  });

  // Vite middleware in dev or static serving in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Aqdala farm server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
