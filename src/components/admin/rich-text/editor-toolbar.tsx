"use client";

import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code2,
  Eye,
  Film,
  Highlighter,
  Image as ImageIcon,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Maximize2,
  Minimize2,
  Minus,
  Omega,
  Palette,
  Printer,
  Quote,
  Redo2,
  RemoveFormatting,
  Search,
  SquareDashedBottomCode,
  Strikethrough,
  Subscript,
  Superscript,
  Table as TableIcon,
  Underline,
  Undo2,
  Unlink,
  X,
} from "lucide-react";
import {
  BG_COLOR_SWATCHES,
  BLOCK_FORMATS,
  FONT_FAMILIES,
  FONT_SIZES,
  TEXT_COLOR_SWATCHES,
} from "./editor-constants";

export type EditorActivePanel =
  | null
  | "link"
  | "table"
  | "find"
  | "special"
  | "iframe"
  | "image"
  | "textColor"
  | "bgColor";

interface EditorToolbarProps {
  sourceMode: boolean;
  showBlocks: boolean;
  maximized: boolean;
  activePanel: EditorActivePanel;
  onToggleSource: () => void;
  onToggleShowBlocks: () => void;
  onOpenPreview: () => void;
  onPrint: () => void;
  onToggleMaximize: () => void;
  onExec: (command: string, arg?: string) => void;
  onApplyFontSize: (px: string) => void;
  onInsertHr: () => void;
  onTogglePanel: (panel: EditorActivePanel) => void;
  onApplyColor: (command: "foreColor" | "hiliteColor", hex: string, close?: boolean) => void;
}

export function EditorToolbar({
  sourceMode,
  showBlocks,
  maximized,
  activePanel,
  onToggleSource,
  onToggleShowBlocks,
  onOpenPreview,
  onPrint,
  onToggleMaximize,
  onExec,
  onApplyFontSize,
  onInsertHr,
  onTogglePanel,
  onApplyColor,
}: EditorToolbarProps) {
  const btnCls =
    "inline-flex h-7 min-w-[28px] items-center justify-center rounded px-1.5 text-slate-700 hover:bg-slate-200/80 disabled:opacity-40";
  const sepCls = "mx-0.5 h-5 w-px bg-slate-300";

  return (
    <>
      {/* Toolbar Row 1: Source, History, Search, Format/Font/Size, Workspace */}
      <div className="flex flex-wrap items-center gap-0.5 border-b border-slate-200 bg-slate-100 px-2 py-1.5">
        <button
          type="button"
          title="Mã nguồn HTML (Source)"
          onClick={onToggleSource}
          className={`inline-flex h-7 items-center gap-1 rounded border px-2 text-xs font-semibold ${
            sourceMode
              ? "border-slate-700 bg-slate-800 text-white"
              : "border-slate-300 bg-white text-slate-700 hover:bg-slate-200"
          }`}
        >
          <Code2 className="h-3.5 w-3.5" />
          Mã HTML
        </button>

        <span className={sepCls} />

        <button type="button" title="Hoàn tác (Undo)" disabled={sourceMode} onClick={() => onExec("undo")} className={btnCls}>
          <Undo2 className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="Làm lại (Redo)" disabled={sourceMode} onClick={() => onExec("redo")} className={btnCls}>
          <Redo2 className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="Tìm & thay thế" onClick={() => onTogglePanel("find")} className={btnCls}>
          <Search className="h-3.5 w-3.5" />
        </button>

        <span className={sepCls} />

        <select
          aria-label="Định dạng đoạn văn"
          disabled={sourceMode}
          defaultValue="P"
          onChange={(e) => {
            onExec("formatBlock", e.target.value);
            e.target.value = "P";
          }}
          className="h-7 rounded border border-slate-300 bg-white px-1.5 text-xs text-slate-700 outline-none"
        >
          {BLOCK_FORMATS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Phông chữ"
          disabled={sourceMode}
          defaultValue=""
          onChange={(e) => {
            if (e.target.value) onExec("fontName", e.target.value);
            e.target.value = "";
          }}
          className="h-7 rounded border border-slate-300 bg-white px-1.5 text-xs text-slate-700 outline-none"
        >
          {FONT_FAMILIES.map((f) => (
            <option key={f.label} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Cỡ chữ"
          disabled={sourceMode}
          defaultValue=""
          onChange={(e) => {
            if (e.target.value) onApplyFontSize(e.target.value);
            e.target.value = "";
          }}
          className="h-7 rounded border border-slate-300 bg-white px-1.5 text-xs text-slate-700 outline-none"
        >
          {FONT_SIZES.map((s) => (
            <option key={s.label} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>

        <div className="ml-auto flex items-center gap-0.5">
          <button
            type="button"
            title="Hiển thị khung khối (Show Blocks)"
            disabled={sourceMode}
            onClick={onToggleShowBlocks}
            className={`${btnCls} ${showBlocks ? "bg-slate-300 text-slate-900" : ""}`}
          >
            <SquareDashedBottomCode className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="Xem trước (Preview)" onClick={onOpenPreview} className={btnCls}>
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button type="button" title="In nội dung (Print)" onClick={onPrint} className={btnCls}>
            <Printer className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title={maximized ? "Thu nhỏ" : "Phóng to toàn màn hình (Maximize)"}
            onClick={onToggleMaximize}
            className={`${btnCls} ${maximized ? "bg-admin-primary text-white hover:bg-sky-800" : ""}`}
          >
            {maximized ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Toolbar Row 2: Text Styles, Colors, Alignment, Lists, Media & Insert */}
      <div className="flex flex-wrap items-center gap-0.5 border-b border-slate-200 bg-slate-50 px-2 py-1.5">
        <button type="button" title="In đậm (Ctrl+B)" disabled={sourceMode} onClick={() => onExec("bold")} className={btnCls}>
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="In nghiêng (Ctrl+I)" disabled={sourceMode} onClick={() => onExec("italic")} className={btnCls}>
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="Gạch chân (Ctrl+U)" disabled={sourceMode} onClick={() => onExec("underline")} className={btnCls}>
          <Underline className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="Gạch ngang" disabled={sourceMode} onClick={() => onExec("strikeThrough")} className={btnCls}>
          <Strikethrough className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="Chỉ số dưới (CO₂, CH₄)" disabled={sourceMode} onClick={() => onExec("subscript")} className={btnCls}>
          <Subscript className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="Chỉ số trên (m², 10³)" disabled={sourceMode} onClick={() => onExec("superscript")} className={btnCls}>
          <Superscript className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="Xóa định dạng (Remove Format)" disabled={sourceMode} onClick={() => onExec("removeFormat")} className={btnCls}>
          <RemoveFormatting className="h-3.5 w-3.5" />
        </button>

        <span className={sepCls} />

        <button
          type="button"
          title="Màu chữ (Text Color)"
          disabled={sourceMode}
          onClick={() => onTogglePanel("textColor")}
          className={`${btnCls} ${activePanel === "textColor" ? "bg-slate-200" : ""}`}
        >
          <Palette className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Màu nền chữ (Highlight)"
          disabled={sourceMode}
          onClick={() => onTogglePanel("bgColor")}
          className={`${btnCls} ${activePanel === "bgColor" ? "bg-slate-200" : ""}`}
        >
          <Highlighter className="h-3.5 w-3.5" />
        </button>

        <span className={sepCls} />

        <button type="button" title="Căn trái" disabled={sourceMode} onClick={() => onExec("justifyLeft")} className={btnCls}>
          <AlignLeft className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="Căn giữa" disabled={sourceMode} onClick={() => onExec("justifyCenter")} className={btnCls}>
          <AlignCenter className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="Căn phải" disabled={sourceMode} onClick={() => onExec("justifyRight")} className={btnCls}>
          <AlignRight className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="Căn đều hai bên" disabled={sourceMode} onClick={() => onExec("justifyFull")} className={btnCls}>
          <AlignJustify className="h-3.5 w-3.5" />
        </button>

        <span className={sepCls} />

        <button type="button" title="Danh sách chấm" disabled={sourceMode} onClick={() => onExec("insertUnorderedList")} className={btnCls}>
          <List className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="Danh sách số" disabled={sourceMode} onClick={() => onExec("insertOrderedList")} className={btnCls}>
          <ListOrdered className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="Giảm thụt lề" disabled={sourceMode} onClick={() => onExec("outdent")} className={btnCls}>
          <IndentDecrease className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="Tăng thụt lề" disabled={sourceMode} onClick={() => onExec("indent")} className={btnCls}>
          <IndentIncrease className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="Trích dẫn (Blockquote)" disabled={sourceMode} onClick={() => onExec("formatBlock", "BLOCKQUOTE")} className={btnCls}>
          <Quote className="h-3.5 w-3.5" />
        </button>

        <span className={sepCls} />

        <button type="button" title="Chèn liên kết (Link)" onClick={() => onTogglePanel("link")} className={btnCls}>
          <LinkIcon className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="Gỡ liên kết (Unlink)" disabled={sourceMode} onClick={() => onExec("unlink")} className={btnCls}>
          <Unlink className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Chèn ảnh (Tải lên / Thư viện / Thuộc tính)"
          onClick={() => onTogglePanel("image")}
          className="inline-flex h-7 items-center gap-1 rounded bg-emerald-50 px-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
        >
          <ImageIcon className="h-3.5 w-3.5" />
          Ảnh
        </button>
        <button type="button" title="Chèn bảng (tùy chọn dòng/cột)" onClick={() => onTogglePanel("table")} className={btnCls}>
          <TableIcon className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="Đường kẻ ngang (HR)" onClick={onInsertHr} className={btnCls}>
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="Ký tự đặc biệt (CO₂, CH₄, η, °C...)" onClick={() => onTogglePanel("special")} className={btnCls}>
          <Omega className="h-3.5 w-3.5" />
        </button>
        <button type="button" title="Nhúng Iframe / Video" onClick={() => onTogglePanel("iframe")} className={btnCls}>
          <Film className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Color Swatch Bars */}
      {activePanel === "textColor" && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 bg-white px-3 py-2 text-xs">
          <span className="font-medium text-slate-600">Màu chữ:</span>
          {TEXT_COLOR_SWATCHES.map((c) => (
            <button
              key={c.hex}
              type="button"
              title={c.name}
              onClick={() => onApplyColor("foreColor", c.hex, true)}
              className={`h-5 w-5 rounded ${c.swatchCls} hover:scale-110`}
            />
          ))}
          <input
            type="color"
            aria-label="Chọn màu chữ tùy chỉnh"
            onChange={(e) => onApplyColor("foreColor", e.target.value, false)}
            className="h-6 w-7 cursor-pointer rounded border border-slate-300"
          />
          <button
            type="button"
            onClick={() => onTogglePanel(null)}
            aria-label="Đóng"
            className="ml-auto rounded p-1 text-slate-500 hover:bg-slate-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {activePanel === "bgColor" && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 bg-white px-3 py-2 text-xs">
          <span className="font-medium text-slate-600">Màu nền chữ:</span>
          {BG_COLOR_SWATCHES.map((c) => (
            <button
              key={c.hex}
              type="button"
              title={c.name}
              onClick={() => onApplyColor("hiliteColor", c.hex, true)}
              className={`h-5 w-5 rounded ${c.swatchCls} hover:scale-110`}
            />
          ))}
          <input
            type="color"
            aria-label="Chọn màu nền tùy chỉnh"
            onChange={(e) => onApplyColor("hiliteColor", e.target.value, false)}
            className="h-6 w-7 cursor-pointer rounded border border-slate-300"
          />
          <button
            type="button"
            onClick={() => onTogglePanel(null)}
            aria-label="Đóng"
            className="ml-auto rounded p-1 text-slate-500 hover:bg-slate-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
