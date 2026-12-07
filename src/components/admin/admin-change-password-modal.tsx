"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";

interface AdminChangePasswordModalProps {
  open: boolean;
  onClose: () => void;
}

export function AdminChangePasswordModal({
  open,
  onClose,
}: AdminChangePasswordModalProps) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!open) return null;

  function handleClose() {
    setNewPassword("");
    setConfirmPassword("");
    setError(null);
    setSuccess(null);
    onClose();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (newPassword.length < 6) {
      setError("Mật khẩu mới phải có tối thiểu 6 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "password", newPassword }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Đổi mật khẩu thất bại.");
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setSuccess(json.message ?? "Cập nhật mật khẩu thành công.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-change-pw-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div className="w-full max-w-md overflow-hidden rounded-lg bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <h2 id="modal-change-pw-title" className="text-base font-bold text-slate-800">
            Đổi mật khẩu
          </h2>
          <button
            type="button"
            aria-label="Đóng"
            onClick={handleClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-5">
          {error && (
            <p className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </p>
          )}
          {success && (
            <p className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              {success}
            </p>
          )}

          <div>
            <label
              htmlFor="admin-quick-new-pw"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Mật khẩu mới <span className="text-rose-600">*</span>
            </label>
            <input
              id="admin-quick-new-pw"
              type="password"
              required
              minLength={6}
              placeholder="********"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-admin-green"
            />
          </div>

          <div>
            <label
              htmlFor="admin-quick-confirm-pw"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Xác nhận mật khẩu mới <span className="text-rose-600">*</span>
            </label>
            <input
              id="admin-quick-confirm-pw"
              type="password"
              required
              minLength={6}
              placeholder="********"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-admin-green"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-3">
            <button
              type="submit"
              disabled={saving}
              className="nz-btn-green px-4 py-1.5 text-sm font-semibold disabled:opacity-60"
            >
              {saving ? "Đang cập nhật..." : "Cập nhật"}
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="rounded border border-slate-300 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Đóng
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
