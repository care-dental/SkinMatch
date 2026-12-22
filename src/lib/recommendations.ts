export interface DailySkinTip {
  id: string;
  text: string;
  category: string;
}

export type ShelfIconKey =
  | 'sun'
  | 'droplets'
  | 'waves'
  | 'heart'
  | 'leaf'
  | 'citrus'
  | 'flask';

export interface RecommendedProduct {
  id: string;
  name: string;
  tag: string;
  benefit: string;
  amazonUrl: string;
  iconKey: ShelfIconKey;
  gradientClass: string;
  iconColorClass: string;
}

export const DAILY_SKIN_TIPS: DailySkinTip[] = [
  {
    id: 'spf-daily',
    category: 'Morning Protection',
    text: 'Always apply sunscreen as the final step of your morning routine, even on cloudy days.',
  },
  {
    id: 'damp-skin',
    category: 'Hydration',
    text: 'Apply moisturizer onto slightly damp skin after cleansing to lock in extra water.',
  },
  {
    id: 'patch-test',
    category: 'Safety Habit',
    text: 'Patch test any new active serum behind your ear or along your jawline for 24 hours first.',
  },
  {
    id: 'lukewarm-water',
    category: 'Barrier Care',
    text: 'Wash your face with lukewarm water instead of hot water to avoid stripping natural lipids.',
  },
  {
    id: 'night-cleanse',
    category: 'Evening Routine',
    text: 'Cleanse gently before bed to remove sunscreen, sweat, and daily buildup that can dull skin.',
  },
];

export const UNIVERSAL_BESTSELLERS: RecommendedProduct[] = [
  {
    id: 'minimalist-spf-50',
    name: 'Minimalist SPF 50 PA++++ Sunscreen',
    tag: 'No White Cast • All Skin Types',
    benefit: 'Lightweight broad-spectrum UV protection',
    amazonUrl: 'https://www.amazon.in/s?k=minimalist+spf+50+sunscreen',
    iconKey: 'sun',
    gradientClass: 'from-amber-50 via-orange-50/70 to-emerald-50/40',
    iconColorClass: 'text-amber-600',
  },
  {
    id: 'cetaphil-gentle-cleanser',
    name: 'Cetaphil Gentle Skin Cleanser',
    tag: 'Dermatologist #1 • All Skin Types',
    benefit: 'Soap-free daily hydrating face wash',
    amazonUrl: 'https://www.amazon.in/s?k=cetaphil+gentle+skin+cleanser',
    iconKey: 'droplets',
    gradientClass: 'from-sky-50 via-cyan-50/60 to-slate-50',
    iconColorClass: 'text-sky-600',
  },
  {
    id: 'garnier-micellar-water',
    name: 'Garnier Micellar Cleansing Water',
    tag: 'Gentle Makeup & Dirt Remover',
    benefit: 'Alcohol-free & fragrance-free cleansing',
    amazonUrl: 'https://www.amazon.in/s?k=garnier+micellar+cleansing+water+pink',
    iconKey: 'waves',
    gradientClass: 'from-rose-50 via-pink-50/60 to-slate-50',
    iconColorClass: 'text-rose-500',
  },
  {
    id: 'vaseline-rosy-lips',
    name: 'Vaseline Lip Therapy Rosy Lips',
    tag: 'Everyday Lip Barrier Care',
    benefit: 'Locks in moisture for soft, healthy lips',
    amazonUrl: 'https://www.amazon.in/s?k=vaseline+lip+therapy+rosy+lips',
    iconKey: 'heart',
    gradientClass: 'from-pink-50 via-rose-50/70 to-amber-50/40',
    iconColorClass: 'text-pink-600',
  },
];

export const NORMAL_SKIN_PICKS: RecommendedProduct[] = [
  {
    id: 'simple-refreshing-wash',
    name: 'Simple Kind to Skin Refreshing Facial Wash',
    tag: 'Normal Skin Favorite',
    benefit: '100% soap-free gentle morning & night wash',
    amazonUrl: 'https://www.amazon.in/s?k=simple+refreshing+facial+wash',
    iconKey: 'leaf',
    gradientClass: 'from-emerald-50 via-teal-50/60 to-slate-50',
    iconColorClass: 'text-emerald-600',
  },
  {
    id: 'dot-and-key-vit-c',
    name: 'Dot & Key Vitamin C + E Super Bright Moisturizer',
    tag: 'Daily Glow & Hydration',
    benefit: 'Boosts radiance without feeling heavy',
    amazonUrl: 'https://www.amazon.in/s?k=dot+and+key+vitamin+c+moisturizer',
    iconKey: 'citrus',
    gradientClass: 'from-amber-50 via-yellow-50/70 to-orange-50/40',
    iconColorClass: 'text-amber-600',
  },
  {
    id: 'plum-niacinamide-10',
    name: 'Plum 10% Niacinamide Face Serum',
    tag: 'Smooth Texture & Barrier',
    benefit: 'Improves skin tone and keeps pores clear',
    amazonUrl: 'https://www.amazon.in/s?k=plum+10+percent+niacinamide+serum',
    iconKey: 'flask',
    gradientClass: 'from-teal-50 via-emerald-50/60 to-sky-50/40',
    iconColorClass: 'text-teal-600',
  },
];

export function getInitialDailyTipIndex(date: Date = new Date()): number {
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - startOfYear.getTime();
  const dayOfYear = Math.floor(diff / 86_400_000);
  // Start cleanly on the sunscreen tip or rotate deterministically by day
  return Math.abs(dayOfYear) % DAILY_SKIN_TIPS.length;
}
