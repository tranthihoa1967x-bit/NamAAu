import type {
  AdminOrderView,
  AdminStatusResponse,
  OrderPublicView,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductVariant,
  SecurityAuditLog,
} from '../../shared/types.ts';

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  bearerToken?: string
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (bearerToken) {
    headers.set('Authorization', `Bearer ${bearerToken}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Yêu cầu thất bại (${res.status})`);
  }
  return data;
}

export async function fetchProducts(category?: string, search?: string): Promise<Product[]> {
  const params = new URLSearchParams();
  if (category && category !== 'all') params.set('category', category);
  if (search && search.trim()) params.set('q', search.trim());
  const qs = params.toString();
  const data = await requestJson<{ products: Product[] }>(`/api/products${qs ? `?${qs}` : ''}`);
  return data.products;
}

export interface CreateOrderInput {
  customerName: string;
  phone: string;
  email: string;
  address: string;
  wardDistrict: string;
  city: string;
  paymentMethod: PaymentMethod;
  note: string;
  items: Array<{ productId: string; variantSku: string; quantity: number }>;
}

export async function submitOrder(input: CreateOrderInput): Promise<OrderPublicView> {
  const data = await requestJson<{ order: OrderPublicView }>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.order;
}

export async function trackOrder(
  orderCode: string,
  phoneLast4: string
): Promise<OrderPublicView> {
  const data = await requestJson<{ order: OrderPublicView }>('/api/orders/lookup', {
    method: 'POST',
    body: JSON.stringify({ orderCode, phoneLast4 }),
  });
  return data.order;
}

export async function fetchAdminStatus(bearerToken?: string): Promise<AdminStatusResponse> {
  return requestJson<AdminStatusResponse>('/api/admin/status', {}, bearerToken);
}

export async function bootstrapAdminPassword(password: string): Promise<string> {
  const data = await requestJson<{ token: string }>('/api/admin/bootstrap', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
  return data.token;
}

export async function loginAdminPassword(password: string): Promise<string> {
  const data = await requestJson<{ token: string }>('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
  return data.token;
}

export async function logoutAdminSession(bearerToken: string): Promise<void> {
  await requestJson<{ ok: boolean }>(
    '/api/admin/logout',
    { method: 'POST' },
    bearerToken
  );
}

export async function fetchAdminOrders(bearerToken: string): Promise<AdminOrderView[]> {
  const data = await requestJson<{ orders: AdminOrderView[] }>(
    '/api/admin/orders',
    {},
    bearerToken
  );
  return data.orders;
}

export async function patchOrderStatus(
  bearerToken: string,
  orderCode: string,
  status: OrderStatus
): Promise<void> {
  await requestJson(
    `/api/admin/orders/${encodeURIComponent(orderCode)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
    bearerToken
  );
}

export async function patchVariantInventory(
  bearerToken: string,
  sku: string,
  payload: { priceVnd?: number; stock?: number }
): Promise<ProductVariant> {
  const data = await requestJson<{ variant: ProductVariant }>(
    `/api/admin/variants/${encodeURIComponent(sku)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
    bearerToken
  );
  return data.variant;
}

export async function fetchSecurityAuditLogs(bearerToken: string): Promise<SecurityAuditLog[]> {
  const data = await requestJson<{ logs: SecurityAuditLog[] }>(
    '/api/admin/audit-logs',
    {},
    bearerToken
  );
  return data.logs;
}
