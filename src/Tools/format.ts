export function fmtMoney(value: number | null | undefined): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return "0.00";
  return n.toLocaleString("pl-PL", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function fmtQty(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(Number(value))) return "–";
  return Number(value).toLocaleString("pl-PL", {
    maximumFractionDigits: 3,
  });
}

export function fmtDate(date: string | null | undefined): string {
  if (!date) return "—";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return String(date).slice(0, 10);
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export function normalizeAmount(raw: string | number | null | undefined): string {
  let v = String(raw ?? "").replace(/,/g, ".").replace(/\s+/g, "");
  const negative = v.startsWith("-");
  v = v.replace(/[^0-9.]/g, "");
  const [intPart, ...rest] = v.split(".");
  v = rest.length ? `${intPart}.${rest.join("")}` : intPart;
  return (negative ? "-" : "") + v;
}
