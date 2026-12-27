import type { ReferenceBook } from '@/types/models';
import { getDatabase } from './database';

interface SavedBookRow {
  id: string;
  title: string;
  authors: string;
  subject: string;
  first_publish_year: number | null;
  cover_url: string | null;
  open_library_key: string;
  saved_at: string;
}

function mapBookRow(row: SavedBookRow): ReferenceBook {
  return {
    id: row.id,
    title: row.title,
    authors: row.authors,
    subject: row.subject,
    firstPublishYear: row.first_publish_year,
    coverUrl: row.cover_url,
    openLibraryKey: row.open_library_key,
    savedAt: row.saved_at,
  };
}

/**
 * Offline reference book repository storing textbooks fetched from
 * the Open Library REST API so learners can keep reading lists offline.
 */
export async function getSavedBooks(): Promise<ReferenceBook[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<SavedBookRow>(
    'SELECT * FROM saved_books ORDER BY saved_at DESC'
  );
  return rows.map(mapBookRow);
}

export async function isBookSaved(bookId: string): Promise<boolean> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM saved_books WHERE id = ?',
    [bookId]
  );
  return row !== null;
}

export async function saveBook(book: ReferenceBook): Promise<ReferenceBook> {
  const db = await getDatabase();
  const savedAt = new Date().toISOString();
  await db.runAsync(
    `INSERT OR REPLACE INTO saved_books (
      id, title, authors, subject, first_publish_year, cover_url, open_library_key, saved_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      book.id,
      book.title,
      book.authors,
      book.subject,
      book.firstPublishYear,
      book.coverUrl,
      book.openLibraryKey,
      savedAt,
    ]
  );

  return { ...book, savedAt };
}

export async function removeSavedBook(bookId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM saved_books WHERE id = ?', [bookId]);
}
