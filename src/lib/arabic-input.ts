// Selection offsets follow the input's UTF-16 API; delete a whole code point.
export function editArabicText(value: string, start: number, end: number, text: string | null) {
  start = Math.max(0, Math.min(start, value.length));
  end = Math.max(start, Math.min(end, value.length));
  if (text === null && start === end && start > 0) {
    start -= Array.from(value.slice(0, start)).at(-1)!.length;
  }
  const inserted = text ?? '';
  return { value: value.slice(0, start) + inserted + value.slice(end), cursor: start + inserted.length };
}

export const arabicDesktopRows = [
  ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج', 'د'],
  ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ط'],
  ['ئ', 'ء', 'ؤ', 'ر', 'لا', 'ى', 'ة', 'و', 'ز', 'ظ'],
  ['ذ', 'أ', 'إ', 'آ', 'ٱ'],
];
export const arabicMobileRows = [
  ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح'],
  ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك'],
  ['ظ', 'ط', 'ذ', 'د', 'ز', 'ر', 'و', 'ة', 'ى'],
  ['ج', 'ئ', 'ء', 'ؤ', 'لا', 'أ', 'إ', 'آ', 'ٱ'],
];
export const arabicMarks = [
  { text: '\u064e', label: 'Фатха' }, { text: '\u0650', label: 'Касра' },
  { text: '\u064f', label: 'Дамма' }, { text: '\u0652', label: 'Сукун' },
  { text: '\u0651', label: 'Шадда' }, { text: '\u064b', label: 'Танвин фатха' },
  { text: '\u064d', label: 'Танвин касра' }, { text: '\u064c', label: 'Танвин дамма' },
];
