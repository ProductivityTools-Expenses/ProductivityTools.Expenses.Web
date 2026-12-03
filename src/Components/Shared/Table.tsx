import { useState } from "react";

export interface SortColumn {
  key: string;
  label: string;
  numeric?: boolean;
  sortable?: boolean;
  className?: string;
}

export interface SortState {
  key: string;
  dir: "asc" | "desc";
}

export function SortHeader({
  col,
  sort,
  onSort,
}: {
  col: SortColumn;
  sort: SortState;
  onSort: (key: string) => void;
}) {
  const active = sort.key === col.key;
  return (
    <th className={`${col.className ?? ""} ${col.numeric ? "tbl__num" : ""}`}>
      {col.sortable === false ? (
        col.label
      ) : (
        <button
          type="button"
          className={`tbl__sort ${active ? "is-active" : ""}`}
          onClick={() => onSort(col.key)}
        >
          {col.label}
          <span className="tbl__sort-icon">
            {active ? (sort.dir === "asc" ? "▲" : "▼") : "⇅"}
          </span>
        </button>
      )}
    </th>
  );
}

export function useSort(
  initialKey: string,
  initialDir: "asc" | "desc" = "desc",
  ascKeys: string[] = ["name"]
): [SortState, (key: string) => void] {
  const [sort, setSort] = useState<SortState>({ key: initialKey, dir: initialDir });
  const toggle = (key: string) =>
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: ascKeys.includes(key) ? "asc" : "desc" }
    );
  return [sort, toggle];
}
