export interface Book {
  id: number;
  title: string;
  author: string;
  isbn?: string;
  category: string;
  nta_level?: string;
  level?: string;
  quantity: number;
  available_quantity: number;
  availableQuantity?: number;
  cover_image_url?: string;
  coverImageUrl?: string;
}

export interface UserBorrow {
  requestId: number;
  bookId: number;
  bookTitle: string;
  bookAuthor: string;
  isbn?: string;
  status: string;
  requestDate: string;
  borrowDate?: string;
  dueDate?: string;
  category?: string;
  ntaLevel?: string;
  requestType: string;
  notes?: string;
  librarianName?: string;
  librarianPhone?: string;
  librarianEmail?: string;
  remark?: string;
  remarkByName?: string;
  remarkDate?: string;
  relatedRequestId?: number;
  hasApprovedReturn?: boolean;
  hasPendingReturn?: boolean;
  isReturnRequested?: boolean;
}

// ADDED: overdue DTOs — mirror backend GET /api/overdue/me
export interface OverdueItem {
  requestId: number;
  bookId: number;
  bookTitle: string;
  dueDate?: string | null;
}

export interface OverdueInfo {
  overdueCount: number;
  oldestDueDate?: string | null;
  items: OverdueItem[];
}
