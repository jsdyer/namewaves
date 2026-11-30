export function fold(value) {
  return String(value).normalize('NFD').replace(/\p{M}/gu, '').trim().toUpperCase();
}

export function findNames(entries, text) {
  const query = fold(text);
  if (!query) return [];
  return entries.filter(([name]) => fold(name).startsWith(query)).slice(0, 25);
}

export function exactName(entries, text) {
  const raw = text.normalize('NFC').trim().toUpperCase();
  const exact = entries.find(([name]) => name === raw);
  if (exact) return exact;
  const aliases = entries.filter(([name]) => fold(name) === fold(raw));
  return aliases.length === 1 ? aliases[0] : undefined;
}

export function peak(rows = []) {
  const counts = rows.map(row => row[1]).filter(Number.isInteger);
  if (!counts.length) return null;
  const count = Math.max(...counts);
  return {count, years: rows.filter(row => row[1] === count).map(row => row[0])};
}
