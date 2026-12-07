"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpDown, Plus } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import {
  CATALOG_CONFIGS,
  type CatalogFieldDef,
} from "@/features/admin-catalogs/registry";
import {
  AdminCatalogModal,
  type ClientOptionsMap,
} from "./admin-catalog-modal";
import {
  AdminGroupedCatalogRow,
  type GroupedCatalogResource,
  type GroupRow,
} from "./admin-grouped-catalog-row";

export type { GroupedCatalogResource };

const EMPTY_OPTIONS: ClientOptionsMap = {
  emissions: [],
  parentEmissions: [],
  emissionsByLegacyId: [],
  fuels: [],
  activeFuels: [],
  gases: [],
  parentGases: [],
  gasNames: [],
  processes: [],
  steelProcesses: [],
  otherProcesses: [],
  parentSteels: [],
  parentScopes: [],
  fuelUnits: [],
};

const LABELS: Record<
  GroupedCatalogResource,
  { parentCol: string; childCol: string; addChild: string }
> = {
  gases: {
    parentCol: "Hệ số GWP",
    childCol: "Danh sách nhiên liệu",
    addChild: "Thêm khí",
  },
  emissions: {
    parentCol: "Nguồn phát thải",
    childCol: "Loại hình phát thải",
    addChild: "Thêm loại hình phát thải",
  },
  steels: {
    parentCol: "Tên giai đoạn",
    childCol: "Danh sách hệ số",
    addChild: "Thêm hệ số",
  },
};

interface ChildModalState {
  open: boolean;
  title: string;
  fields: CatalogFieldDef[];
  editingRow: Record<string, unknown> | null;
  hiddenFields?: Record<string, unknown>;
  readOnlyFields?: string[];
}

export function AdminGroupedCatalogView({
  resource,
}: {
  resource: GroupedCatalogResource;
}) {
  const config = CATALOG_CONFIGS[resource];
  const lbl = LABELS[resource];

  const [rows, setRows] = useState<GroupRow[]>([]);
  const [options, setOptions] = useState<ClientOptionsMap>(EMPTY_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(15);
  const [page, setPage] = useState(1);
  const [modalState, setModalState] = useState<ChildModalState>({
    open: false,
    title: "",
    fields: config.fields,
    editingRow: null,
  });
  const [saving, setSaving] = useState(false);
  const [deletingRow, setDeletingRow] = useState<GroupRow | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback(
    (tone: "success" | "error", message: string) =>
      setToast({ id: String(Date.now()), tone, message }),
    [],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/catalogs/${resource}`);
      const json = (await res.json()) as {
        ok: boolean;
        rows?: GroupRow[];
        options?: ClientOptionsMap;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Không thể tải dữ liệu danh mục.");
        return;
      }
      setRows(json.rows ?? []);
      setOptions(json.options ?? EMPTY_OPTIONS);
    } finally {
      setLoading(false);
    }
  }, [resource, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const allParents = useMemo(
    () =>
      rows
        .filter((r) => !r.parent_id)
        .sort(
          (a, b) =>
            a.sort - b.sort ||
            String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")),
        ),
    [rows],
  );

  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const childrenByParent = new Map<string, GroupRow[]>();
    for (const r of rows) {
      if (!r.parent_id) continue;
      const list = childrenByParent.get(r.parent_id) ?? [];
      list.push(r);
      childrenByParent.set(r.parent_id, list);
    }
    for (const list of childrenByParent.values()) {
      list.sort(
        (a, b) =>
          a.sort - b.sort ||
          (a.legacy_id ?? Number.MAX_SAFE_INTEGER) -
            (b.legacy_id ?? Number.MAX_SAFE_INTEGER) ||
          String(a.created_at ?? "").localeCompare(String(b.created_at ?? "")),
      );
    }
    return allParents
      .map((parent) => {
        const directChildren = childrenByParent.get(parent.id) ?? [];
        const allItems = directChildren.map((c) => ({
          child: c,
          grandchildren: childrenByParent.get(c.id) ?? [],
        }));
        if (!q) return { parent, items: allItems };
        const parentMatch = parent.name.toLowerCase().includes(q);
        const matchedItems = parentMatch
          ? allItems
          : allItems.filter(
              (item) =>
                item.child.name.toLowerCase().includes(q) ||
                item.grandchildren.some((g) => g.name.toLowerCase().includes(q)),
            );
        return matchedItems.length > 0 || parentMatch
          ? { parent, items: matchedItems }
          : null;
      })
      .filter(Boolean) as Array<{
      parent: GroupRow;
      items: Array<{ child: GroupRow; grandchildren: GroupRow[] }>;
    }>;
  }, [allParents, rows, search]);

  const totalPages = Math.max(1, Math.ceil(grouped.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pagedGroups = grouped.slice(startIdx, startIdx + pageSize);
  const showTopCreateButton =
    config.allowCreate && !(resource === "steels" && allParents.length >= 4);

  function openAddChild(parent: GroupRow) {
    if (resource === "gases") {
      setModalState({
        open: true,
        title: "Thêm loại khí",
        fields: config.fields,
        editingRow: { parent_id: parent.id, status: 1, sort: 0 },
      });
    } else if (resource === "steels") {
      setModalState({
        open: true,
        title: "Thêm hệ số",
        fields: config.fields,
        editingRow: { status: 1, sort: 0 },
        hiddenFields: { parent_id: parent.id },
      });
    } else {
      setModalState({
        open: true,
        title: "Loại hình phát thải",
        fields: config.fields,
        editingRow: { parent_id: parent.id, status: 1, sort: 0 },
      });
    }
  }

  function openEditChild(child: GroupRow, parent: GroupRow) {
    if (resource === "gases") {
      setModalState({
        open: true,
        title: "Cập nhật khí",
        fields: config.fields,
        editingRow: child as unknown as Record<string, unknown>,
      });
    } else if (resource === "steels") {
      const isRefiningStage =
        parent.legacy_id === 27 || parent.slug === "qua-trinh-luyen-thep";
      setModalState({
        open: true,
        title: "Cập nhật hệ số",
        fields: config.fields,
        editingRow: child as unknown as Record<string, unknown>,
        hiddenFields: { parent_id: child.parent_id },
        readOnlyFields: isRefiningStage ? ["sort"] : [],
      });
    } else {
      setModalState({
        open: true,
        title: "Cập nhật loại hình phát thải",
        fields: config.fields.filter((f) => f.name !== "parent_id"),
        editingRow: child as unknown as Record<string, unknown>,
        hiddenFields: { parent_id: child.parent_id },
      });
    }
  }

  function openAddWastewaterChild(xlntChild: GroupRow) {
    setModalState({
      open: true,
      title: "Thêm loại nước thải",
      fields: [
        { name: "name", label: "Tên loại nước thải", type: "text", required: true, placeholder: "Nhập tên loại" },
        { name: "sort", label: "Thứ tự", type: "number", required: true, placeholder: "Nhập thứ tự" },
        { name: "status", label: "Trạng thái hiển thị", type: "status", required: true },
      ],
      editingRow: { status: 1, sort: 0 },
      hiddenFields: { parent_id: xlntChild.id },
    });
  }

  function openEditWastewaterChild(gc: GroupRow) {
    setModalState({
      open: true,
      title: "Cập nhật loại hình phát thải",
      fields: [
        { name: "name", label: "Tên loại nước thải", type: "text", required: true, placeholder: "Nhập tên loại nước thải" },
        { name: "sort", label: "Thứ tự", type: "number", required: true, placeholder: "Nhập thứ tự" },
        { name: "status", label: "Trạng thái hiển thị", type: "status", required: true },
      ],
      editingRow: gc as unknown as Record<string, unknown>,
      hiddenFields: { parent_id: gc.parent_id },
    });
  }

  async function handleModalSubmit(payload: Record<string, unknown>) {
    setSaving(true);
    try {
      const isEdit = Boolean(modalState.editingRow?.id);
      const url = isEdit
        ? `/api/admin/catalogs/${resource}/${String(modalState.editingRow?.id)}`
        : `/api/admin/catalogs/${resource}`;
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Lưu dữ liệu thất bại.");
        return;
      }
      setModalState((prev) => ({ ...prev, open: false }));
      notify("success", isEdit ? "Cập nhật thành công." : "Thêm mới thành công.");
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingRow) return;
    const res = await fetch(`/api/admin/catalogs/${resource}/${deletingRow.id}`, {
      method: "DELETE",
    });
    const json = (await res.json()) as { ok: boolean; error?: string };
    setDeletingRow(null);
    if (!res.ok || !json.ok) {
      notify("error", json.error ?? "Xóa bản ghi thất bại.");
      return;
    }
    notify("success", `Đã xóa "${deletingRow.name}".`);
    await loadData();
  }

  return (
    <div className="space-y-3">
      <h1 className="text-center text-xl font-medium text-slate-700">
        {config.title}
      </h1>

      {showTopCreateButton && (
        <div>
          <Link
            href={`/admin/${resource}/create`}
            className="nz-btn-green inline-flex items-center gap-1.5 px-3 py-1.5 text-caption-pill font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            {config.createButtonLabel}
          </Link>
        </div>
      )}

      <section className="rounded border border-admin-divider bg-white p-4 shadow-sm">
        <div className="mb-3 border-b border-admin-divider pb-2">
          <h2 className="text-sm font-semibold text-slate-700">
            {config.panelTitle}
          </h2>
        </div>

        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3 text-caption-pill text-slate-600">
          <div className="flex items-center gap-1.5">
            <span>Show</span>
            <select
              aria-label="Số dòng mỗi trang"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="h-7 rounded border border-slate-300 bg-white px-2 text-caption-pill"
            >
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span>entries</span>
          </div>
          <div className="flex items-center gap-1.5">
            <label htmlFor="grouped-catalog-search">Search:</label>
            <input
              id="grouped-catalog-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="h-7 w-48 rounded border border-slate-300 bg-white px-2 text-caption-pill outline-none focus:border-admin-green"
            />
          </div>
        </div>

        {loading ? (
          <div className="h-48 animate-pulse rounded bg-slate-100" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto border-collapse">
              <thead>
                <tr className="bg-emerald-600 text-white">
                  <th className="w-8 whitespace-nowrap px-1.5 py-2 text-center font-semibold">STT</th>
                  <th className="w-24 whitespace-nowrap px-1.5 py-2 text-center font-semibold">
                    <span className="inline-flex items-center gap-0.5">{lbl.parentCol} <ArrowUpDown className="h-3 w-3 opacity-75" /></span>
                  </th>
                  <th className="px-2 py-2 text-center font-semibold">{lbl.childCol}</th>
                  <th className="w-12 whitespace-nowrap px-1.5 py-2 text-center font-semibold">
                    <span className="inline-flex items-center gap-0.5">Thứ tự <ArrowUpDown className="h-3 w-3 opacity-75" /></span>
                  </th>
                  <th className="w-20 whitespace-nowrap px-1.5 py-2 text-center font-semibold">
                    <span className="inline-flex items-center gap-0.5">Thêm lúc <ArrowUpDown className="h-3 w-3 opacity-75" /></span>
                  </th>
                  <th className="w-20 whitespace-nowrap px-1.5 py-2 text-center font-semibold">
                    <span className="inline-flex items-center gap-0.5">Cập nhật <ArrowUpDown className="h-3 w-3 opacity-75" /></span>
                  </th>
                  <th className="w-20 whitespace-nowrap px-1.5 py-2 text-center font-semibold">
                    <span className="inline-flex items-center gap-0.5">Trạng thái <ArrowUpDown className="h-3 w-3 opacity-75" /></span>
                  </th>
                  <th className="w-22 whitespace-nowrap px-1.5 py-2 text-center font-semibold">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {pagedGroups.map(({ parent, items }, idx) => (
                  <AdminGroupedCatalogRow
                    key={parent.id}
                    resource={resource}
                    rowIndex={startIdx + idx + 1}
                    parent={parent}
                    items={items}
                    addChildLabel={lbl.addChild}
                    onAddChild={openAddChild}
                    onEditChild={openEditChild}
                    onAddWastewater={openAddWastewaterChild}
                    onEditWastewater={openEditWastewaterChild}
                    onDelete={setDeletingRow}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-caption-pill text-slate-600">
          <span>
            Showing {grouped.length === 0 ? 0 : startIdx + 1} to{" "}
            {Math.min(startIdx + pagedGroups.length, grouped.length)} of{" "}
            {grouped.length} entries
          </span>
          <div className="inline-flex items-center overflow-hidden rounded border border-slate-300 text-xs">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="bg-slate-100 px-3 py-1.5 text-slate-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <span className="border-x border-slate-300 bg-slate-200 px-3 py-1.5 font-semibold text-slate-700">
              {safePage}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="bg-slate-100 px-3 py-1.5 text-slate-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      <AdminCatalogModal
        open={modalState.open}
        config={config}
        fields={modalState.fields}
        modalTitle={modalState.title}
        readOnlyFields={modalState.readOnlyFields}
        hiddenFields={modalState.hiddenFields}
        options={options}
        editingRow={modalState.editingRow}
        saving={saving}
        onClose={() => setModalState((prev) => ({ ...prev, open: false }))}
        onSubmit={handleModalSubmit}
      />

      <ConfirmDialog
        open={Boolean(deletingRow)}
        title={`Xác nhận xóa ${config.singular}`}
        description={`Bạn có muốn xóa bản ghi "${deletingRow?.name ?? ""}"?`}
        confirmLabel="Xóa"
        tone="danger"
        onCancel={() => setDeletingRow(null)}
        onConfirm={() => void handleConfirmDelete()}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
