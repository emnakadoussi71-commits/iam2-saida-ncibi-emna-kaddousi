import type { ReferenceBook } from '@/types/models';

const OPEN_LIBRARY_BASE = 'https://openlibrary.org';

interface OpenLibraryAuthor {
  name?: string;
}

interface OpenLibraryWork {
  key?: string;
  title?: string;
  authors?: OpenLibraryAuthor[];
  first_publish_year?: number;
  cover_id?: number;
}

interface OpenLibrarySubjectResponse {
  name?: string;
  work_count?: number;
  works?: OpenLibraryWork[];
}

export interface SubjectResourcesResult {
  subject: string;
  totalWorks: number;
  books: ReferenceBook[];
}

/**
 * Fetches real educational books and textbooks for an academic subject from the
 * public Open Library Subjects REST API (no API key required).
 */
export async function fetchEducationalResources(
  subjectSlug: string,
  limit = 8
): Promise<SubjectResourcesResult> {
  const safeSlug = encodeURIComponent(subjectSlug.trim().toLowerCase() || 'computer_science');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(
      `${OPEN_LIBRARY_BASE}/subjects/${safeSlug}.json?limit=${limit}`,
      { signal: controller.signal }
    );

    if (!response.ok) {
      throw new Error(`Unable to load study resources (HTTP ${response.status}).`);
    }

    const payload = (await response.json()) as OpenLibrarySubjectResponse;
    const works = Array.isArray(payload.works) ? payload.works : [];

    const books: ReferenceBook[] = works
      .filter((work): work is OpenLibraryWork & { key: string; title: string } =>
        Boolean(work.key && work.title)
      )
      .map((work) => {
        const authorNames = Array.isArray(work.authors)
          ? work.authors
              .map((a) => a.name)
              .filter((name): name is string => typeof name === 'string' && name.length > 0)
              .join(', ')
          : '';

        const coverUrl =
          typeof work.cover_id === 'number'
            ? `https://covers.openlibrary.org/b/id/${work.cover_id}-M.jpg`
            : null;

        return {
          id: work.key.replace(/^\/works\//, ''),
          title: work.title,
          authors: authorNames || 'Academic Contributor',
          subject: payload.name ?? subjectSlug.replace(/_/g, ' '),
          firstPublishYear:
            typeof work.first_publish_year === 'number' ? work.first_publish_year : null,
          coverUrl,
          openLibraryKey: work.key,
          savedAt: null,
        };
      });

    return {
      subject: payload.name ?? subjectSlug.replace(/_/g, ' '),
      totalWorks: typeof payload.work_count === 'number' ? payload.work_count : books.length,
      books,
    };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Request timed out while contacting Open Library.');
    }
    throw err instanceof Error
      ? err
      : new Error('Unable to reach Open Library right now.');
  } finally {
    clearTimeout(timeout);
  }
}

export function getOpenLibraryWorkUrl(openLibraryKey: string): string {
  const normalized = openLibraryKey.startsWith('/') ? openLibraryKey : `/${openLibraryKey}`;
  return `${OPEN_LIBRARY_BASE}${normalized}`;
}
