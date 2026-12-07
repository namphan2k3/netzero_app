"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { MediaPickerModal } from "./media-picker-modal";
import {
  buildImageHtml,
  sanitizeEditorHtml,
} from "./rich-text/editor-constants";
import {
  FindReplaceBar,
  IframeInsertBar,
  ImagePropertiesBar,
  LinkInsertBar,
  SpecialCharBar,
  TableInsertBar,
} from "./rich-text/editor-dialogs";
import {
  EditorToolbar,
  type EditorActivePanel,
} from "./rich-text/editor-toolbar";

interface AdminRichTextEditorProps {
  value: string;
  onChange: (nextHtml: string) => void;
  placeholder?: string;
  minHeight?: number;
}

export function AdminRichTextEditor({
  value,
  onChange,
  placeholder = "Nhập nội dung bài viết tại đây...",
  minHeight = 240,
}: AdminRichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);

  const [sourceMode, setSourceMode] = useState(false);
  const [showBlocks, setShowBlocks] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<EditorActivePanel>(null);

  useEffect(() => {
    if (!sourceMode && editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = sanitizeEditorHtml(value);
    }
  }, [value, sourceMode]);

  const stats = useMemo(() => {
    const plain = value
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    const words = plain ? plain.split(" ").length : 0;
    return { words, chars: plain.length };
  }, [value]);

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

  function syncFromDom() {
    if (!editorRef.current) return;
    onChange(sanitizeEditorHtml(editorRef.current.innerHTML));
  }

  function exec(command: string, arg?: string) {
    if (sourceMode || !editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, arg);
    syncFromDom();
  }

  function applyFontSizePx(px: string) {
    if (!px || sourceMode || !editorRef.current) return;
    restoreSelection();
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed) {
      document.execCommand("fontSize", false, "7");
      const fonts = editorRef.current.querySelectorAll('font[size="7"]');
      fonts.forEach((node) => {
        const span = document.createElement("span");
        span.style.fontSize = px;
        const face = node.getAttribute("face");
        const color = node.getAttribute("color");
        if (face) span.style.fontFamily = face;
        if (color) span.style.color = color;
        span.innerHTML = node.innerHTML;
        node.replaceWith(span);
      });
      syncFromDom();
      saveSelection();
    } else {
      insertHtmlSnippet(`<span style="font-size:${px}"></span>`);
    }
  }

  function insertHtmlSnippet(snippet: string) {
    if (sourceMode) {
      onChange(`${value}\n${snippet}`);
      return;
    }
    if (!editorRef.current) return;
    restoreSelection();
    document.execCommand("insertHTML", false, snippet);
    saveSelection();
    syncFromDom();
  }

  function handleInsertLink(rawUrl: string, label: string, newTab: boolean) {
    const clean = rawUrl.trim();
    if (!clean || !/^(https?:\/\/|\/|mailto:|tel:)/i.test(clean)) {
      setActivePanel(null);
      return;
    }
    const safeHref = clean.replace(/"/g, "&quot;");
    const targetAttr = newTab ? ' target="_blank" rel="noopener noreferrer"' : "";
    if (sourceMode) {
      const text = label.trim() || safeHref;
      onChange(`${value}<a href="${safeHref}"${targetAttr}>${text}</a>`);
      setActivePanel(null);
      return;
    }
    restoreSelection();
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && !label.trim()) {
      const text = sel.toString();
      document.execCommand(
        "insertHTML",
        false,
        `<a href="${safeHref}"${targetAttr}>${text}</a>`,
      );
    } else {
      const text = (label.trim() || safeHref).replace(/</g, "&lt;");
      document.execCommand(
        "insertHTML",
        false,
        ` <a href="${safeHref}"${targetAttr}>${text}</a> `,
      );
    }
    syncFromDom();
    setActivePanel(null);
  }

  function handleReplaceAll(findText: string, replaceText: string): number {
    if (!findText) return 0;
    const escaped = findText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "g");
    const matches = value.match(regex);
    if (!matches || matches.length === 0) return 0;
    const next = sanitizeEditorHtml(value.replace(regex, replaceText));
    onChange(next);
    if (!sourceMode && editorRef.current) {
      editorRef.current.innerHTML = next;
    }
    return matches.length;
  }

  function handlePrint() {
    const win = window.open("", "_blank", "width=900,height=700");
    if (!win) return;
    win.document.write(
      `<!doctype html><html><head><title>In nội dung</title><style>body{font-family:Arial,sans-serif;padding:24px;line-height:1.6}img{max-width:100%}table{border-collapse:collapse;width:100%}td,th{border:1px solid #cbd5e1;padding:6px}</style></head><body>${sanitizeEditorHtml(value)}</body></html>`,
    );
    win.document.close();
    win.focus();
    win.print();
  }

  function togglePanel(panel: EditorActivePanel) {
    if (panel === null) {
      setActivePanel(null);
      return;
    }
    saveSelection();
    setActivePanel((cur) => (cur === panel ? null : panel));
  }

  return (
    <div
      className={
        maximized
          ? "fixed inset-3 z-50 flex flex-col overflow-hidden rounded border border-slate-400 bg-white shadow-2xl"
          : "overflow-hidden rounded border border-slate-300 bg-white"
      }
    >
      <EditorToolbar
        sourceMode={sourceMode}
        showBlocks={showBlocks}
        maximized={maximized}
        activePanel={activePanel}
        onToggleSource={() => setSourceMode((v) => !v)}
        onToggleShowBlocks={() => setShowBlocks((v) => !v)}
        onOpenPreview={() => setPreviewOpen(true)}
        onPrint={handlePrint}
        onToggleMaximize={() => setMaximized((v) => !v)}
        onExec={exec}
        onApplyFontSize={applyFontSizePx}
        onInsertHr={() => insertHtmlSnippet("<hr />")}
        onTogglePanel={togglePanel}
        onApplyColor={(cmd, hex, close) => {
          restoreSelection();
          exec(cmd, hex);
          if (close) setActivePanel(null);
        }}
      />

      {activePanel === "link" && (
        <LinkInsertBar onInsert={handleInsertLink} onClose={() => setActivePanel(null)} />
      )}
      {activePanel === "table" && (
        <TableInsertBar onInsertHtml={insertHtmlSnippet} onClose={() => setActivePanel(null)} />
      )}
      {activePanel === "find" && (
        <FindReplaceBar onReplaceAll={handleReplaceAll} onClose={() => setActivePanel(null)} />
      )}
      {activePanel === "special" && (
        <SpecialCharBar
          onInsert={(ch) => insertHtmlSnippet(ch)}
          onClose={() => setActivePanel(null)}
        />
      )}
      {activePanel === "iframe" && (
        <IframeInsertBar onInsertHtml={insertHtmlSnippet} onClose={() => setActivePanel(null)} />
      )}
      {activePanel === "image" && (
        <ImagePropertiesBar
          onInsertHtml={insertHtmlSnippet}
          onOpenLibrary={() => setMediaOpen(true)}
          onClose={() => setActivePanel(null)}
        />
      )}

      {sourceMode ? (
        <textarea
          rows={maximized ? 24 : 11}
          value={value}
          onChange={(e) => onChange(sanitizeEditorHtml(e.target.value))}
          placeholder={placeholder}
          className="w-full flex-1 p-3 font-mono text-xs text-slate-800 outline-none"
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          data-placeholder={placeholder}
          onKeyUp={saveSelection}
          onMouseUp={saveSelection}
          onBlur={saveSelection}
          onInput={syncFromDom}
          style={{ minHeight: maximized ? undefined : minHeight }}
          className={`nz-rte-surface prose prose-sm max-w-none flex-1 overflow-y-auto p-3.5 text-sm text-slate-800 outline-none ${
            showBlocks ? "nz-rte-show-blocks" : ""
          }`}
        />
      )}

      <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-500">
        <span>{sourceMode ? "Chế độ Mã nguồn HTML" : "Chế độ Soạn thảo trực quan"}</span>
        <span>
          {stats.words} từ · {stats.chars} ký tự
        </span>
      </div>

      <MediaPickerModal
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(url, alt) => {
          insertHtmlSnippet(
            buildImageHtml({
              url,
              alt: alt ?? "Hình ảnh minh họa",
              width: "",
              height: "",
              align: "center",
            }),
          );
          setActivePanel(null);
        }}
      />

      {previewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
              <h3 className="text-base font-semibold text-slate-800">Xem trước nội dung</h3>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div
              className="nz-rte-surface prose prose-sm max-w-none flex-1 overflow-y-auto p-6"
              dangerouslySetInnerHTML={{ __html: sanitizeEditorHtml(value) }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
