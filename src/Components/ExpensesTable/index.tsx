import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import * as api from "../../Services/apiService";
import Expense from "../../Objects/Expense";
import Bag from "../../Objects/Bag";
import Category from "../../Objects/Category";
import Table from "./table";
import { fmtMoney } from "../../Tools/format";

export default interface ExpenseGrouped {
  [key: string]: Expense[];
}

export function ExpensesTable() {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loadingExpenses, setLoadingExpenses] = useState<boolean>(true);
  const [bags, setBags] = useState<Bag[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [query, setQuery] = useState("");
  const [forceRefreshCounter, setForceRefreshCounter] = useState<number>(1);

  const [searchParams, setSearchParams] = useSearchParams();
  const rawBagId = searchParams.get("bagId");
  const qBagId = rawBagId ? Number(rawBagId) : 0;
  const qCategoryId = searchParams.get("categoryId");

  useEffect(() => {
    const fetchBags = async () => {
      const data: Bag[] = await api.bagsGet();
      setBags(data ?? []);
      if (!rawBagId && data?.length && data[0].bagId != null) {
        setSearchParams(
          (params) => {
            params.set("bagId", String(data[0].bagId));
            return params;
          },
          { replace: true }
        );
      }
    };
    fetchBags();
  }, [rawBagId, setSearchParams]);

  useEffect(() => {
    const fetchCategories = async () => {
      if (qBagId != null) {
        const data: Category[] = (await api.getCategories(qBagId)) ?? [];
        const allCategory: Category = { categoryId: null, name: "All" };
        setCategories([allCategory, ...data]);
      }
    };
    fetchCategories();
  }, [qBagId]);

  useEffect(() => {
    let active = true;
    const fetchExpenses = async () => {
      setLoadingExpenses(true);
      try {
        const data: Expense[] = (await api.getExpenses(qBagId, qCategoryId)) ?? [];
        if (active) setExpenses(data);
      } finally {
        if (active) setLoadingExpenses(false);
      }
    };
    fetchExpenses();
    return () => {
      active = false;
    };
  }, [qBagId, qCategoryId, forceRefreshCounter]);

  const filteredExpenses = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return expenses;
    return expenses.filter(
      (e) =>
        e.name?.toLowerCase().includes(q) ||
        e.comment?.toLowerCase().includes(q) ||
        e.category?.name?.toLowerCase().includes(q)
    );
  }, [expenses, query]);

  const expensesGrouped = useMemo(() => {
    return filteredExpenses.reduce<ExpenseGrouped>((result, current) => {
      const key = current?.category?.name ?? "Uncategorized";
      if (!result[key]) result[key] = [];
      result[key].push(current);
      return result;
    }, {});
  }, [filteredExpenses]);

  const totals = useMemo(() => {
    return filteredExpenses.reduce(
      (acc, e) => ({
        value: acc.value + (e.value ?? 0),
        additions: acc.additions + (e.additions ?? 0),
        deductions: acc.deductions + (e.deductions ?? 0),
        cost: acc.cost + (e.cost ?? 0),
      }),
      { value: 0, additions: 0, deductions: 0, cost: 0 }
    );
  }, [filteredExpenses]);

  const summaryRows = useMemo(() => {
    return Object.entries(expensesGrouped)
      .map(([catName, items]) => ({
        catName,
        categoryId: items[0]?.categoryId ?? null,
        count: items.length,
        value: items.reduce((s, e) => s + (e.value ?? 0), 0),
        cost: items.reduce((s, e) => s + (e.cost ?? 0), 0),
      }))
      .sort((a, b) => b.cost - a.cost);
  }, [expensesGrouped]);

  const selectedBag = bags.find((b) => b.bagId === qBagId);

  const selectBag = (bagId: number) => {
    setSearchParams((params) => {
      params.delete("categoryId");
      params.set("bagId", String(bagId));
      return params;
    });
  };

  const selectCategory = (categoryId: number | null) => {
    setSearchParams((params) => {
      if (categoryId == null) {
        params.delete("categoryId");
      } else {
        params.set("categoryId", String(categoryId));
      }
      return params;
    });
  };

  const navigateToAddExpense = (
    bagId: number | null | undefined,
    categoryId: number | null | undefined
  ) => {
    const qs = new URLSearchParams();
    if (bagId) qs.set("bagId", String(bagId));
    if (categoryId) qs.set("categoryId", String(categoryId));
    navigate(`/ExpenseAdd${qs.toString() ? `?${qs.toString()}` : ""}`);
  };

  const refreshCallback = () => {
    setForceRefreshCounter((c) => c + 1);
  };

  return (
    <section className="page">
      <header className="page__header">
        <div>
          <h1 className="page__title">Expenses</h1>
          <div className="page__subtitle summary">
            <span className="summary__item">
              <span className="summary__label">{selectedBag?.name ?? "All bags"}</span>
              {filteredExpenses.length} items · <strong>{fmtMoney(totals.cost)} PLN</strong> cost
              <span className="tbl__muted">
                (value {fmtMoney(totals.value)} · +{fmtMoney(totals.additions)} / −
                {fmtMoney(totals.deductions)})
              </span>
            </span>
          </div>
        </div>
        <div className="page__actions">
          <input
            className="input input--search"
            placeholder="Search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button
            type="button"
            className="btn btn--primary"
            onClick={() =>
              navigateToAddExpense(
                qBagId || selectedBag?.bagId,
                qCategoryId ? Number(qCategoryId) : null
              )
            }
          >
            ＋ Add expense
          </button>
        </div>
      </header>

      <div className="filterbar filterbar--stack">
        <div className="filterbar__row">
          <span className="filterbar__label">Bag</span>
          <div className="choices">
            {bags.map((b) => (
              <button
                key={b.bagId}
                type="button"
                className={`choice choice--sm ${b.bagId === qBagId ? "is-selected" : ""}`}
                onClick={() => b.bagId != null && selectBag(b.bagId)}
              >
                {b.name}
              </button>
            ))}
          </div>
        </div>

        <div className="filterbar__row">
          <span className="filterbar__label">Category</span>
          <div className="choices">
            {categories.map((c) => {
              const isSelected =
                c.categoryId == null
                  ? !qCategoryId
                  : String(c.categoryId) === String(qCategoryId);
              return (
                <button
                  key={c.categoryId ?? "all"}
                  type="button"
                  className={`choice choice--sm ${isSelected ? "is-selected" : ""}`}
                  onClick={() => selectCategory(c.categoryId)}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        {(qCategoryId || query) && (
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              selectCategory(null);
              setQuery("");
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {summaryRows.length > 0 && (
        <div className="section" style={{ marginTop: 16 }}>
          <div className="section__head">
            <div className="section__title-wrap">
              <h2 className="section__title">Summary by category</h2>
              <span className="section__meta">{summaryRows.length} categories</span>
            </div>
          </div>
          <div className={`card ${loadingExpenses ? "is-loading" : ""}`}>
            {loadingExpenses && <div className="card__loading-bar" aria-hidden="true" />}
            <table className="tbl tbl--dense">
              <thead>
                <tr>
                  <th>Category</th>
                  <th className="tbl__num">Items</th>
                  <th className="tbl__num hide-sm">Value</th>
                  <th className="tbl__num hide-sm">Share</th>
                  <th className="tbl__num">Cumulative cost</th>
                </tr>
              </thead>
              <tbody>
                {summaryRows.map((r) => {
                  const pct =
                    totals.cost > 0 ? Math.min(100, Math.round((r.cost / totals.cost) * 100)) : 0;
                  const isActiveCat =
                    qCategoryId != null && String(r.categoryId) === String(qCategoryId);
                  return (
                    <tr
                      key={r.catName}
                      className={`is-link ${isActiveCat ? "is-selected-row" : ""}`}
                      onClick={() => selectCategory(isActiveCat ? null : r.categoryId)}
                    >
                      <td className="tbl__strong">{r.catName}</td>
                      <td className="tbl__num tbl__muted">{r.count}</td>
                      <td className="tbl__num tbl__muted hide-sm">{fmtMoney(r.value)} PLN</td>
                      <td className="tbl__num hide-sm" style={{ width: 170 }}>
                        <span className="tbl__muted" style={{ fontSize: 12 }}>
                          {pct}%
                        </span>
                        <div className="progress">
                          <span style={{ width: `${pct}%` }} />
                        </div>
                      </td>
                      <td className="tbl__num tbl__strong">{fmtMoney(r.cost)} PLN</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td>Total</td>
                  <td className="tbl__num">{filteredExpenses.length}</td>
                  <td className="tbl__num hide-sm">{fmtMoney(totals.value)} PLN</td>
                  <td className="tbl__num hide-sm">100%</td>
                  <td className="tbl__num">{fmtMoney(totals.cost)} PLN</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {Object.keys(expensesGrouped).length === 0 ? (
        <div className="card" style={{ marginTop: 20 }}>
          {loadingExpenses && <div className="card__loading-bar" aria-hidden="true" />}
          <div className="tbl__empty">
            {loadingExpenses ? (
              <span className="loader">
                <span className="loader__spinner" />
                Loading expenses…
              </span>
            ) : (
              "No expenses found for the selected filter."
            )}
          </div>
        </div>
      ) : (
        Object.entries(expensesGrouped).map(([categoryName, groupItems]) => {
          const groupCost = groupItems.reduce((s, e) => s + (e.cost ?? 0), 0);
          const bagRef = groupItems[0]?.bag;
          return (
            <div key={categoryName} className="section">
              <div className="section__head">
                <div className="section__title-wrap">
                  <h2 className="section__title">{categoryName}</h2>
                  <span className="section__meta">
                    {bagRef?.name ? `${bagRef.name} · ` : ""}
                    {groupItems.length} items · {fmtMoney(groupCost)} PLN
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() =>
                    navigateToAddExpense(
                      bagRef?.bagId ?? qBagId,
                      groupItems[0]?.categoryId
                    )
                  }
                >
                  ＋ Add expense
                </button>
              </div>
              <Table
                expenses={groupItems}
                showTags={true}
                refreshCallback={refreshCallback}
                loading={loadingExpenses}
              />
            </div>
          );
        })
      )}
    </section>
  );
}
