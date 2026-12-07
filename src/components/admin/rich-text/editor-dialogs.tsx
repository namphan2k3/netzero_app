"use client";

import { useRef, useState } from "react";
import { Upload, X } from "lucide-react";
import {
  buildImageHtml,
  buildTableHtml,
  normalizeEmbedUrl,
  SPECIAL_CHARS,
} from "./editor-constants";

export function LinkInsertBar({
  onInsert,
  onClose,
}: {
  onInsert: (url: string, label: string, newTab: boolean) => void;
  onClose: () => void;
}) {
  const [url, setUrl] = useState("https://");
  const [label, setLabel] = useState("");
  const [newTab, setNewTab] = useState(true);

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-emerald-50/70 px-3 py-2 text-xs">
      <input
        type="url"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="https://netzero2050.vn/..."
        className="h-8 min-w-[200px] flex-1 rounded border border-slate-300 bg-white px-2.5 text-xs outline-none focus:border-admin-green"
      />
      <input
        type="text"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="Văn bản hiển thị (tuỳ chọn)"
        className="h-8 w-44 rounded border border-slate-300 bg-white px-2.5 text-xs outline-none focus:border-admin-green"
      />
      <label className="inline-flex items-center gap-1 text-slate-700">
        <input
          type="checkbox"
          checked={newTab}
          onChange={(e) => setNewTab(e.target.checked)}
        />
        Mở tab mới
      </label>
      <button
        type="button"
        onClick={() => onInsert(url, label, newTab)}
        className="rounded bg-admin-green px-3 py-1.5 text-xs font-semibold text-white hover:bg-admin-green-dark"
      >
        Gắn liên kết
      </button>
      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng"
        className="rounded p-1 text-slate-500 hover:bg-slate-200"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function TableInsertBar({
  onInsertHtml,
  onClose,
}: {
  onInsertHtml: (html: string) => void;
  onClose: () => void;
}) {
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(3);
  const [withHeader, setWithHeader] = useState(true);
  const [withBorder, setWithBorder] = useState(true);
  const [fullWidth, setFullWidth] = useState(true);

  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-sky-50/70 px-3 py-2 text-xs text-slate-700">
      <label className="inline-flex items-center gap-1">
        Dòng:
        <input
          type="number"
          min={1}
          max={20}
          value={rows}
          onChange={(e) => setRows(Number(e.target.value) || 2)}
          className="h-7 w-14 rounded border border-slate-300 bg-white px-1.5 text-center"
        />
      </label>
      <label className="inline-flex items-center gap-1">
        Cột:
        <input
          type="number"
          min={1}
          max={10}
          value={cols}
          onChange={(e) => setCols(Number(e.target.value) || 2)}
          className="h-7 w-14 rounded border border-slate-300 bg-white px-1.5 text-center"
        />
      </label>
      <label className="inline-flex items-center gap-1">
        <input
          type="checkbox"
          checked={withHeader}
          onChange={(e) => setWithHeader(e.target.checked)}
        />
        Hàng tiêu đề
      </label>
      <label className="inline-flex items-center gap-1">
        <input
          type="checkbox"
          checked={withBorder}
          onChange={(e) => setWithBorder(e.target.checked)}
        />
        Viền bảng
      </label>
      <label className="inline-flex items-center gap-1">
        <input
          type="checkbox"
          checked={fullWidth}
          onChange={(e) => setFullWidth(e.target.checked)}
        />
        Rộng 100%
      </label>
      <button
        type="button"
        onClick={() => {
          onInsertHtml(
            buildTableHtml({ rows, cols, withHeader, withBorder, fullWidth }),
          );
          onClose();
        }}
        className="rounded bg-admin-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800"
      >
        Chèn bảng
      </button>
      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng"
        className="rounded p-1 text-slate-500 hover:bg-slate-200"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function FindReplaceBar({
  onReplaceAll,
  onClose,
}: {
  onReplaceAll: (findText: string, replaceText: string) => number;
  onClose: () => void;
}) {
  const [findText, setFindText] = useState("");
  const [replaceText, setReplaceText] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-amber-50/70 px-3 py-2 text-xs">
      <input
        type="text"
        value={findText}
        onChange={(e) => setFindText(e.target.value)}
        placeholder="Tìm chuỗi..."
        className="h-7 w-40 rounded border border-slate-300 bg-white px-2 outline-none focus:border-admin-green"
      />
      <input
        type="text"
        value={replaceText}
        onChange={(e) => setReplaceText(e.target.value)}
        placeholder="Thay thế bằng..."
        className="h-7 w-40 rounded border border-slate-300 bg-white px-2 outline-none focus:border-admin-green"
      />
      <button
        type="button"
        onClick={() => {
          if (!findText) return;
          const count = onReplaceAll(findText, replaceText);
          setFeedback(
            count > 0
              ? `Đã thay thế ${count} vị trí.`
              : "Không tìm thấy chuỗi khớp.",
          );
        }}
        className="rounded bg-admin-green px-3 py-1 font-semibold text-white hover:bg-admin-green-dark"
      >
        Thay thế tất cả
      </button>
      {feedback && <span className="text-slate-600">{feedback}</span>}
      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng"
        className="ml-auto rounded p-1 text-slate-500 hover:bg-slate-200"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function SpecialCharBar({
  onInsert,
  onClose,
}: {
  onInsert: (ch: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 px-3 py-2">
      <span className="mr-1 text-xs font-medium text-slate-500">Ký tự đặc biệt:</span>
      {SPECIAL_CHARS.map((ch) => (
        <button
          key={ch}
          type="button"
          onClick={() => onInsert(ch)}
          className="h-7 min-w-[28px] rounded border border-slate-200 bg-white px-1.5 text-xs font-medium text-slate-800 hover:border-admin-green hover:bg-emerald-50"
        >
          {ch}
        </button>
      ))}
      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng"
        className="ml-auto rounded p-1 text-slate-500 hover:bg-slate-200"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function IframeInsertBar({
  onInsertHtml,
  onClose,
}: {
  onInsertHtml: (html: string) => void;
  onClose: () => void;
}) {
  const [url, setUrl] = useState("");
  const [width, setWidth] = useState("100%");
  const [height, setHeight] = useState("400");
  const [err, setErr] = useState<string | null>(null);

  function handleAdd() {
    const safe = normalizeEmbedUrl(url);
    if (!safe) {
      setErr(
        "Chỉ hỗ trợ nhúng liên kết hợp lệ từ YouTube, Vimeo, Google Maps hoặc netzero2050.vn.",
      );
      return;
    }
    const safeW = width.trim() || "100%";
    const safeH = /^\d+$/.test(height.trim()) ? `${height.trim()}px` : height.trim() || "400px";
    onInsertHtml(
      `<p><iframe src="${safe}" style="width:${safeW};height:${safeH};border:0;border-radius:6px" allowfullscreen></iframe></p>`,
    );
    onClose();
  }

  return (
    <div className="space-y-1.5 border-b border-slate-200 bg-indigo-50/60 px-3 py-2 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="url"
          value={url}
          onChange={(e) => {
            setUrl(e.target.value);
            setErr(null);
          }}
          placeholder="Dán link YouTube / Vimeo / Google Maps..."
          className="h-7 min-w-[240px] flex-1 rounded border border-slate-300 bg-white px-2 outline-none focus:border-admin-green"
        />
        <input
          type="text"
          value={width}
          onChange={(e) => setWidth(e.target.value)}
          placeholder="Rộng (100%)"
          className="h-7 w-20 rounded border border-slate-300 bg-white px-2 text-center"
        />
        <input
          type="text"
          value={height}
          onChange={(e) => setHeight(e.target.value)}
          placeholder="Cao (400)"
          className="h-7 w-20 rounded border border-slate-300 bg-white px-2 text-center"
        />
        <button
          type="button"
          onClick={handleAdd}
          className="rounded bg-admin-primary px-3 py-1 font-semibold text-white hover:bg-sky-800"
        >
          Nhúng Iframe
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="rounded p-1 text-slate-500 hover:bg-slate-200"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      {err && <p className="text-rose-600">{err}</p>}
    </div>
  );
}

export function ImagePropertiesBar({
  onInsertHtml,
  onOpenLibrary,
  onClose,
}: {
  onInsertHtml: (html: string) => void;
  onOpenLibrary: () => void;
  onClose: () => void;
}) {
  const [url, setUrl] = useState("");
  const [alt, setAlt] = useState("");
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [align, setAlign] = useState<"none" | "left" | "center" | "right">("center");
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  async function handleDirectUpload(file: File | null) {
    if (!file) return;
    setUploading(true);
    setErr(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("alt", alt || file.name.replace(/\.[^.]+$/, ""));
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const json = (await res.json()) as {
        ok: boolean;
        item?: { public_url: string | null; alt: string | null };
        error?: string;
      };
      if (!res.ok || !json.ok || !json.item?.public_url) {
        setErr(json.error ?? "Tải ảnh lên thất bại.");
        return;
      }
      setUrl(json.item.public_url);
      if (!alt && json.item.alt) setAlt(json.item.alt);
    } catch {
      setErr("Lỗi kết nối khi tải ảnh lên.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2 border-b border-slate-200 bg-emerald-50/60 px-3 py-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="URL hình ảnh (hoặc tải lên / chọn từ thư viện)..."
          className="h-8 min-w-[220px] flex-1 rounded border border-slate-300 bg-white px-2.5 outline-none focus:border-admin-green"
        />
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/svg+xml"
          className="hidden"
          onChange={(e) => void handleDirectUpload(e.target.files?.[0] ?? null)}
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="inline-flex h-8 items-center gap-1 rounded border border-slate-300 bg-white px-2.5 font-medium text-slate-700 hover:bg-slate-100"
        >
          <Upload className="h-3.5 w-3.5" />
          {uploading ? "Đang tải..." : "Tải ảnh lên"}
        </button>
        <button
          type="button"
          onClick={onOpenLibrary}
          className="inline-flex h-8 items-center rounded border border-emerald-300 bg-white px-2.5 font-medium text-emerald-700 hover:bg-emerald-50"
        >
          Thư viện ảnh
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="rounded p-1 text-slate-500 hover:bg-slate-200"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={alt}
          onChange={(e) => setAlt(e.target.value)}
          placeholder="Mô tả ảnh (Alt text)"
          className="h-7 w-44 rounded border border-slate-300 bg-white px-2"
        />
        <input
          type="text"
          value={width}
          onChange={(e) => setWidth(e.target.value)}
          placeholder="Rộng (vd: 600 hoặc 80%)"
          className="h-7 w-36 rounded border border-slate-300 bg-white px-2"
        />
        <input
          type="text"
          value={height}
          onChange={(e) => setHeight(e.target.value)}
          placeholder="Cao (tuỳ chọn)"
          className="h-7 w-28 rounded border border-slate-300 bg-white px-2"
        />
        <select
          aria-label="Căn lề ảnh"
          value={align}
          onChange={(e) =>
            setAlign(e.target.value as "none" | "left" | "center" | "right")
          }
          className="h-7 rounded border border-slate-300 bg-white px-2"
        >
          <option value="center">Căn giữa</option>
          <option value="left">Căn trái</option>
          <option value="right">Căn phải</option>
          <option value="none">Mặc định</option>
        </select>
        <button
          type="button"
          disabled={!url.trim()}
          onClick={() => {
            if (!url.trim()) return;
            onInsertHtml(buildImageHtml({ url, alt, width, height, align }));
            onClose();
          }}
          className="rounded bg-admin-green px-3 py-1 font-semibold text-white hover:bg-admin-green-dark disabled:opacity-50"
        >
          Chèn ảnh
        </button>
      </div>
      {err && <p className="text-rose-600">{err}</p>}
    </div>
  );
}
