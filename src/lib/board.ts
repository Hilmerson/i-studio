// Only public photo IDs and kitchen option codes belong on a board.
const storageKey = 'i-studio:inspiracie:1';
export const maxItems = 24;
export const isKitchen = (id: string) => /^k[01][0-5][0-3][0-3]$/.test(id);
export function parseBoard(value = '') {
  const items = value.split('.').filter(id => isKitchen(id) || /^p[a-f0-9]{12}$/.test(id));
  return [...new Set(items)].slice(0, maxItems);
}

export function readBoard() {
  try {
    return parseBoard(localStorage.getItem(storageKey) ?? '');
  } catch {
    return [];
  }
}

export function toggleItem(id: string) {
  const items = readBoard();
  const index = items.indexOf(id);
  if (index >= 0) items.splice(index, 1);
  else if (items.length < maxItems) items.unshift(id);
  else return 'Nástenka je plná. Odstráňte jednu inšpiráciu a skúste to znova.';
  try {
    if (items.length) localStorage.setItem(storageKey, items.join('.'));
    else localStorage.removeItem(storageKey);
  } catch {
    return 'Ukladanie je zablokované. Povoľte ukladanie údajov v prehliadači.';
  }
  document.dispatchEvent(new Event('board:change'));
  return '';
}

export const boardLink = (items: string[]) => '/studio?vyber=' + items.join('.');
