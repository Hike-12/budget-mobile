export const MAIN_TRANSACTION_CATEGORIES = [
  'school friends',
  'college friends',
  'religion',
  'personal',
  'miscellaneous',
];

export function normalizeTransactionCategory(category) {
  const normalized = typeof category === 'string' ? category.trim().toLowerCase() : '';
  return MAIN_TRANSACTION_CATEGORIES.includes(normalized) ? normalized : 'miscellaneous';
}
