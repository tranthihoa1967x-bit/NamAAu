import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { DbAdapter } from './db-adapter.ts';
import {
  AdminBootstrapSchema,
  AdminLoginSchema,
  CreateOrderSchema,
  FREE_SHIPPING_THRESHOLD_VND,
  OrderLookupSchema,
  STANDARD_SHIPPING_FEE_VND,
  UpdateOrderStatusSchema,
  UpdateVariantSchema,
  type AdminOrderView,
  type AdminStatusResponse,
  type OrderItemRecord,
  type OrderPublicView,
  type Product,
  type ProductVariant,
  type SecurityAuditLog,
} from './types.ts';

interface ProductRow {
  id: string;
  slug: string;
  name: string;
  latin_name: string;
  category: 'fresh' | 'dried' | 'processed';
  origin: string;
  short_description: string;
  botanical_notes: string;
  usage_guide: string;
  image_key: string;
  featured_note: string | null;
}

interface VariantRow {
  sku: string;
  product_id: string;
  label: string;
  weight_label: string;
  price_vnd: number;
  stock: number;
  sort_order: number;
}

interface OrderRow {
  order_code: string;
  customer_name: string;
  phone: string;
  phone_last4: string;
  email: string;
  address: string;
  ward_district: string;
  city: string;
  payment_method: 'cod' | 'bank_transfer';
  note: string;
  subtotal_vnd: number;
  shipping_fee_vnd: number;
  total_vnd: number;
  status: 'pending' | 'packing' | 'shipping' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
}

interface OrderItemRow {
  product_id: string;
  product_name: string;
  variant_sku: string;
  variant_label: string;
  unit_price_vnd: number;
  quantity: number;
  line_total_vnd: number;
}

interface AdminCredentialRow {
  password_hash: string;
  salt: string;
}

interface AuditLogRow {
  id: number;
  event_type: string;
  actor: string;
  summary: string;
  created_at: string;
}

export class AppError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export interface SecurityEnv {
  adminPasscode?: string;
  sessionSecret: string;
}

function hashToken(rawToken: string, sessionSecret: string): string {
  return createHmac('sha256', sessionSecret).update(rawToken).digest('hex');
}

function hashPasswordScrypt(password: string, saltHex: string): string {
  return scryptSync(password, saltHex, 64).toString('hex');
}

function safeEqualStrings(a: string, b: string): boolean {
  const hashA = createHash('sha256').update(a).digest();
  const hashB = createHash('sha256').update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

function maskPhone(phone: string): string {
  if (phone.length < 4) return '****';
  return `${'*'.repeat(Math.max(4, phone.length - 4))}${phone.slice(-4)}`;
}

function generateOrderCode(): string {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const bytes = randomBytes(6);
  let code = 'NA-';
  for (let i = 0; i < 6; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return code;
}

async function recordAudit(
  db: DbAdapter,
  eventType: string,
  actor: string,
  summary: string
): Promise<void> {
  await db.run(
    'INSERT INTO security_audit_logs (event_type, actor, summary) VALUES (?, ?, ?)',
    [eventType, actor, summary]
  );
}

export async function listProducts(
  db: DbAdapter,
  category?: string,
  search?: string
): Promise<Product[]> {
  const validCategories = new Set(['fresh', 'dried', 'processed']);
  const params: unknown[] = [];
  let sql =
    'SELECT id, slug, name, latin_name, category, origin, short_description, botanical_notes, usage_guide, image_key, featured_note FROM products WHERE is_active = 1';

  if (category && validCategories.has(category)) {
    sql += ' AND category = ?';
    params.push(category);
  }

  if (search && search.trim().length > 0) {
    const q = `%${search.trim().slice(0, 80)}%`;
    sql += ' AND (name LIKE ? OR latin_name LIKE ? OR origin LIKE ? OR short_description LIKE ?)';
    params.push(q, q, q, q);
  }

  sql += ' ORDER BY rowid ASC';

  const productRows = await db.all<ProductRow>(sql, params);
  if (productRows.length === 0) return [];

  const variantRows = await db.all<VariantRow>(
    'SELECT sku, product_id, label, weight_label, price_vnd, stock, sort_order FROM product_variants ORDER BY sort_order ASC'
  );

  const variantMap = new Map<string, ProductVariant[]>();
  for (const v of variantRows) {
    const list = variantMap.get(v.product_id) ?? [];
    list.push({
      sku: v.sku,
      productId: v.product_id,
      label: v.label,
      weightLabel: v.weight_label,
      priceVnd: v.price_vnd,
      stock: v.stock,
      sortOrder: v.sort_order,
    });
    variantMap.set(v.product_id, list);
  }

  return productRows.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    latinName: p.latin_name,
    category: p.category,
    origin: p.origin,
    shortDescription: p.short_description,
    botanicalNotes: p.botanical_notes,
    usageGuide: p.usage_guide,
    imageKey: p.image_key,
    featuredNote: p.featured_note,
    variants: variantMap.get(p.id) ?? [],
  }));
}

export async function createOrder(
  db: DbAdapter,
  payload: unknown
): Promise<OrderPublicView> {
  const parsed = CreateOrderSchema.safeParse(payload);
  if (!parsed.success) {
    const firstMsg = parsed.error.issues[0]?.message ?? 'Dữ liệu đặt hàng không hợp lệ';
    throw new AppError(400, firstMsg);
  }
  const input = parsed.data;

  // Deduplicate requested SKUs safely
  const qtyBySku = new Map<string, { productId: string; quantity: number }>();
  for (const item of input.items) {
    const existing = qtyBySku.get(item.variantSku);
    const nextQty = (existing?.quantity ?? 0) + item.quantity;
    if (nextQty > 50) {
      throw new AppError(400, 'Số lượng mỗi phân loại tối đa 50 sản phẩm mỗi đơn');
    }
    qtyBySku.set(item.variantSku, { productId: item.productId, quantity: nextQty });
  }

  // Server-authoritative lookup of price and stock
  const resolvedItems: OrderItemRecord[] = [];
  let subtotalVnd = 0;

  for (const [sku, reqItem] of qtyBySku.entries()) {
    const row = await db.first<{
      sku: string;
      product_id: string;
      product_name: string;
      variant_label: string;
      price_vnd: number;
      stock: number;
      is_active: number;
    }>(
      `SELECT pv.sku, pv.product_id, p.name AS product_name, pv.label AS variant_label, pv.price_vnd, pv.stock, p.is_active
       FROM product_variants pv
       INNER JOIN products p ON p.id = pv.product_id
       WHERE pv.sku = ? AND pv.product_id = ?`,
      [sku, reqItem.productId]
    );

    if (!row || row.is_active !== 1) {
      throw new AppError(404, `Sản phẩm mã ${sku} hiện không khả dụng`);
    }
    if (row.stock < reqItem.quantity) {
      throw new AppError(
        409,
        `Sản phẩm "${row.product_name} (${row.variant_label})" chỉ còn ${row.stock} sản phẩm trong kho`
      );
    }

    const lineTotalVnd = row.price_vnd * reqItem.quantity;
    subtotalVnd += lineTotalVnd;
    resolvedItems.push({
      productId: row.product_id,
      productName: row.product_name,
      variantSku: row.sku,
      variantLabel: row.variant_label,
      unitPriceVnd: row.price_vnd,
      quantity: reqItem.quantity,
      lineTotalVnd,
    });
  }

  // Conditional atomic stock decrement with rollback tracking if concurrent conflict happens
  const decremented: Array<{ sku: string; quantity: number }> = [];
  try {
    for (const item of resolvedItems) {
      const res = await db.run(
        'UPDATE product_variants SET stock = stock - ? WHERE sku = ? AND stock >= ?',
        [item.quantity, item.variantSku, item.quantity]
      );
      if (res.changes !== 1) {
        throw new AppError(
          409,
          `Số lượng tồn kho của "${item.productName}" vừa thay đổi, vui lòng thử lại`
        );
      }
      decremented.push({ sku: item.variantSku, quantity: item.quantity });
    }
  } catch (err) {
    for (const rollback of decremented) {
      await db.run('UPDATE product_variants SET stock = stock + ? WHERE sku = ?', [
        rollback.quantity,
        rollback.sku,
      ]);
    }
    throw err;
  }

  const shippingFeeVnd =
    subtotalVnd >= FREE_SHIPPING_THRESHOLD_VND ? 0 : STANDARD_SHIPPING_FEE_VND;
  const totalVnd = subtotalVnd + shippingFeeVnd;
  const orderCode = generateOrderCode();
  const phoneLast4 = input.phone.slice(-4);

  await db.run(
    `INSERT INTO orders (
      order_code, customer_name, phone, phone_last4, email,
      address, ward_district, city, payment_method, note,
      subtotal_vnd, shipping_fee_vnd, total_vnd, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
    [
      orderCode,
      input.customerName,
      input.phone,
      phoneLast4,
      input.email ?? '',
      input.address,
      input.wardDistrict,
      input.city,
      input.paymentMethod,
      input.note ?? '',
      subtotalVnd,
      shippingFeeVnd,
      totalVnd,
    ]
  );

  for (const item of resolvedItems) {
    await db.run(
      `INSERT INTO order_items (
        order_code, product_id, product_name, variant_sku, variant_label,
        unit_price_vnd, quantity, line_total_vnd
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderCode,
        item.productId,
        item.productName,
        item.variantSku,
        item.variantLabel,
        item.unitPriceVnd,
        item.quantity,
        item.lineTotalVnd,
      ]
    );
  }

  await recordAudit(
    db,
    'ORDER_CREATED',
    'customer-checkout',
    `Tạo đơn ${orderCode} (${resolvedItems.length} dòng hàng, tổng ${totalVnd.toLocaleString('vi-VN')} ₫)`
  );

  return {
    orderCode,
    customerName: input.customerName,
    phoneMasked: maskPhone(input.phone),
    addressSummary: `${input.wardDistrict}, ${input.city}`,
    paymentMethod: input.paymentMethod,
    subtotalVnd,
    shippingFeeVnd,
    totalVnd,
    status: 'pending',
    createdAt: new Date().toISOString(),
    items: resolvedItems,
  };
}

export async function lookupOrder(
  db: DbAdapter,
  payload: unknown
): Promise<OrderPublicView> {
  const parsed = OrderLookupSchema.safeParse(payload);
  if (!parsed.success) {
    throw new AppError(400, parsed.error.issues[0]?.message ?? 'Thông tin tra cứu không hợp lệ');
  }
  const { orderCode, phoneLast4 } = parsed.data;

  const order = await db.first<OrderRow>(
    'SELECT * FROM orders WHERE order_code = ? AND phone_last4 = ?',
    [orderCode, phoneLast4]
  );

  if (!order) {
    throw new AppError(404, 'Không tìm thấy đơn hàng khớp với mã đơn và 4 số cuối điện thoại');
  }

  const itemRows = await db.all<OrderItemRow>(
    'SELECT product_id, product_name, variant_sku, variant_label, unit_price_vnd, quantity, line_total_vnd FROM order_items WHERE order_code = ? ORDER BY id ASC',
    [order.order_code]
  );

  return {
    orderCode: order.order_code,
    customerName: order.customer_name,
    phoneMasked: maskPhone(order.phone),
    addressSummary: `${order.ward_district}, ${order.city}`,
    paymentMethod: order.payment_method,
    subtotalVnd: order.subtotal_vnd,
    shippingFeeVnd: order.shipping_fee_vnd,
    totalVnd: order.total_vnd,
    status: order.status,
    createdAt: order.created_at,
    items: itemRows.map((i) => ({
      productId: i.product_id,
      productName: i.product_name,
      variantSku: i.variant_sku,
      variantLabel: i.variant_label,
      unitPriceVnd: i.unit_price_vnd,
      quantity: i.quantity,
      lineTotalVnd: i.line_total_vnd,
    })),
  };
}

export async function getAdminStatus(
  db: DbAdapter,
  env: SecurityEnv,
  bearerToken?: string
): Promise<AdminStatusResponse> {
  const hasEnvPasscode = Boolean(env.adminPasscode && env.adminPasscode.trim().length > 0);
  const claimed = await db.first<AdminCredentialRow>(
    'SELECT password_hash, salt FROM admin_credentials WHERE id = 1'
  );
  const configured = hasEnvPasscode || Boolean(claimed);
  const authenticated = bearerToken
    ? await verifyAdminToken(db, env, bearerToken)
    : false;

  return {
    configured,
    hasEnvPasscode,
    needsBootstrap: !configured,
    authenticated,
    runtime: db.runtime,
  };
}

async function issueAdminToken(db: DbAdapter, env: SecurityEnv): Promise<string> {
  const rawToken = randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken, env.sessionSecret);
  const expiresAt = Date.now() + 4 * 60 * 60 * 1000; // 4 hours

  await db.run('DELETE FROM admin_sessions WHERE expires_at < ?', [Date.now()]);
  await db.run('INSERT INTO admin_sessions (token_hash, expires_at) VALUES (?, ?)', [
    tokenHash,
    expiresAt,
  ]);
  return rawToken;
}

export async function verifyAdminToken(
  db: DbAdapter,
  env: SecurityEnv,
  bearerToken?: string
): Promise<boolean> {
  if (!bearerToken || bearerToken.length < 32) return false;
  const tokenHash = hashToken(bearerToken, env.sessionSecret);
  const session = await db.first<{ token_hash: string; expires_at: number }>(
    'SELECT token_hash, expires_at FROM admin_sessions WHERE token_hash = ?',
    [tokenHash]
  );
  if (!session) return false;
  if (session.expires_at < Date.now()) {
    await db.run('DELETE FROM admin_sessions WHERE token_hash = ?', [tokenHash]);
    return false;
  }
  return true;
}

export async function bootstrapAdmin(
  db: DbAdapter,
  env: SecurityEnv,
  payload: unknown
): Promise<{ token: string }> {
  if (env.adminPasscode && env.adminPasscode.trim().length > 0) {
    throw new AppError(403, 'Quản trị đã được cấu hình qua biến môi trường máy chủ');
  }
  const existing = await db.first<{ id: number }>(
    'SELECT id FROM admin_credentials WHERE id = 1'
  );
  if (existing) {
    throw new AppError(409, 'Mật khẩu quản trị đã được thiết lập trước đó');
  }

  const parsed = AdminBootstrapSchema.safeParse(payload);
  if (!parsed.success) {
    throw new AppError(400, parsed.error.issues[0]?.message ?? 'Mật khẩu không hợp lệ');
  }

  const salt = randomBytes(16).toString('hex');
  const passwordHash = hashPasswordScrypt(parsed.data.password, salt);

  const res = await db.run(
    'INSERT OR IGNORE INTO admin_credentials (id, password_hash, salt) VALUES (1, ?, ?)',
    [passwordHash, salt]
  );
  if (res.changes !== 1) {
    throw new AppError(409, 'Mật khẩu quản trị đã được thiết lập trước đó');
  }

  const token = await issueAdminToken(db, env);
  await recordAudit(
    db,
    'ADMIN_CLAIMED',
    'admin-bootstrap',
    'Khởi tạo mật khẩu quản trị lần đầu (scrypt + salt)'
  );
  return { token };
}

export async function loginAdmin(
  db: DbAdapter,
  env: SecurityEnv,
  payload: unknown
): Promise<{ token: string }> {
  const parsed = AdminLoginSchema.safeParse(payload);
  if (!parsed.success) {
    throw new AppError(400, parsed.error.issues[0]?.message ?? 'Vui lòng nhập mật khẩu');
  }

  const envPass = env.adminPasscode?.trim();
  if (envPass && envPass.length > 0) {
    if (!safeEqualStrings(parsed.data.password, envPass)) {
      await recordAudit(db, 'ADMIN_LOGIN_FAILED', 'unknown', 'Sai mật khẩu quản trị');
      throw new AppError(401, 'Mật khẩu quản trị không chính xác');
    }
    const token = await issueAdminToken(db, env);
    await recordAudit(db, 'ADMIN_LOGIN', 'admin', 'Đăng nhập quản trị thành công');
    return { token };
  }

  const cred = await db.first<AdminCredentialRow>(
    'SELECT password_hash, salt FROM admin_credentials WHERE id = 1'
  );
  if (!cred) {
    throw new AppError(412, 'Chưa thiết lập mật khẩu quản trị lần đầu');
  }

  const derived = hashPasswordScrypt(parsed.data.password, cred.salt);
  const valid = timingSafeEqual(
    Buffer.from(derived, 'hex'),
    Buffer.from(cred.password_hash, 'hex')
  );
  if (!valid) {
    await recordAudit(db, 'ADMIN_LOGIN_FAILED', 'unknown', 'Sai mật khẩu quản trị');
    throw new AppError(401, 'Mật khẩu quản trị không chính xác');
  }

  const token = await issueAdminToken(db, env);
  await recordAudit(db, 'ADMIN_LOGIN', 'admin', 'Đăng nhập quản trị thành công');
  return { token };
}

export async function logoutAdmin(
  db: DbAdapter,
  env: SecurityEnv,
  bearerToken?: string
): Promise<void> {
  if (!bearerToken) return;
  const tokenHash = hashToken(bearerToken, env.sessionSecret);
  await db.run('DELETE FROM admin_sessions WHERE token_hash = ?', [tokenHash]);
}

export async function listAdminOrders(db: DbAdapter): Promise<AdminOrderView[]> {
  const orders = await db.all<OrderRow>(
    'SELECT * FROM orders ORDER BY created_at DESC LIMIT 50'
  );
  if (orders.length === 0) return [];

  const items = await db.all<OrderItemRow & { order_code: string }>(
    'SELECT order_code, product_id, product_name, variant_sku, variant_label, unit_price_vnd, quantity, line_total_vnd FROM order_items ORDER BY id ASC'
  );

  const itemsMap = new Map<string, OrderItemRecord[]>();
  for (const row of items) {
    const list = itemsMap.get(row.order_code) ?? [];
    list.push({
      productId: row.product_id,
      productName: row.product_name,
      variantSku: row.variant_sku,
      variantLabel: row.variant_label,
      unitPriceVnd: row.unit_price_vnd,
      quantity: row.quantity,
      lineTotalVnd: row.line_total_vnd,
    });
    itemsMap.set(row.order_code, list);
  }

  return orders.map((o) => ({
    orderCode: o.order_code,
    customerName: o.customer_name,
    phone: o.phone,
    phoneMasked: maskPhone(o.phone),
    email: o.email,
    address: o.address,
    wardDistrict: o.ward_district,
    city: o.city,
    addressSummary: `${o.ward_district}, ${o.city}`,
    paymentMethod: o.payment_method,
    note: o.note,
    subtotalVnd: o.subtotal_vnd,
    shippingFeeVnd: o.shipping_fee_vnd,
    totalVnd: o.total_vnd,
    status: o.status,
    createdAt: o.created_at,
    updatedAt: o.updated_at,
    items: itemsMap.get(o.order_code) ?? [],
  }));
}

export async function updateOrderStatus(
  db: DbAdapter,
  orderCode: string,
  payload: unknown
): Promise<{ orderCode: string; status: string }> {
  const cleanCode = orderCode.trim().toUpperCase();
  if (!/^NA-[A-Z0-9]{6,10}$/.test(cleanCode)) {
    throw new AppError(400, 'Mã đơn hàng không hợp lệ');
  }

  const parsed = UpdateOrderStatusSchema.safeParse(payload);
  if (!parsed.success) {
    throw new AppError(400, 'Trạng thái đơn hàng không hợp lệ');
  }

  const res = await db.run(
    "UPDATE orders SET status = ?, updated_at = datetime('now') WHERE order_code = ?",
    [parsed.data.status, cleanCode]
  );
  if (res.changes !== 1) {
    throw new AppError(404, 'Không tìm thấy đơn hàng');
  }

  await recordAudit(
    db,
    'ORDER_STATUS_UPDATED',
    'admin',
    `Cập nhật đơn ${cleanCode} -> ${parsed.data.status}`
  );

  return { orderCode: cleanCode, status: parsed.data.status };
}

export async function updateVariantInventory(
  db: DbAdapter,
  sku: string,
  payload: unknown
): Promise<ProductVariant> {
  const cleanSku = sku.trim().toUpperCase();
  if (!/^[A-Z0-9-]{3,32}$/.test(cleanSku)) {
    throw new AppError(400, 'Mã SKU không hợp lệ');
  }

  const parsed = UpdateVariantSchema.safeParse(payload);
  if (!parsed.success) {
    throw new AppError(400, 'Giá hoặc tồn kho không hợp lệ');
  }

  const existing = await db.first<VariantRow>(
    'SELECT sku, product_id, label, weight_label, price_vnd, stock, sort_order FROM product_variants WHERE sku = ?',
    [cleanSku]
  );
  if (!existing) {
    throw new AppError(404, 'Không tìm thấy phân loại sản phẩm');
  }

  const nextPrice = parsed.data.priceVnd ?? existing.price_vnd;
  const nextStock = parsed.data.stock ?? existing.stock;

  await db.run('UPDATE product_variants SET price_vnd = ?, stock = ? WHERE sku = ?', [
    nextPrice,
    nextStock,
    cleanSku,
  ]);

  await recordAudit(
    db,
    'INVENTORY_UPDATED',
    'admin',
    `Cập nhật SKU ${cleanSku}: giá ${nextPrice.toLocaleString('vi-VN')} ₫, tồn kho ${nextStock}`
  );

  return {
    sku: existing.sku,
    productId: existing.product_id,
    label: existing.label,
    weightLabel: existing.weight_label,
    priceVnd: nextPrice,
    stock: nextStock,
    sortOrder: existing.sort_order,
  };
}

export async function listSecurityAuditLogs(db: DbAdapter): Promise<SecurityAuditLog[]> {
  const rows = await db.all<AuditLogRow>(
    'SELECT id, event_type, actor, summary, created_at FROM security_audit_logs ORDER BY id DESC LIMIT 25'
  );
  return rows.map((r) => ({
    id: r.id,
    eventType: r.event_type,
    actor: r.actor,
    summary: r.summary,
    createdAt: r.created_at,
  }));
}
