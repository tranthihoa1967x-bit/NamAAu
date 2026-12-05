import { z } from 'zod';

export type ProductCategory = 'fresh' | 'dried' | 'processed';
export type PaymentMethod = 'cod' | 'bank_transfer';
export type OrderStatus = 'pending' | 'packing' | 'shipping' | 'completed' | 'cancelled';

export interface ProductVariant {
  sku: string;
  productId: string;
  label: string;
  weightLabel: string;
  priceVnd: number;
  stock: number;
  sortOrder: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  latinName: string;
  category: ProductCategory;
  origin: string;
  shortDescription: string;
  botanicalNotes: string;
  usageGuide: string;
  imageKey: string;
  featuredNote: string | null;
  variants: ProductVariant[];
}

export interface OrderItemRecord {
  productId: string;
  productName: string;
  variantSku: string;
  variantLabel: string;
  unitPriceVnd: number;
  quantity: number;
  lineTotalVnd: number;
}

export interface OrderPublicView {
  orderCode: string;
  customerName: string;
  phoneMasked: string;
  addressSummary: string;
  paymentMethod: PaymentMethod;
  subtotalVnd: number;
  shippingFeeVnd: number;
  totalVnd: number;
  status: OrderStatus;
  createdAt: string;
  items: OrderItemRecord[];
}

export interface AdminOrderView extends OrderPublicView {
  phone: string;
  email: string;
  address: string;
  wardDistrict: string;
  city: string;
  note: string;
  updatedAt: string;
}

export interface SecurityAuditLog {
  id: number;
  eventType: string;
  actor: string;
  summary: string;
  createdAt: string;
}

export interface AdminStatusResponse {
  configured: boolean;
  hasEnvPasscode: boolean;
  needsBootstrap: boolean;
  authenticated: boolean;
  runtime: 'cloudflare-d1' | 'local-sqlite';
}

export const FREE_SHIPPING_THRESHOLD_VND = 800000;
export const STANDARD_SHIPPING_FEE_VND = 30000;

export const CreateOrderSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, 'Vui lòng nhập họ và tên (tối thiểu 2 ký tự)')
    .max(80, 'Họ tên tối đa 80 ký tự'),
  phone: z
    .string()
    .trim()
    .transform((val) => val.replace(/[\s.-]/g, ''))
    .refine(
      (val) => /^(0|\+84)[35789]\d{8}$/.test(val),
      'Số điện thoại Việt Nam không hợp lệ (ví dụ: 0912345678)'
    ),
  email: z
    .string()
    .trim()
    .max(120, 'Email tối đa 120 ký tự')
    .refine((val) => val === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), 'Email không hợp lệ')
    .optional()
    .default(''),
  address: z
    .string()
    .trim()
    .min(5, 'Vui lòng nhập địa chỉ giao hàng cụ thể')
    .max(180, 'Địa chỉ tối đa 180 ký tự'),
  wardDistrict: z
    .string()
    .trim()
    .min(2, 'Vui lòng nhập Phường/Xã, Quận/Huyện')
    .max(100, 'Phường/Quận tối đa 100 ký tự'),
  city: z
    .string()
    .trim()
    .min(2, 'Vui lòng nhập Tỉnh/Thành phố')
    .max(60, 'Tỉnh/Thành phố tối đa 60 ký tự'),
  paymentMethod: z.enum(['cod', 'bank_transfer']),
  note: z.string().trim().max(240, 'Ghi chú tối đa 240 ký tự').optional().default(''),
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1).max(64),
        variantSku: z.string().trim().min(1).max(64),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1, 'Giỏ hàng không được để trống')
    .max(20, 'Tối đa 20 dòng sản phẩm trong một đơn'),
});

export const OrderLookupSchema = z.object({
  orderCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^NA-[A-Z0-9]{6,10}$/, 'Mã đơn hàng có định dạng NA-XXXXXX'),
  phoneLast4: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'Vui lòng nhập đúng 4 chữ số cuối của số điện thoại'),
});

export const AdminBootstrapSchema = z.object({
  password: z
    .string()
    .min(10, 'Mật khẩu quản trị cần tối thiểu 10 ký tự')
    .max(128, 'Mật khẩu tối đa 128 ký tự'),
});

export const AdminLoginSchema = z.object({
  password: z.string().min(1, 'Vui lòng nhập mật khẩu').max(128),
});

export const UpdateOrderStatusSchema = z.object({
  status: z.enum(['pending', 'packing', 'shipping', 'completed', 'cancelled']),
});

export const UpdateVariantSchema = z.object({
  priceVnd: z.number().int().min(10000).max(50000000).optional(),
  stock: z.number().int().min(0).max(10000).optional(),
});
