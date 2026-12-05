import type { OrderStatus, PaymentMethod, ProductCategory } from '../../shared/types.ts';

export function formatVnd(amount: number): string {
  return `${amount.toLocaleString('vi-VN')} ₫`;
}

export function getCategoryLabel(category: ProductCategory): string {
  switch (category) {
    case 'fresh':
      return 'Nấm tươi';
    case 'dried':
      return 'Sấy thăng hoa & Khô';
    case 'processed':
      return 'Chế biến & Trà nấm';
  }
}

export function getPaymentMethodLabel(method: PaymentMethod): string {
  return method === 'cod'
    ? 'Thanh toán khi nhận hàng (COD)'
    : 'Chuyển khoản ngân hàng';
}

export function getOrderStatusLabel(status: OrderStatus): string {
  switch (status) {
    case 'pending':
      return 'Chờ xác nhận';
    case 'packing':
      return 'Đang đóng gói';
    case 'shipping':
      return 'Đang giao hàng';
    case 'completed':
      return 'Đã hoàn tất';
    case 'cancelled':
      return 'Đã hủy';
  }
}

export function getOrderStatusTone(status: OrderStatus): string {
  switch (status) {
    case 'pending':
      return 'text-[#9A5B13] border-[#E7D8C1] bg-[#FAF6EF]';
    case 'packing':
      return 'text-[#1E40AF] border-[#CBD5E1] bg-[#F1F5F9]';
    case 'shipping':
      return 'text-[#1B4332] border-[#C7DDD2] bg-[#EFF6F2]';
    case 'completed':
      return 'text-[#14532D] border-[#BBF7D0] bg-[#F0FDF4]';
    case 'cancelled':
      return 'text-[#991B1B] border-[#FECACA] bg-[#FEF2F2]';
  }
}
