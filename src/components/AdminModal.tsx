import { KeyRound, LogOut, ShieldCheck, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type {
  AdminOrderView,
  AdminStatusResponse,
  OrderStatus,
  Product,
  SecurityAuditLog,
} from '../../shared/types.ts';
import {
  bootstrapAdminPassword,
  fetchAdminOrders,
  fetchAdminStatus,
  fetchSecurityAuditLogs,
  loginAdminPassword,
  logoutAdminSession,
  patchOrderStatus,
  patchVariantInventory,
} from '../lib/api.ts';
import {
  formatVnd,
  getOrderStatusLabel,
  getOrderStatusTone,
  getPaymentMethodLabel,
} from '../lib/format.ts';

interface AdminModalProps {
  open: boolean;
  adminToken: string | null;
  products: Product[];
  onTokenChange: (token: string | null) => void;
  onInventoryUpdated: () => void;
  onClose: () => void;
}

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  'pending',
  'packing',
  'shipping',
  'completed',
  'cancelled',
];

export function AdminModal({
  open,
  adminToken,
  products,
  onTokenChange,
  onInventoryUpdated,
  onClose,
}: AdminModalProps) {
  const [status, setStatus] = useState<AdminStatusResponse | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(false);

  const [activeTab, setActiveTab] = useState<'orders' | 'inventory' | 'security'>('orders');
  const [orders, setOrders] = useState<AdminOrderView[]>([]);
  const [auditLogs, setAuditLogs] = useState<SecurityAuditLog[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const [draftStock, setDraftStock] = useState<Record<string, string>>({});
  const [draftPrice, setDraftPrice] = useState<Record<string, string>>({});

  const refreshStatus = useCallback(async () => {
    try {
      const s = await fetchAdminStatus(adminToken ?? undefined);
      setStatus(s);
      if (!s.authenticated && adminToken) {
        onTokenChange(null);
      }
    } catch {
      setStatus(null);
    }
  }, [adminToken, onTokenChange]);

  const loadWorkspaceData = useCallback(async (token: string) => {
    setLoadingData(true);
    try {
      const [orderList, logs] = await Promise.all([
        fetchAdminOrders(token),
        fetchSecurityAuditLogs(token),
      ]);
      setOrders(orderList);
      setAuditLogs(logs);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Không thể tải dữ liệu quản trị');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setAuthError(null);
    setActionNotice(null);
    void refreshStatus();
  }, [open, refreshStatus]);

  useEffect(() => {
    if (!open || !adminToken) return;
    void loadWorkspaceData(adminToken);
  }, [open, adminToken, loadWorkspaceData]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleBootstrap(e: FormEvent) {
    e.preventDefault();
    if (password !== confirmPassword) {
      setAuthError('Mật khẩu xác nhận không khớp');
      return;
    }
    setLoadingAuth(true);
    setAuthError(null);
    try {
      const token = await bootstrapAdminPassword(password);
      onTokenChange(token);
      setPassword('');
      setConfirmPassword('');
      await refreshStatus();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Không thể khởi tạo mật khẩu');
    } finally {
      setLoadingAuth(false);
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoadingAuth(true);
    setAuthError(null);
    try {
      const token = await loginAdminPassword(password);
      onTokenChange(token);
      setPassword('');
      await refreshStatus();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Đăng nhập thất bại');
    } finally {
      setLoadingAuth(false);
    }
  }

  async function handleLogout() {
    if (adminToken) {
      await logoutAdminSession(adminToken).catch(() => {});
    }
    onTokenChange(null);
    setOrders([]);
    setAuditLogs([]);
    await refreshStatus();
  }

  async function handleStatusUpdate(orderCode: string, nextStatus: OrderStatus) {
    if (!adminToken) return;
    setActionNotice(null);
    try {
      await patchOrderStatus(adminToken, orderCode, nextStatus);
      setOrders((prev) =>
        prev.map((o) => (o.orderCode === orderCode ? { ...o, status: nextStatus } : o))
      );
      const logs = await fetchSecurityAuditLogs(adminToken);
      setAuditLogs(logs);
      setActionNotice(`Đã cập nhật đơn ${orderCode} sang "${getOrderStatusLabel(nextStatus)}".`);
    } catch (err) {
      setActionNotice(err instanceof Error ? err.message : 'Cập nhật đơn thất bại');
    }
  }

  async function handleSaveVariant(sku: string, fallbackPrice: number, fallbackStock: number) {
    if (!adminToken) return;
    const priceNum = Number(draftPrice[sku] ?? fallbackPrice);
    const stockNum = Number(draftStock[sku] ?? fallbackStock);
    if (!Number.isInteger(priceNum) || priceNum < 10000 || !Number.isInteger(stockNum) || stockNum < 0) {
      setActionNotice('Giá phải >= 10.000 ₫ và tồn kho là số nguyên không âm.');
      return;
    }

    try {
      await patchVariantInventory(adminToken, sku, {
        priceVnd: priceNum,
        stock: stockNum,
      });
      onInventoryUpdated();
      const logs = await fetchSecurityAuditLogs(adminToken);
      setAuditLogs(logs);
      setActionNotice(`Đã lưu giá và tồn kho mới cho mã ${sku}.`);
    } catch (err) {
      setActionNotice(err instanceof Error ? err.message : 'Cập nhật tồn kho thất bại');
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quản trị cửa hàng và bảo mật Cloudflare D1"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-5xl flex-col border border-[#E2E2DC] bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2E2DC] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#1B4332]" aria-hidden="true" />
            <h2 className="font-display text-2xl font-bold text-[#18181B]">
              Quản trị Nhà Nấm Á Âu
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {adminToken && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E2E2DC] px-3 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#EFEFEA] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Đăng xuất</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bảng quản trị"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E2DC] text-[#18181B] hover:bg-[#EFEFEA] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {!adminToken || !status?.authenticated ? (
            <div className="mx-auto max-w-md border border-[#E2E2DC] bg-[#F7F7F5] p-6">
              {status?.needsBootstrap ? (
                <form onSubmit={handleBootstrap} className="space-y-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#18181B]">
                    <KeyRound className="h-4 w-4 text-[#1B4332]" aria-hidden="true" />
                    <h3>Thiết lập mật khẩu quản trị lần đầu</h3>
                  </div>
                  <p className="text-xs leading-relaxed text-[#52525B]">
                    Biến môi trường <span className="font-mono">ADMIN_PASSCODE</span> chưa được
                    cấu hình. Hãy tạo mật khẩu quản trị riêng (tối thiểu 10 ký tự). Mật khẩu sẽ
                    được băm bằng <span className="font-mono">scrypt + salt</span> và khóa cổng khởi
                    tạo ngay sau khi lưu.
                  </p>

                  {authError && (
                    <p className="border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
                      {authError}
                    </p>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-[#3F3F46]">
                      Mật khẩu quản trị mới *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={10}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Tối thiểu 10 ký tự"
                      className="mt-1 min-h-[40px] w-full rounded-lg border border-[#E2E2DC] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#3F3F46]">
                      Xác nhận mật khẩu *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={10}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Nhập lại mật khẩu"
                      className="mt-1 min-h-[40px] w-full rounded-lg border border-[#E2E2DC] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loadingAuth}
                    className="min-h-[42px] w-full rounded-lg bg-[#1B4332] px-4 py-2 text-sm font-medium text-white hover:bg-[#143326] disabled:bg-[#71717A] cursor-pointer"
                  >
                    {loadingAuth ? 'Đang lưu...' : 'Tạo mật khẩu & Đăng nhập'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#18181B]">
                    <KeyRound className="h-4 w-4 text-[#1B4332]" aria-hidden="true" />
                    <h3>Đăng nhập quản trị viên</h3>
                  </div>
                  <p className="text-xs leading-relaxed text-[#52525B]">
                    Phiên đăng nhập sử dụng mã thông báo <span className="font-mono">Bearer</span>{' '}
                    chỉ lưu trong bộ nhớ tạm thời (không lưu vào localStorage).
                  </p>

                  {authError && (
                    <p className="border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
                      {authError}
                    </p>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-[#3F3F46]">
                      Mật khẩu quản trị
                    </label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Nhập mật khẩu"
                      className="mt-1 min-h-[40px] w-full rounded-lg border border-[#E2E2DC] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loadingAuth}
                    className="min-h-[42px] w-full rounded-lg bg-[#1B4332] px-4 py-2 text-sm font-medium text-white hover:bg-[#143326] disabled:bg-[#71717A] cursor-pointer"
                  >
                    {loadingAuth ? 'Đang xác thực...' : 'Đăng nhập'}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E2DC] pb-4">
                <div className="flex items-center gap-1 rounded-lg bg-[#EFEFEA] p-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                      activeTab === 'orders'
                        ? 'bg-white text-[#18181B] shadow-xs'
                        : 'text-[#52525B] hover:text-[#18181B]'
                    }`}
                  >
                    Đơn hàng ({orders.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('inventory')}
                    className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                      activeTab === 'inventory'
                        ? 'bg-white text-[#18181B] shadow-xs'
                        : 'text-[#52525B] hover:text-[#18181B]'
                    }`}
                  >
                    Tồn kho &amp; Giá
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('security')}
                    className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                      activeTab === 'security'
                        ? 'bg-white text-[#18181B] shadow-xs'
                        : 'text-[#52525B] hover:text-[#18181B]'
                    }`}
                  >
                    Bảo mật &amp; Cloudflare D1
                  </button>
                </div>

                <span className="font-mono text-xs text-[#52525B]">
                  Engine: {status.runtime}
                </span>
              </div>

              {actionNotice && (
                <div className="border border-[#C7DDD2] bg-[#EFF6F2] px-4 py-2.5 text-xs text-[#1B4332]">
                  {actionNotice}
                </div>
              )}

              {loadingData ? (
                <p className="py-10 text-center text-sm text-[#52525B]">
                  Đang tải dữ liệu từ cơ sở dữ liệu...
                </p>
              ) : activeTab === 'orders' ? (
                orders.length === 0 ? (
                  <div className="border border-[#E2E2DC] bg-[#F7F7F5] p-8 text-center text-sm text-[#52525B]">
                    Chưa có đơn hàng nào được ghi nhận.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orders.map((order) => (
                      <div
                        key={order.orderCode}
                        className="border border-[#E2E2DC] bg-white p-4 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEFEA] pb-3">
                          <div>
                            <span className="font-mono text-sm font-semibold text-[#18181B]">
                              {order.orderCode}
                            </span>
                            <span className="mx-2 text-[#A1A1AA]">·</span>
                            <span className="text-[#52525B]">{order.createdAt}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span
                              className={`border px-2 py-0.5 font-medium ${getOrderStatusTone(
                                order.status
                              )}`}
                            >
                              {getOrderStatusLabel(order.status)}
                            </span>
                            <select
                              aria-label={`Cập nhật trạng thái đơn ${order.orderCode}`}
                              value={order.status}
                              onChange={(e) =>
                                void handleStatusUpdate(
                                  order.orderCode,
                                  e.target.value as OrderStatus
                                )
                              }
                              className="min-h-[34px] rounded-md border border-[#E2E2DC] bg-[#F7F7F5] px-2 text-xs text-[#18181B]"
                            >
                              {ORDER_STATUS_OPTIONS.map((st) => (
                                <option key={st} value={st}>
                                  {getOrderStatusLabel(st)}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                          <div className="space-y-1 text-[#3F3F46]">
                            <p className="font-medium text-[#18181B]">
                              {order.customerName} ·{' '}
                              <span className="font-mono">{order.phone}</span>
                            </p>
                            <p>
                              {order.address}, {order.wardDistrict}, {order.city}
                            </p>
                            <p className="text-[#52525B]">
                              {getPaymentMethodLabel(order.paymentMethod)}
                              {order.note ? ` · Ghi chú: ${order.note}` : ''}
                            </p>
                          </div>

                          <div className="space-y-1">
                            {order.items.map((item) => (
                              <div
                                key={item.variantSku}
                                className="flex justify-between text-[#3F3F46]"
                              >
                                <span>
                                  {item.productName} ({item.variantLabel}) × {item.quantity}
                                </span>
                                <span className="font-mono tabular-nums">
                                  {formatVnd(item.lineTotalVnd)}
                                </span>
                              </div>
                            ))}
                            <div className="flex justify-between border-t border-[#EFEFEA] pt-1.5 font-semibold text-[#18181B]">
                              <span>Tổng đơn</span>
                              <span className="font-mono tabular-nums">
                                {formatVnd(order.totalVnd)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : activeTab === 'inventory' ? (
                <div className="overflow-x-auto border border-[#E2E2DC]">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E2E2DC] bg-[#F7F7F5] text-[#52525B]">
                      <tr>
                        <th className="px-4 py-3 font-medium">SKU</th>
                        <th className="px-4 py-3 font-medium">Sản phẩm / Quy cách</th>
                        <th className="px-4 py-3 font-medium">Giá bán (VNĐ)</th>
                        <th className="px-4 py-3 font-medium">Tồn kho</th>
                        <th className="px-4 py-3 text-right font-medium">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEFEA]">
                      {products.flatMap((product) =>
                        product.variants.map((v) => (
                          <tr key={v.sku}>
                            <td className="px-4 py-3 font-mono text-[#18181B]">{v.sku}</td>
                            <td className="px-4 py-3">
                              <p className="font-medium text-[#18181B]">{product.name}</p>
                              <p className="text-[#71717A]">{v.label}</p>
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="number"
                                min={10000}
                                step={1000}
                                defaultValue={v.priceVnd}
                                onChange={(e) =>
                                  setDraftPrice((prev) => ({ ...prev, [v.sku]: e.target.value }))
                                }
                                className="w-32 rounded-md border border-[#E2E2DC] px-2.5 py-1.5 font-mono tabular-nums text-[#18181B]"
                              />
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="number"
                                min={0}
                                max={10000}
                                defaultValue={v.stock}
                                onChange={(e) =>
                                  setDraftStock((prev) => ({ ...prev, [v.sku]: e.target.value }))
                                }
                                className="w-20 rounded-md border border-[#E2E2DC] px-2.5 py-1.5 font-mono tabular-nums text-[#18181B]"
                              />
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => void handleSaveVariant(v.sku, v.priceVnd, v.stock)}
                                className="min-h-[34px] rounded-md bg-[#1B4332] px-3 py-1.5 font-medium text-white hover:bg-[#143326] cursor-pointer"
                              >
                                Lưu
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="border border-[#E2E2DC] bg-[#F7F7F5] p-4 text-xs">
                      <p className="font-semibold text-[#18181B]">
                        Cấu hình triển khai Cloudflare Pages + D1
                      </p>
                      <ul className="mt-2 space-y-1.5 text-[#3F3F46]">
                        <li>
                          Tệp định tuyến Edge: <span className="font-mono">functions/api/[[route]].ts</span>
                        </li>
                        <li>
                          Schema &amp; Seed D1: <span className="font-mono">db/schema.sql</span>,{' '}
                          <span className="font-mono">db/seed.sql</span>
                        </li>
                        <li>
                          Security Headers: <span className="font-mono">public/_headers</span> (CSP,
                          HSTS, nosniff)
                        </li>
                      </ul>
                    </div>

                    <div className="border border-[#E2E2DC] bg-[#F7F7F5] p-4 text-xs">
                      <p className="font-semibold text-[#18181B]">
                        Các lớp phòng vệ đã kích hoạt
                      </p>
                      <ul className="mt-2 space-y-1.5 text-[#3F3F46]">
                        <li>Truy vấn SQL tham số hóa 100% chống SQL Injection</li>
                        <li>Định giá &amp; kiểm tra tồn kho nguyên tử phía máy chủ</li>
                        <li>Giới hạn tần suất (Rate Limiting) và xác thực Origin đồng nhất</li>
                      </ul>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-[#18181B]">
                      Nhật ký sự kiện bảo mật &amp; giao dịch gần đây
                    </h4>
                    <div className="mt-2 overflow-x-auto border border-[#E2E2DC]">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-[#E2E2DC] bg-[#F7F7F5] text-[#52525B]">
                          <tr>
                            <th className="px-4 py-2.5 font-medium">Thời gian</th>
                            <th className="px-4 py-2.5 font-medium">Sự kiện</th>
                            <th className="px-4 py-2.5 font-medium">Chi tiết</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EFEFEA]">
                          {auditLogs.map((log) => (
                            <tr key={log.id}>
                              <td className="px-4 py-2.5 font-mono text-[#71717A] whitespace-nowrap">
                                {log.createdAt}
                              </td>
                              <td className="px-4 py-2.5 font-mono text-[#18181B]">
                                {log.eventType}
                              </td>
                              <td className="px-4 py-2.5 text-[#3F3F46]">{log.summary}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
