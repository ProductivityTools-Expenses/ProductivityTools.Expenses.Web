import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Expense from "../../Objects/Expense";
import ExpenseTag from "../../Objects/ExpenseTag";
import Tag from "../../Objects/Tag";
import * as api from "../../Services/apiService";
import { SortColumn, SortHeader, useSort } from "../Shared/Table";
import { fmtDate, fmtMoney, fmtQty } from "../../Tools/format";

interface Props {
  expenses: Expense[] | undefined;
  showTags: boolean;
  refreshCallback: () => void;
  loading?: boolean;
}

const COLUMNS: SortColumn[] = [
  { key: "name", label: "Name" },
  { key: "date", label: "Date" },
  { key: "amount", label: "Qty", numeric: true, className: "hide-sm" },
  { key: "price", label: "Price", numeric: true, className: "hide-sm" },
  { key: "value", label: "Value", numeric: true },
  { key: "additions", label: "Add.", numeric: true, className: "hide-sm" },
  { key: "deductions", label: "Ded.", numeric: true, className: "hide-sm" },
  { key: "cost", label: "Cost", numeric: true },
  { key: "_actions", label: "", sortable: false },
];

export default function Table({ expenses, showTags, refreshCallback, loading = false }: Props) {
  const navigate = useNavigate();
  const [sort, toggleSort] = useSort("date", "desc", ["name"]);
  const [tagsByExpenseId, setTagsByExpenseId] = useState<Map<number, Tag[]>>(new Map());

  useEffect(() => {
    let active = true;
    const fetchTags = async () => {
      if (!showTags || !expenses?.length) {
        setTagsByExpenseId(new Map());
        return;
      }
      const eids = expenses
        .map((x) => x.expenseId)
        .filter((id): id is number => id != null);
      if (!eids.length) return;
      try {
        const data: ExpenseTag[] = await api.getTags(eids);
        if (!active) return;
        const map = new Map<number, Tag[]>();
        data?.forEach((et) => {
          if (et.expenseId != null && et.tag) {
            const list = map.get(et.expenseId) ?? [];
            list.push(et.tag);
            map.set(et.expenseId, list);
          }
        });
        setTagsByExpenseId(map);
      } catch {
        // ignore tag fetch failure
      }
    };
    fetchTags();
    return () => {
      active = false;
    };
  }, [expenses, showTags]);

  const sortedExpenses = useMemo(() => {
    if (!expenses) return [];
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...expenses].sort((a, b) => {
      const va = (a as any)[sort.key];
      const vb = (b as any)[sort.key];
      if (typeof va === "number" || typeof vb === "number") {
        return ((Number(va) || 0) - (Number(vb) || 0)) * dir;
      }
      return String(va ?? "").localeCompare(String(vb ?? "")) * dir;
    });
  }, [expenses, sort]);

  const totals = useMemo(() => {
    return (expenses ?? []).reduce(
      (acc, e) => ({
        value: acc.value + (e.value ?? 0),
        additions: acc.additions + (e.additions ?? 0),
        deductions: acc.deductions + (e.deductions ?? 0),
        cost: acc.cost + (e.cost ?? 0),
      }),
      { value: 0, additions: 0, deductions: 0, cost: 0 }
    );
  }, [expenses]);

  const handleDelete = async (expenseId: number, name: string | null) => {
    if (!window.confirm(`Delete expense "${name || "#" + expenseId}"?`)) return;
    await api.deleteExpense(expenseId);
    refreshCallback();
  };

  return (
    <div className={`card card--scroll ${loading ? "is-loading" : ""}`}>
      {loading && <div className="card__loading-bar" aria-hidden="true" />}
      <table className="tbl tbl--dense">
        <thead>
          <tr>
            {COLUMNS.map((c) => (
              <SortHeader key={c.key} col={c} sort={sort} onSort={toggleSort} />
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedExpenses.map((x) => {
            const rowTags =
              (x.expenseId != null ? tagsByExpenseId.get(x.expenseId) : undefined) ??
              x.tags ??
              [];
            return (
              <tr key={x.expenseId} title={x.expenseId != null ? `#${x.expenseId}` : undefined}>
                <td>
                  <div className="tbl__strong">{x.name}</div>
                  {((showTags && rowTags.length > 0) || x.comment) && (
                    <div className="tag-row">
                      {showTags &&
                        rowTags.map((t) => (
                          <button
                            key={t.tagId ?? t.name}
                            type="button"
                            className="pill pill--tag"
                            onClick={() => navigate(`/TagExpensesTable?tagId=${t.tagId}`)}
                          >
                            #{t.name}
                          </button>
                        ))}
                      {x.comment && (
                        <span className="tbl__muted" style={{ fontSize: 12 }}>
                          {x.comment}
                        </span>
                      )}
                    </div>
                  )}
                </td>
                <td className="tbl__nowrap tbl__muted">{fmtDate(x.date)}</td>
                <td className="tbl__num hide-sm">{fmtQty(x.amount)}</td>
                <td className="tbl__num hide-sm">{fmtMoney(x.price)}</td>
                <td className="tbl__num">{fmtMoney(x.value)}</td>
                <td className={`tbl__num hide-sm ${x.additions ? "" : "tbl__muted"}`}>
                  {x.additions ? `+${fmtMoney(x.additions)}` : "–"}
                </td>
                <td className={`tbl__num hide-sm ${x.deductions ? "" : "tbl__muted"}`}>
                  {x.deductions ? `−${fmtMoney(x.deductions)}` : "–"}
                </td>
                <td className="tbl__num tbl__strong">{fmtMoney(x.cost)}</td>
                <td className="tbl__num tbl__nowrap">
                  <Link className="tbl__link" to={`/ExpenseEdit/${x.expenseId}`}>
                    Edit
                  </Link>
                  {x.expenseId != null && (
                    <button
                      type="button"
                      className="tbl__link tbl__link--danger"
                      style={{ marginLeft: 12 }}
                      onClick={() => handleDelete(x.expenseId!, x.name)}
                    >
                      Delete
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
          {sortedExpenses.length === 0 && (
            <tr>
              <td colSpan={COLUMNS.length} className="tbl__empty">
                {loading ? (
                  <span className="loader">
                    <span className="loader__spinner" />
                    Loading expenses…
                  </span>
                ) : (
                  "No expenses found"
                )}
              </td>
            </tr>
          )}
        </tbody>
        {sortedExpenses.length > 0 && (
          <tfoot>
            <tr>
              <td colSpan={2}>Total ({sortedExpenses.length})</td>
              <td className="hide-sm" />
              <td className="hide-sm" />
              <td className="tbl__num">{fmtMoney(totals.value)}</td>
              <td className="tbl__num hide-sm">
                {totals.additions ? `+${fmtMoney(totals.additions)}` : "–"}
              </td>
              <td className="tbl__num hide-sm">
                {totals.deductions ? `−${fmtMoney(totals.deductions)}` : "–"}
              </td>
              <td className="tbl__num">{fmtMoney(totals.cost)}</td>
              <td />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
