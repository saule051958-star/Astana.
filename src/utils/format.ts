import type { AnimalStatus, LivestockCategory, OrderStatus } from '../types';

export function formatKzt(value: number): string {
  return `${Math.round(value).toLocaleString('ru-RU')} ₸`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const months = [
    'қаң',
    'ақп',
    'нау',
    'сәу',
    'мам',
    'мау',
    'шіл',
    'там',
    'қыр',
    'қаз',
    'қар',
    'жел',
  ];
  const day = String(date.getDate()).padStart(2, '0');
  const month = months[date.getMonth()];
  const hours = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month}, ${hours}:${mins}`;
}

export function getLivestockLabel(category: LivestockCategory): string {
  switch (category) {
    case 'cow':
      return 'Сиыр';
    case 'bull':
      return 'Бұқа';
    case 'calf':
      return 'Бұзау';
    case 'heifer':
      return 'Құнажын';
  }
}

export function getAnimalStatusLabel(status: AnimalStatus): string {
  switch (status) {
    case 'pasture':
      return 'Жайылымда';
    case 'fattening':
      return 'Бордақыда';
    case 'milking':
      return 'Сауында';
    case 'ready_for_meat':
      return 'Сойылуға дайын';
  }
}

export function getOrderStatusMeta(status: OrderStatus): {
  label: string;
  textClass: string;
  surfaceClass: string;
} {
  switch (status) {
    case 'new':
      return {
        label: 'Жаңа тапсырыс',
        textClass: 'text-[#8A4F12]',
        surfaceClass: 'bg-[#FDF6EC] border-[#F0D9B5]',
      };
    case 'preparing':
      return {
        label: 'Дайындалуда',
        textClass: 'text-[#1E4E79]',
        surfaceClass: 'bg-[#F0F6FC] border-[#C9DDF2]',
      };
    case 'delivering':
      return {
        label: 'Жеткізуде',
        textClass: 'text-[#1D5E3A]',
        surfaceClass: 'bg-[#EEF7F2] border-[#C5E3D2]',
      };
    case 'completed':
      return {
        label: 'Орындалды',
        textClass: 'text-[#1D5E3A]',
        surfaceClass: 'bg-[#F3F4F2] border-[#DCDAD3]',
      };
    case 'cancelled':
      return {
        label: 'Бас тартылды',
        textClass: 'text-[#9B2C2C]',
        surfaceClass: 'bg-[#FDF2F2] border-[#F3CACA]',
      };
  }
}
