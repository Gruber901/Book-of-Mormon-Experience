// Canonical book list in book order. `id` is the prefix used in scripture refs ("1ne.3.7").
export interface BookInfo {
  id: string;
  name: string;
  abbr: string;
  chapters: number;
  aliases: string[];
}

export const BOOKS: readonly BookInfo[] = [
  { id: '1ne', name: '1 Nephi', abbr: '1 Ne.', chapters: 22, aliases: ['1 nephi', '1nephi', '1 ne'] },
  { id: '2ne', name: '2 Nephi', abbr: '2 Ne.', chapters: 33, aliases: ['2 nephi', '2nephi', '2 ne'] },
  { id: 'jacob', name: 'Jacob', abbr: 'Jacob', chapters: 7, aliases: [] },
  { id: 'enos', name: 'Enos', abbr: 'Enos', chapters: 1, aliases: [] },
  { id: 'jarom', name: 'Jarom', abbr: 'Jarom', chapters: 1, aliases: [] },
  { id: 'omni', name: 'Omni', abbr: 'Omni', chapters: 1, aliases: [] },
  { id: 'wom', name: 'Words of Mormon', abbr: 'W of M', chapters: 1, aliases: ['words of mormon', 'w of m'] },
  { id: 'mosiah', name: 'Mosiah', abbr: 'Mosiah', chapters: 29, aliases: [] },
  { id: 'alma', name: 'Alma', abbr: 'Alma', chapters: 63, aliases: [] },
  { id: 'hel', name: 'Helaman', abbr: 'Hel.', chapters: 16, aliases: ['helaman'] },
  { id: '3ne', name: '3 Nephi', abbr: '3 Ne.', chapters: 30, aliases: ['3 nephi', '3nephi', '3 ne'] },
  { id: '4ne', name: '4 Nephi', abbr: '4 Ne.', chapters: 1, aliases: ['4 nephi', '4nephi', '4 ne'] },
  { id: 'morm', name: 'Mormon', abbr: 'Morm.', chapters: 9, aliases: ['mormon'] },
  { id: 'ether', name: 'Ether', abbr: 'Ether', chapters: 15, aliases: [] },
  { id: 'moro', name: 'Moroni', abbr: 'Moro.', chapters: 10, aliases: ['moroni'] },
];

export const BOOK_BY_ID: ReadonlyMap<string, BookInfo> = new Map(BOOKS.map((b) => [b.id, b]));
