import { api } from "@/lib/api";

// Change to 2 or 3 to test paging with few accounts. Put it back to 10 afterwards.
export const CUSTOMERS_PAGE_SIZE = 10;

export interface Customer {
  id: string;
  name: string;
  email: string;
}

export interface CustomerPage {
  items: Customer[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}

// Merchant only. Page numbers start at 0.
export function listCustomers(
  page: number,
  size: number = CUSTOMERS_PAGE_SIZE
): Promise<CustomerPage> {
  return api<CustomerPage>(`/api/v1/users/customers?page=${page}&size=${size}`);
}