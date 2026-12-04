import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import * as api from "../../Services/apiService";
import TagsSummary from "../../Objects/TagsSummary";
import Expense from "../../Objects/Expense";
import Category from "../../Objects/Category";
import TagGroup from "../../Objects/TagGroup";
import Table from "../ExpensesTable/table";
import { fmtMoney } from "../../Tools/format";

export function TagExpensesTable() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tagId: number = Number(searchParams.get("tagId"));

  const [tagsSummary, setTagsSummary] = useState<TagsSummary[]>([]);
  const [loadingSummary, setLoadingSummary] = useState<boolean>(true);
  const [tagGroup, setTagGroup] = useState<TagGroup>();
  const [tagCategories, setTagCategories] = useState<Category[]>();
  const [selectedTagId, setSelectedTagId] = useState<number>(tagId);
  const [expenses, setExpenses] = useState<Expense[]>();
  const [loadingExpenses, setLoadingExpenses] = useState<boolean>(true);

  useEffect(() => {
    setSelectedTagId(tagId);
    let active = true;
    const fetchData = async () => {
      setLoadingSummary(true);
      try {
        const r: TagsSummary[] = (await api.getTagsSummary(tagId)) ?? [];
        r.sort((a, b) => b.costSum - a.costSum);
        if (active) setTagsSummary(r);
      } finally {
        if (active) setLoadingSummary(false);
      }
    };
    if (tagId) fetchData();
    else setLoadingSummary(false);
    return () => {
      active = false;
    };
  }, [tagId]);

  useEffect(() => {
    const fetchData = async () => {
      const r = await api.getTagGroup(tagId);
      setTagGroup(r);
    };
    if (tagId) fetchData();
  }, [tagId]);

  useEffect(() => {
    const fetchData = async () => {
      if (tagGroup?.tagGroupId) {
        const r = await api.getCategoriesForTagGroup(tagGroup.tagGroupId);
        setTagCategories(r);
      }
    };
    fetchData();
  }, [tagGroup]);

  const loadExpenses = async (id: number) => {
    setSelectedTagId(id);
    setLoadingExpenses(true);
    try {
      const r = await api.getExpensesByTag(id);
      setExpenses(r);
    } finally {
      setLoadingExpenses(false);
    }
  };

  useEffect(() => {
    if (tagId) {
      loadExpenses(tagId);
    }
  }, [tagId]);

  const totals = useMemo(() => {
    return tagsSummary.reduce(
      (acc, x) => ({
        valueSum: acc.valueSum + (x.valueSum ?? 0),
        costSum: acc.costSum + (x.costSum ?? 0),
      }),
      { valueSum: 0, costSum: 0 }
    );
  }, [tagsSummary]);

  const selectedTagName =
    tagsSummary.find((t) => t.tagId === selectedTagId)?.tagName ?? `#${selectedTagId}`;

  return (
    <section className="page">
      <header className="page__header">
        <div>
          <button type="button" className="page__back" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <h1 className="page__title">{tagGroup?.name ?? "Tag summary"}</h1>
          <p className="page__subtitle">
            {tagsSummary.length} tags · <strong>{fmtMoney(totals.costSum)} PLN</strong> total cost
            {tagCategories && tagCategories.length > 0 && (
              <> · Categories: {tagCategories.map((c) => c.name).join(", ")}</>
            )}
          </p>
        </div>
      </header>

      <div className="cols cols--2">
        <div className={`card ${loadingSummary ? "is-loading" : ""}`}>
          {loadingSummary && <div className="card__loading-bar" aria-hidden="true" />}
          <table className="tbl tbl--dense">
            <thead>
              <tr>
                <th>Tag</th>
                <th className="tbl__num">Value</th>
                <th className="tbl__num">Cost</th>
              </tr>
            </thead>
            <tbody>
              {tagsSummary.map((x) => {
                const pct =
                  totals.costSum > 0
                    ? Math.min(100, Math.round((x.costSum / totals.costSum) * 100))
                    : 0;
                const isSelected = x.tagId === selectedTagId;
                return (
                  <tr
                    key={x.tagId}
                    className={`is-link ${isSelected ? "is-selected-row" : ""}`}
                    onClick={() => loadExpenses(x.tagId)}
                  >
                    <td>
                      <div className="tbl__strong">#{x.tagName}</div>
                      <div className="progress">
                        <span style={{ width: `${pct}%` }} />
                      </div>
                    </td>
                    <td className="tbl__num tbl__muted">{fmtMoney(x.valueSum)}</td>
                    <td className="tbl__num tbl__strong">
                      <div>{fmtMoney(x.costSum)}</div>
                      <div className="tbl__muted" style={{ fontSize: 11.5 }}>
                        {pct}%
                      </div>
                    </td>
                  </tr>
                );
              })}
              {tagsSummary.length === 0 && (
                <tr>
                  <td colSpan={3} className="tbl__empty">
                    {loadingSummary ? (
                      <span className="loader">
                        <span className="loader__spinner" />
                        Loading tags…
                      </span>
                    ) : (
                      "No tags found"
                    )}
                  </td>
                </tr>
              )}
            </tbody>
            {tagsSummary.length > 0 && (
              <tfoot>
                <tr>
                  <td>Total</td>
                  <td className="tbl__num">{fmtMoney(totals.valueSum)}</td>
                  <td className="tbl__num">{fmtMoney(totals.costSum)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        <div>
          <div className="section__head">
            <div className="section__title-wrap">
              <h2 className="section__title">Expenses · #{selectedTagName}</h2>
              <span className="section__meta">{expenses?.length ?? 0} items</span>
            </div>
          </div>
          <Table
            expenses={expenses}
            showTags={false}
            refreshCallback={() => loadExpenses(selectedTagId)}
            loading={loadingExpenses}
          />
        </div>
      </div>
    </section>
  );
}
