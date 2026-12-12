export interface CurrencyOption {
  code: string;
  name: string;
  symbol: string;
  region: string;
}

export const WORLD_CURRENCIES: CurrencyOption[] = [
  // Afrique
  { code: 'XOF', name: 'Franc CFA (UEMOA)', symbol: 'FCFA', region: 'Afrique de l\'Ouest' },
  { code: 'XAF', name: 'Franc CFA (CEMAC)', symbol: 'FCFA', region: 'Afrique Centrale' },
  { code: 'GNF', name: 'Franc Guinéen', symbol: 'GNF', region: 'Guinée' },
  { code: 'CDF', name: 'Franc Congolais', symbol: 'FC', region: 'RD Congo' },
  { code: 'NGN', name: 'Naira Nigérian', symbol: '₦', region: 'Nigeria' },
  { code: 'GHS', name: 'Cedi Ghanéen', symbol: 'GH₵', region: 'Ghana' },
  { code: 'KES', name: 'Shilling Kényan', symbol: 'KSh', region: 'Kenya' },
  { code: 'ZAR', name: 'Rand Sud-Africain', symbol: 'R', region: 'Afrique du Sud' },
  { code: 'MAD', name: 'Dirham Marocain', symbol: 'DH', region: 'Maroc' },
  { code: 'RWF', name: 'Franc Rwandais', symbol: 'RF', region: 'Rwanda' },

  // International / Amériques & Europe
  { code: 'EUR', name: 'Euro', symbol: '€', region: 'Europe' },
  { code: 'USD', name: 'Dollar Américain', symbol: '$', region: 'États-Unis / International' },
  { code: 'GBP', name: 'Livre Sterling', symbol: '£', region: 'Royaume-Uni' },
  { code: 'CAD', name: 'Dollar Canadien', symbol: 'CA$', region: 'Canada' },
  { code: 'CHF', name: 'Franc Suisse', symbol: 'CHF', region: 'Suisse' },
  { code: 'BRL', name: 'Real Brésilien', symbol: 'R$', region: 'Brésil' },
  { code: 'HTG', name: 'Gourde Haïtienne', symbol: 'G', region: 'Haïti' },

  // Asie & Pacifique
  { code: 'AED', name: 'Dirham des Émirats', symbol: 'AED', region: 'Moyen-Orient' },
  { code: 'CNY', name: 'Yuan Chinois', symbol: '¥', region: 'Chine' },
  { code: 'JPY', name: 'Yen Japonais', symbol: '¥', region: 'Japon' },
  { code: 'INR', name: 'Roupie Indienne', symbol: '₹', region: 'Inde' },
  { code: 'AUD', name: 'Dollar Australien', symbol: 'A$', region: 'Australie' },
];

export function getCurrencySymbol(currencyCodeOrSymbol: string): string {
  const match = WORLD_CURRENCIES.find(
    (c) => c.code.toLowerCase() === currencyCodeOrSymbol.toLowerCase() ||
           c.symbol.toLowerCase() === currencyCodeOrSymbol.toLowerCase()
  );
  return match ? match.symbol : currencyCodeOrSymbol;
}
