import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  Loader2,
  ClipboardList,
} from "lucide-react";

/* ---------------------------------------------------------------------- */
/*  Design tokens — "warehouse manifest" identity                         */
/* ---------------------------------------------------------------------- */

const C = {
  ink: "#141B22",
  inkSoft: "#4A5568",
  paper: "#ECEDE8",
  raised: "#F7F7F3",
  steel: "#42546B",
  steelDark: "#2E3B4C",
  line: "#D9D7CC",
  amber: "#B8791F",
  amberBg: "#FAF0DC",
  teal: "#2C7A70",
  tealBg: "#E1F0EB",
  rust: "#B54B34",
  rustBg: "#F8E6DF",
};

const FONT_DISPLAY = "'Space Grotesk', sans-serif";
const FONT_BODY = "'Inter', sans-serif";
const FONT_MONO = "'JetBrains Mono', monospace";

const FontLoader = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&display=swap');
    * { box-sizing: border-box; }
    input:focus, select:focus, button:focus-visible {
      outline: 2px solid ${C.steel};
      outline-offset: 1px;
    }
    ::placeholder { color: #9AA1A8; }
  `}</style>
);

/* ---------------------------------------------------------------------- */
/*  Placeholder data                                                      */
/* ---------------------------------------------------------------------- */

const UNITS = ["kg", "liters", "pieces", "meters", "sheets", "bags", "rolls"];
const STATUSES = ["In Stock", "Low Stock", "Out of Stock"];

const seedMaterials = [
  { id: 1, name: "Steel Rebar 12mm", quantity: 480, unit: "pieces", status: "In Stock", updatedAt: "2026-08-17T09:12:00" },
  { id: 2, name: "Cement Bags 50kg", quantity: 32, unit: "bags", status: "Low Stock", updatedAt: "2026-08-17T08:40:00" },
  { id: 3, name: "Copper Wiring 2.5mm", quantity: 0, unit: "rolls", status: "Out of Stock", updatedAt: "2026-08-16T17:05:00" },
  { id: 4, name: "PVC Pipes 4in", quantity: 210, unit: "pieces", status: "In Stock", updatedAt: "2026-08-17T11:30:00" },
  { id: 5, name: "Safety Helmets", quantity: 18, unit: "pieces", status: "Low Stock", updatedAt: "2026-08-15T14:22:00" },
  { id: 6, name: "LED Panel Lights", quantity: 96, unit: "pieces", status: "In Stock", updatedAt: "2026-08-17T07:58:00" },
  { id: 7, name: "Exterior Paint - White", quantity: 54, unit: "liters", status: "In Stock", updatedAt: "2026-08-14T10:00:00" },
  { id: 8, name: "Insulation Foam Board", quantity: 6, unit: "sheets", status: "Low Stock", updatedAt: "2026-08-16T09:15:00" },
  { id: 9, name: "Plywood Sheets 18mm", quantity: 140, unit: "sheets", status: "In Stock", updatedAt: "2026-08-17T12:05:00" },
  { id: 10, name: "Assorted Nails", quantity: 0, unit: "kg", status: "Out of Stock", updatedAt: "2026-08-13T16:45:00" },
  { id: 11, name: "Glass Panels 6mm", quantity: 27, unit: "pieces", status: "Low Stock", updatedAt: "2026-08-16T13:12:00" },
  { id: 12, name: "Aluminum Sheets", quantity: 88, unit: "sheets", status: "In Stock", updatedAt: "2026-08-17T10:20:00" },
  { id: 13, name: "Rubber Gaskets", quantity: 312, unit: "pieces", status: "In Stock", updatedAt: "2026-08-15T08:33:00" },
  { id: 14, name: "Red Clay Bricks", quantity: 0, unit: "pieces", status: "Out of Stock", updatedAt: "2026-08-12T11:50:00" },
  { id: 15, name: "Welding Rods", quantity: 41, unit: "kg", status: "Low Stock", updatedAt: "2026-08-16T15:40:00" },
];

const CREDENTIALS = { email: "manager@northstar.co", password: "Stock#2026" };

/* ---------------------------------------------------------------------- */
/*  Helpers                                                                */
/* ---------------------------------------------------------------------- */

const wait = (ms) => new Promise((res) => setTimeout(res, ms));

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function statusStyle(status) {
  if (status === "In Stock") return { bg: C.tealBg, fg: C.teal };
  if (status === "Low Stock") return { bg: C.amberBg, fg: C.amber };
  return { bg: C.rustBg, fg: C.rust };
}

let nextId = 100;

/* ---------------------------------------------------------------------- */
/*  Toasts                                                                 */
/* ---------------------------------------------------------------------- */

function ToastStack({ toasts, onDismiss }) {
  return (
    <div className="fixed top-5 right-5 z-50 flex flex-col gap-2 w-80">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="flex items-start gap-2 rounded-md shadow-lg px-4 py-3 border"
          style={{
            background: C.raised,
            borderColor: t.type === "error" ? C.rust : C.teal,
            fontFamily: FONT_BODY,
          }}
        >
          {t.type === "error" ? (
            <XCircle size={18} color={C.rust} className="mt-0.5 shrink-0" />
          ) : (
            <CheckCircle2 size={18} color={C.teal} className="mt-0.5 shrink-0" />
          )}
          <p className="text-sm flex-1" style={{ color: C.ink }}>
            {t.message}
          </p>
          <button onClick={() => onDismiss(t.id)} className="shrink-0">
            <X size={14} color={C.inkSoft} />
          </button>
        </div>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  KPI strip                                                              */
/* ---------------------------------------------------------------------- */

function KpiCard({ label, value, color }) {
  return (
    <div
      className="flex-1 min-w-[140px] rounded-md px-4 py-3 flex flex-col gap-1"
      style={{ background: C.raised, borderLeft: `4px solid ${color}`, border: `1px solid ${C.line}`, borderLeftWidth: 4 }}
    >
      <span className="text-[11px] uppercase tracking-wide" style={{ color: C.inkSoft, fontFamily: FONT_MONO }}>
        {label}
      </span>
      <span className="text-2xl" style={{ color: C.ink, fontFamily: FONT_DISPLAY, fontWeight: 600 }}>
        {value}
      </span>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  Material Modal (Add / Edit)                                           */
/* ---------------------------------------------------------------------- */

function MaterialModal({ initial, onCancel, onSave }) {
  const isEdit = Boolean(initial);
  const [name, setName] = useState(initial?.name ?? "");
  const [quantity, setQuantity] = useState(initial?.quantity?.toString() ?? "");
  const [unit, setUnit] = useState(initial?.unit ?? UNITS[0]);
  const [status, setStatus] = useState(initial?.status ?? STATUSES[0]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const validate = () => {
    const e = {};
    if (!name.trim()) e.name = "Name is required.";
    if (quantity === "" || isNaN(Number(quantity)) || Number(quantity) < 0) {
      e.quantity = "Enter a quantity of 0 or more.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    await wait(700);
    setSaving(false);
    onSave({
      id: initial?.id ?? nextId++,
      name: name.trim(),
      quantity: Number(quantity),
      unit,
      status,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center px-4" style={{ background: "rgba(20,27,34,0.45)" }}>
      <form
        onSubmit={submit}
        className="w-full max-w-md rounded-lg shadow-xl overflow-hidden"
        style={{ background: C.raised, fontFamily: FONT_BODY }}
      >
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: `1px dashed ${C.line}` }}>
          <h2 style={{ color: C.ink, fontFamily: FONT_DISPLAY, fontWeight: 600 }} className="text-lg">
            {isEdit ? "Edit Material" : "Add Material"}
          </h2>
          <button type="button" onClick={onCancel}>
            <X size={18} color={C.inkSoft} />
          </button>
        </div>

        <div className="px-5 py-5 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs uppercase tracking-wide" style={{ color: C.inkSoft, fontFamily: FONT_MONO }}>
              Material Name
            </span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Steel Rebar 12mm"
              className="rounded-md px-3 py-2 text-sm"
              style={{ border: `1px solid ${errors.name ? C.rust : C.line}`, color: C.ink }}
            />
            {errors.name && <span className="text-xs" style={{ color: C.rust }}>{errors.name}</span>}
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs uppercase tracking-wide" style={{ color: C.inkSoft, fontFamily: FONT_MONO }}>
                Quantity
              </span>
              <input
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="0"
                inputMode="numeric"
                className="rounded-md px-3 py-2 text-sm"
                style={{ border: `1px solid ${errors.quantity ? C.rust : C.line}`, color: C.ink, fontFamily: FONT_MONO }}
              />
              {errors.quantity && <span className="text-xs" style={{ color: C.rust }}>{errors.quantity}</span>}
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs uppercase tracking-wide" style={{ color: C.inkSoft, fontFamily: FONT_MONO }}>
                Unit
              </span>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="rounded-md px-3 py-2 text-sm"
                style={{ border: `1px solid ${C.line}`, color: C.ink }}
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs uppercase tracking-wide" style={{ color: C.inkSoft, fontFamily: FONT_MONO }}>
              Status
            </span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="rounded-md px-3 py-2 text-sm"
              style={{ border: `1px solid ${C.line}`, color: C.ink }}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-4" style={{ borderTop: `1px dashed ${C.line}` }}>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md px-4 py-2 text-sm"
            style={{ color: C.inkSoft, border: `1px solid ${C.line}` }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-md px-4 py-2 text-sm font-medium flex items-center gap-2"
            style={{ background: C.steel, color: "#fff", opacity: saving ? 0.75 : 1 }}
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : null}
            {saving ? "Saving…" : isEdit ? "Save changes" : "Add material"}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  Delete confirmation                                                    */
/* ---------------------------------------------------------------------- */

function ConfirmDelete({ material, onCancel, onConfirm }) {
  const [deleting, setDeleting] = useState(false);

  const confirm = async () => {
    setDeleting(true);
    await wait(500);
    setDeleting(false);
    onConfirm(material.id);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center px-4" style={{ background: "rgba(20,27,34,0.45)" }}>
      <div className="w-full max-w-sm rounded-lg shadow-xl overflow-hidden" style={{ background: C.raised, fontFamily: FONT_BODY }}>
        <div className="px-5 py-5 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} color={C.rust} />
            <h2 style={{ color: C.ink, fontFamily: FONT_DISPLAY, fontWeight: 600 }} className="text-base">
              Remove this material?
            </h2>
          </div>
          <p className="text-sm" style={{ color: C.inkSoft }}>
            <span style={{ fontFamily: FONT_MONO }}>{material.name}</span> will be removed from the manifest. This can't be undone.
          </p>
        </div>
        <div className="flex items-center justify-end gap-2 px-5 py-4" style={{ borderTop: `1px dashed ${C.line}` }}>
          <button
            onClick={onCancel}
            className="rounded-md px-4 py-2 text-sm"
            style={{ color: C.inkSoft, border: `1px solid ${C.line}` }}
          >
            Cancel
          </button>
          <button
            onClick={confirm}
            disabled={deleting}
            className="rounded-md px-4 py-2 text-sm font-medium flex items-center gap-2"
            style={{ background: C.rust, color: "#fff", opacity: deleting ? 0.75 : 1 }}
          >
            {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            {deleting ? "Removing…" : "Remove"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  Dashboard                                                              */
/* ---------------------------------------------------------------------- */

function Dashboard() {
  const [materials, setMaterials] = useState(seedMaterials);
  const [search, setSearch] = useState("");
  const [minQty, setMinQty] = useState("");
  const [maxQty, setMaxQty] = useState("");
  const [modalMode, setModalMode] = useState(null); // null | "add" | material-object for edit
  const [pendingDelete, setPendingDelete] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [tableLoading, setTableLoading] = useState(false);

  const pushToast = useCallback((message, type = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  // simulate a brief refresh whenever filters change, for visual feedback
  useEffect(() => {
    setTableLoading(true);
    const t = setTimeout(() => setTableLoading(false), 250);
    return () => clearTimeout(t);
  }, [search, minQty, maxQty]);

  const filtered = useMemo(() => {
    return materials.filter((m) => {
      const matchesSearch = m.name.toLowerCase().includes(search.trim().toLowerCase());
      const min = minQty === "" ? -Infinity : Number(minQty);
      const max = maxQty === "" ? Infinity : Number(maxQty);
      return matchesSearch && m.quantity >= min && m.quantity <= max;
    });
  }, [materials, search, minQty, maxQty]);

  const counts = useMemo(() => {
    return {
      total: materials.length,
      inStock: materials.filter((m) => m.status === "In Stock").length,
      low: materials.filter((m) => m.status === "Low Stock").length,
      out: materials.filter((m) => m.status === "Out of Stock").length,
    };
  }, [materials]);

  const handleSave = (record) => {
    setMaterials((prev) => {
      const exists = prev.some((m) => m.id === record.id);
      return exists ? prev.map((m) => (m.id === record.id ? record : m)) : [record, ...prev];
    });
    pushToast(modalMode === "add" ? "Material added to the manifest." : "Material updated.");
    setModalMode(null);
  };

  const handleDelete = (id) => {
    setMaterials((prev) => prev.filter((m) => m.id !== id));
    pushToast("Material removed.", "success");
    setPendingDelete(null);
  };

  return (
    <div className="min-h-screen w-full" style={{ background: C.paper, fontFamily: FONT_BODY }}>
      <ToastStack toasts={toasts} onDismiss={(id) => setToasts((t) => t.filter((x) => x.id !== id))} />

      {/* Header */}
      <header
        className="flex items-center justify-between px-6 py-4"
        style={{ background: C.steelDark, borderBottom: `1px solid ${C.line}` }}
      >
        <div className="flex items-center gap-2">
          <ClipboardList size={20} color="#fff" />
          <span
            className="text-sm uppercase tracking-widest"
            style={{ color: "#fff", fontFamily: FONT_DISPLAY, letterSpacing: "0.16em" }}
          >
            Northstar // Inventory Sync
          </span>
        </div>
        <span className="text-xs hidden sm:inline" style={{ color: "#C7D0DA", fontFamily: FONT_MONO }}>
          {CREDENTIALS.email}
        </span>
      </header>

      <main className="px-6 py-6 max-w-6xl mx-auto flex flex-col gap-6">
        {/* KPI strip */}
        <div className="flex flex-wrap gap-3">
          <KpiCard label="Total Materials" value={counts.total} color={C.steel} />
          <KpiCard label="In Stock" value={counts.inStock} color={C.teal} />
          <KpiCard label="Low Stock" value={counts.low} color={C.amber} />
          <KpiCard label="Out of Stock" value={counts.out} color={C.rust} />
        </div>

        {/* Toolbar */}
        <div
          className="rounded-lg p-4 flex flex-col md:flex-row gap-3 md:items-end md:justify-between"
          style={{ background: C.raised, border: `1px solid ${C.line}` }}
        >
          <div className="flex flex-col sm:flex-row gap-3 flex-1">
            <label className="flex flex-col gap-1 flex-1 min-w-[180px]">
              <span className="text-[11px] uppercase tracking-wide" style={{ color: C.inkSoft, fontFamily: FONT_MONO }}>
                Search by name
              </span>
              <div className="relative">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2" color={C.inkSoft} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="e.g. plywood"
                  className="w-full rounded-md pl-8 pr-3 py-2 text-sm"
                  style={{ border: `1px solid ${C.line}`, color: C.ink }}
                />
              </div>
            </label>

            <label className="flex flex-col gap-1 w-full sm:w-28">
              <span className="text-[11px] uppercase tracking-wide" style={{ color: C.inkSoft, fontFamily: FONT_MONO }}>
                Min qty
              </span>
              <input
                value={minQty}
                onChange={(e) => setMinQty(e.target.value)}
                placeholder="0"
                inputMode="numeric"
                className="rounded-md px-3 py-2 text-sm"
                style={{ border: `1px solid ${C.line}`, color: C.ink, fontFamily: FONT_MONO }}
              />
            </label>

            <label className="flex flex-col gap-1 w-full sm:w-28">
              <span className="text-[11px] uppercase tracking-wide" style={{ color: C.inkSoft, fontFamily: FONT_MONO }}>
                Max qty
              </span>
              <input
                value={maxQty}
                onChange={(e) => setMaxQty(e.target.value)}
                placeholder="∞"
                inputMode="numeric"
                className="rounded-md px-3 py-2 text-sm"
                style={{ border: `1px solid ${C.line}`, color: C.ink, fontFamily: FONT_MONO }}
              />
            </label>
          </div>

          <button
            onClick={() => setModalMode("add")}
            className="flex items-center justify-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium shrink-0"
            style={{ background: C.steel, color: "#fff" }}
          >
            <Plus size={15} /> Add Material
          </button>
        </div>

        {/* Table */}
        <div className="rounded-lg overflow-hidden" style={{ background: C.raised, border: `1px solid ${C.line}` }}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm" style={{ minWidth: 720 }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${C.line}`, background: "#F0F0EA" }}>
                  {["Material Name", "Quantity", "Unit", "Last Updated", "Status", "Actions"].map((h) => (
                    <th
                      key={h}
                      className="text-left px-4 py-3 text-[11px] uppercase tracking-wide"
                      style={{ color: C.inkSoft, fontFamily: FONT_MONO }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableLoading && (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center" style={{ color: C.inkSoft }}>
                      <Loader2 size={16} className="animate-spin inline mr-2" /> Refreshing manifest…
                    </td>
                  </tr>
                )}

                {!tableLoading && filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-sm" style={{ color: C.inkSoft }}>
                      No materials match this search. Try widening the quantity range.
                    </td>
                  </tr>
                )}

                {!tableLoading &&
                  filtered.map((m) => {
                    const s = statusStyle(m.status);
                    return (
                      <tr key={m.id} style={{ borderBottom: `1px solid ${C.line}` }}>
                        <td className="px-4 py-3" style={{ color: C.ink }}>{m.name}</td>
                        <td className="px-4 py-3" style={{ color: C.ink, fontFamily: FONT_MONO }}>{m.quantity}</td>
                        <td className="px-4 py-3" style={{ color: C.inkSoft }}>{m.unit}</td>
                        <td className="px-4 py-3 text-xs" style={{ color: C.inkSoft, fontFamily: FONT_MONO }}>
                          {formatDate(m.updatedAt)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] uppercase tracking-wide"
                            style={{ background: s.bg, color: s.fg, fontFamily: FONT_MONO }}
                          >
                            <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.fg }} />
                            {m.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setModalMode(m)}
                              className="p-1.5 rounded-md"
                              style={{ border: `1px solid ${C.line}` }}
                              aria-label={`Edit ${m.name}`}
                            >
                              <Pencil size={13} color={C.steel} />
                            </button>
                            <button
                              onClick={() => setPendingDelete(m)}
                              className="p-1.5 rounded-md"
                              style={{ border: `1px solid ${C.line}` }}
                              aria-label={`Delete ${m.name}`}
                            >
                              <Trash2 size={13} color={C.rust} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>

        <p className="text-[11px] text-center" style={{ color: C.inkSoft }}>
          Showing {filtered.length} of {materials.length} materials · state is simulated locally, no live backend connected
        </p>
      </main>

      {(modalMode === "add" || (modalMode && modalMode !== "add")) && (
        <MaterialModal
          initial={modalMode === "add" ? null : modalMode}
          onCancel={() => setModalMode(null)}
          onSave={handleSave}
        />
      )}

      {pendingDelete && (
        <ConfirmDelete
          material={pendingDelete}
          onCancel={() => setPendingDelete(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  Root                                                                   */
/* ---------------------------------------------------------------------- */

export default function InventorySyncApp() {
  return (
    <>
      <FontLoader />
      <Dashboard userEmail={CREDENTIALS.email} onLogout={() => {}} />
    </>
  );
}