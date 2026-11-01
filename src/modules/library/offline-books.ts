import { db, type Book, type BookFileBlob } from '@/db/schema';

const SUPABASE_STORAGE_BASE =
  'https://fkhqmyvuizoddnztphfu.supabase.co/storage/v1/object/public/books-pdf';

export function getBookPdfUrl(book: Pick<Book, 'id' | 'pdfUrl'>): string {
  return book.pdfUrl || `${SUPABASE_STORAGE_BASE}/${book.id}.pdf`;
}

/**
 * Checks whether the full PDF binary is stored locally in Dexie IndexedDB.
 */
export async function isBookDownloaded(bookId: string): Promise<boolean> {
  try {
    const file = await db.bookFiles.get(bookId);
    return Boolean(file && file.pdfBuffer && file.pdfBuffer.byteLength > 0);
  } catch {
    return false;
  }
}

/**
 * Downloads the unaltered original PDF from Supabase directly into Dexie IndexedDB
 * for 100% offline reading and voice playback.
 */
export async function downloadBookToShelf(
  book: Book,
  onProgress?: (percent: number) => void
): Promise<{ success: boolean; error?: string }> {
  try {
    const remoteUrl = getBookPdfUrl(book);
    onProgress?.(5);

    const response = await fetch(remoteUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch book PDF (HTTP ${response.status})`);
    }

    const contentLength = Number(response.headers.get('content-length')) || 0;
    let receivedBytes = 0;
    let arrayBuffer: ArrayBuffer;

    if (response.body && contentLength > 0) {
      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          receivedBytes += value.length;
          const pct = Math.min(95, Math.round((receivedBytes / contentLength) * 90) + 5);
          onProgress?.(pct);
        }
      }

      // Merge chunks
      const combined = new Uint8Array(receivedBytes);
      let offset = 0;
      for (const chunk of chunks) {
        combined.set(chunk, offset);
        offset += chunk.length;
      }
      arrayBuffer = combined.buffer;
    } else {
      arrayBuffer = await response.arrayBuffer();
    }

    onProgress?.(96);

    const blobRecord: BookFileBlob = {
      bookId: book.id,
      pdfBuffer: arrayBuffer,
      sizeBytes: arrayBuffer.byteLength,
      createdAt: Date.now(),
    };

    await db.bookFiles.put(blobRecord);

    // Mark as downloaded and inShelf in db.books
    await db.books.update(book.id, {
      hasOriginalPdf: true,
      inShelf: true,
      downloadedAt: Date.now(),
      offlineSizeBytes: arrayBuffer.byteLength,
      updatedAt: Date.now(),
    });

    onProgress?.(100);
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown download error';
    return { success: false, error: msg };
  }
}

/**
 * Removes the downloaded PDF from local IndexedDB and updates shelf state.
 */
export async function removeBookFromShelf(bookId: string): Promise<void> {
  try {
    await db.bookFiles.delete(bookId);
    await db.books.update(bookId, {
      inShelf: false,
      downloadedAt: undefined,
      offlineSizeBytes: undefined,
      updatedAt: Date.now(),
    });
  } catch (err) {
    console.warn(`Error removing book ${bookId} from shelf:`, err);
  }
}

/**
 * Retrieves a local Blob Object URL for offline viewing if the book was downloaded.
 * Otherwise returns the public Supabase CDN URL.
 */
export async function getBookReadablePdfUrl(book: Book): Promise<{
  url: string;
  isOffline: boolean;
  revoke?: () => void;
}> {
  try {
    const file = await db.bookFiles.get(book.id);
    if (file && file.pdfBuffer) {
      const blob = new Blob([file.pdfBuffer], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);
      return {
        url: blobUrl,
        isOffline: true,
        revoke: () => URL.revokeObjectURL(blobUrl),
      };
    }
  } catch {
    // Fall back to Supabase remote link
  }

  return {
    url: getBookPdfUrl(book),
    isOffline: false,
  };
}

/**
 * Returns all books currently on the user's shelf (either explicitly added,
 * downloaded offline, or having reading progress).
 */
export async function getMyShelfBooks(): Promise<Book[]> {
  try {
    // Books marked as inShelf or downloaded
    const shelfBooks = await db.books
      .filter((b) => Boolean(b.inShelf || b.downloadedAt))
      .toArray();

    // Also get books in progress
    const activeProgress = await db.progress
      .filter((p) => p.kind === 'book' && !p.deletedAt)
      .toArray();

    const progressBookIds = new Set(
      activeProgress.map((p) => p.key.replace(/^book:/, ''))
    );

    const progressBooks = await db.books
      .filter((b) => progressBookIds.has(b.id) && !shelfBooks.some((sb) => sb.id === b.id))
      .toArray();

    return [...shelfBooks, ...progressBooks];
  } catch {
    return [];
  }
}

/**
 * Returns total offline storage used by downloaded books in bytes.
 */
export async function getOfflineStorageSummary(): Promise<{
  totalBooks: number;
  totalBytes: number;
}> {
  try {
    const files = await db.bookFiles.toArray();
    const totalBytes = files.reduce((sum, f) => sum + (f.sizeBytes || 0), 0);
    return {
      totalBooks: files.length,
      totalBytes,
    };
  } catch {
    return { totalBooks: 0, totalBytes: 0 };
  }
}
