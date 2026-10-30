export interface WordItem {
  id: number;
  arabic: string;
  kurdish: string;
  book: string;
  type: string;
  notes?: string;
  isFavorite?: boolean;
  dateAdded?: string;
  dateTime?: string;
}

export interface BookInfo {
  name: string;
  color?: string;
  description?: string;
}

export type ViewMode = 'table' | 'study' | 'books' | 'export';
export type SortField = 'id' | 'arabic' | 'kurdish' | 'book' | 'type';
export type SortOrder = 'asc' | 'desc';
