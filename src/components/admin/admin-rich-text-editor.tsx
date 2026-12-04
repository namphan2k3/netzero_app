"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bold,
  Code2,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Table as TableIcon,
} from "lucide-react";
import { MediaPickerModal } from "./media-picker-modal";

interface AdminRichTextEditorProps {
  value: string;
  onChange: (nextHtml: string) => void;
  placeholder?: string;
  minHeight?: number;
}

function sanitizeClientHtml(raw: string): string {
  return raw
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<(iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

export function AdminRichTextEditor({
  value,
  onChange,
  placeholder = "Nhập nội dung bài viết tại đây...",
}: AdminRichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const [sourceMode, setSourceMode] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("https://");

  useEffect(() => {
    if (!sourceMode && editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = sanitizeClientHtml(value);
    }
  }, [value, sourceMode]);

  function saveSelection() {
    const sel = window.getSelection();
    if (
      sel &&
      sel.rangeCount > 0 &&
      editorRef.current?.contains(sel.anchorNode)
    ) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  }

  function restoreSelection() {
    if (!editorRef.current) return;
    editorRef.current.focus();
    const sel = window.getSelection();
    if (sel && savedRangeRef.current) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  }

  function exec(command: string, arg?: string) {
    if (sourceMode || !editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, arg);
    onChange(sanitizeClientHtml(editorRef.current.innerHTML));
  }

  function insertHtmlSnippet(snippet: string) {
    if (sourceMode) {
      onChange(`${value}\n${snippet}`);
      return;
    }
    if (!editorRef.current) return;
    restoreSelection();
    document.execCommand("insertHTML", false, snippet);
    onChange(sanitizeClientHtml(editorRef.current.innerHTML));
  }

  function handleInsertLink() {
    const clean = linkUrl.trim();
    if (clean && /^https?:\/\//i.test(clean)) {
      if (sourceMode) {
        onChange(`${value}<a href="${clean}" target="_blank" rel="noopener noreferrer">${clean}</a>`);
      } else {
        restoreSelection();
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed) {
          document.execCommand("createLink", false, clean);
        } else {
          const safeHref = clean.replace(/"/g, "&quot;");
          document.execCommand(
            "insertHTML",
            false,
            ` <a href="${safeHref}" target="_blank" rel="noopener noreferrer">${safeHref}</a> `,
          );
        }
        if (editorRef.current) {
          onChange(sanitizeClientHtml(editorRef.current.innerHTML));
        }
      }
    }
    setLinkOpen(false);
    setLinkUrl("https://");
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-300 bg-white">
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 px-2.5 py-2">
        <button
          type="button"
          title="Tiêu đề H2"
          aria-label="Tiêu đề H2"
          onClick={() => exec("formatBlock", "H2")}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-200/70"
        >
          <Heading2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="Tiêu đề H3"
          aria-label="Tiêu đề H3"
          onClick={() => exec("formatBlock", "H3")}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-200/70"
        >
          <Heading3 className="h-4 w-4" />
        </button>
        <button
          type="button"
          title="In đậm"
          onClick={() => exec("bold")}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-200/70"
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="In nghiêng"
          onClick={() => exec("italic")}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-200/70"
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Danh sách chấm"
          onClick={() => exec("insertUnorderedList")}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-200/70"
        >
          <List className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Danh sách số"
          onClick={() => exec("insertOrderedList")}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-200/70"
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Chèn bảng 2×2"
          onClick={() =>
            insertHtmlSnippet(
              `<table style="width:100%;border-collapse:collapse;margin:8px 0"><thead><tr><th style="border:1px solid #cbd5e1;padding:6px">Cột 1</th><th style="border:1px solid #cbd5e1;padding:6px">Cột 2</th></tr></thead><tbody><tr><td style="border:1px solid #cbd5e1;padding:6px">Nội dung</td><td style="border:1px solid #cbd5e1;padding:6px">Nội dung</td></tr></tbody></table>`,
            )
          }
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-200/70"
        >
          <TableIcon className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Chèn liên kết"
          onClick={() => {
            saveSelection();
            setLinkOpen((v) => !v);
          }}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-200/70"
        >
          <LinkIcon className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Chèn ảnh từ thư viện"
          onClick={() => {
            saveSelection();
            setMediaOpen(true);
          }}
          className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
        >
          <ImageIcon className="h-3.5 w-3.5" />
          Chèn ảnh
        </button>

        <div className="ml-auto">
          <button
            type="button"
            onClick={() => setSourceMode((v) => !v)}
            className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold ${
              sourceMode
                ? "bg-slate-800 text-white"
                : "text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            HTML
          </button>
        </div>
      </div>

      {linkOpen && (
        <div className="flex items-center gap-2 border-b border-slate-200 bg-emerald-50/60 px-3 py-2">
          <input
            type="text"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://netzero2050.vn/..."
            className="h-8 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs outline-none focus:border-emerald-500"
          />
          <button
            type="button"
            onClick={handleInsertLink}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Gắn link
          </button>
        </div>
      )}

      {sourceMode ? (
        <textarea
          rows={10}
          value={value}
          onChange={(e) => onChange(sanitizeClientHtml(e.target.value))}
          placeholder={placeholder}
          className="w-full p-3 font-mono text-xs text-slate-800 outline-none"
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          data-placeholder={placeholder}
          onInput={(e) =>
            onChange(sanitizeClientHtml((e.target as HTMLDivElement).innerHTML))
          }
          className="prose prose-sm max-w-none min-h-[220px] p-3.5 text-sm text-slate-800 outline-none"
        />
      )}

      <MediaPickerModal
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(url, alt) => {
          const safeAlt = (alt ?? "Hình ảnh minh họa").replace(/"/g, "&quot;");
          insertHtmlSnippet(
            `<p><img src="${url}" alt="${safeAlt}" style="max-width:100%;border-radius:8px" /></p>`,
          );
        }}
      />
    </div>
  );
}
