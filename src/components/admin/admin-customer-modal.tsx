"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Save, X } from "lucide-react";

export interface AdminCustomerItem {
  id: string;
  username: string | null;
  full_name: string | null;
  email: string;
  phone_number: string | null;
  address: string | null;
  company_name: string | null;
  company_field: string | null;
  company_quota: number;
  status: 0 | 1 | 2;
  companies: Array<{ id: string; name: string; business_field: string | null }>;
  sub_users: Array<{
    id: string;
    full_name: string | null;
    email: string;
    status: number;
  }>;
}

interface AdminCustomerModalProps {
  open: boolean;
  editing: AdminCustomerItem | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    fullName: string;
    email: string;
    password?: string;
    phoneNumber: string | null;
    address: string | null;
    companyName: string | null;
    companyField: string | null;
    companyQuota: number;
    status: 0 | 1 | 2;
  }) => Promise<void>;
}

export function AdminCustomerModal({
  open,
  editing,
  saving,
  onClose,
  onSubmit,
}: AdminCustomerModalProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [address, setAddress] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [companyField, setCompanyField] = useState("");
  const [companyQuota, setCompanyQuota] = useState("5");
  const [statusVal, setStatusVal] = useState<"0" | "1" | "2">("1");

  useEffect(() => {
    if (!open) return;
    setPassword("");
    if (editing) {
      setFullName(editing.full_name ?? editing.username ?? "");
      setEmail(editing.email);
      setPhoneNumber(editing.phone_number ?? "");
      setAddress(editing.address ?? "");
      setCompanyName(editing.company_name ?? "");
      setCompanyField(editing.company_field ?? "");
      setCompanyQuota(String(editing.company_quota));
      setStatusVal(String(editing.status) as "0" | "1" | "2");
    } else {
      setFullName("");
      setEmail("");
      setPhoneNumber("");
      setAddress("");
      setCompanyName("");
      setCompanyField("");
      setCompanyQuota("5");
      setStatusVal("1");
    }
  }, [open, editing]);

  if (!open) return null;

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    await onSubmit({
      fullName,
      email,
      ...(password.trim() ? { password: password.trim() } : {}),
      phoneNumber: phoneNumber || null,
      address: address || null,
      companyName: companyName || null,
      companyField: companyField || null,
      companyQuota: Number(companyQuota) || 0,
      status: Number(statusVal) as 0 | 1 | 2,
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">
            {editing ? "Cập nhật thông tin khách hàng" : "Thêm khách hàng mới"}
          </h2>
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <form
          onSubmit={(e) => void handleFormSubmit(e)}
          className="space-y-4 p-5 text-xs"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold text-slate-700">
                Tên khách hàng / Doanh nghiệp *
              </label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                Email *
              </label>
              <input
                required
                type="email"
                disabled={Boolean(editing)}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-emerald-500 disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                Số điện thoại
              </label>
              <input
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                Hạn mức cơ sở (company_quota)
              </label>
              <input
                type="number"
                min={0}
                max={500}
                value={companyQuota}
                onChange={(e) => setCompanyQuota(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                Trạng thái
              </label>
              <select
                value={statusVal}
                onChange={(e) => setStatusVal(e.target.value as "0" | "1" | "2")}
                className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-emerald-500"
              >
                <option value="1">Kích hoạt</option>
                <option value="0">Chưa kích hoạt</option>
                <option value="2">Khóa tài khoản</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                Đơn vị công tác / Công ty
              </label>
              <input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                Lĩnh vực hoạt động
              </label>
              <input
                value={companyField}
                onChange={(e) => setCompanyField(e.target.value)}
                placeholder="VD: Sản xuất xi măng, Thép..."
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold text-slate-700">
                {editing ? "Đổi mật khẩu mới (để trống nếu giữ nguyên)" : "Mật khẩu đăng nhập *"}
              </label>
              <input
                type="password"
                required={!editing}
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={editing ? "Nhập mật khẩu mới tối thiểu 6 ký tự..." : "Tối thiểu 6 ký tự"}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold text-slate-700">
                Địa chỉ
              </label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-emerald-500"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={saving}
              className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-semibold"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Đang lưu..." : editing ? "Lưu cập nhật" : "Thêm khách hàng"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
