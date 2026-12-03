import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import * as api from "../../Services/apiService";
import Bag from "../../Objects/Bag";
import Category from "../../Objects/Category";
import Expense from "../../Objects/Expense";
import ExpenseTag from "../../Objects/ExpenseTag";
import TagGroup from "../../Objects/TagGroup";
import Tag from "../../Objects/Tag";
import { fmtMoney, fmtQty, normalizeAmount } from "../../Tools/format";

export function ExpenseEdit() {
  const { expenseId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [bags, setBags] = useState<Bag[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<ExpenseTag[]>([]);
  const [tagGroups, setTagGroups] = useState<TagGroup[]>([]);
  const [selectedTagGroup, setSelectedTagGroup] = useState<number>(-1);
  const [allTags, setAllTags] = useState<Tag[]>([]);
  const [selectedNewTagIndex, setSelectedNewTagIndex] = useState<number>(0);

  const [expense, setExpense] = useState<Expense | null>(null);

  useEffect(() => {
    const getExpense = async () => {
      const data = await api.getExpense(Number(expenseId));
      if (data != null) {
        setExpense(data);
      }
    };
    if (expenseId != null) {
      getExpense();
    }
  }, [expenseId]);

  useEffect(() => {
    const getBags = async () => {
      const data: Bag[] = (await api.bagsGet()) ?? [];
      setBags(data);
      if (expenseId == null) {
        const paramBagId = searchParams.get("bagId");
        const paramCatId = searchParams.get("categoryId");
        const initialBagId = paramBagId ? Number(paramBagId) : data[0]?.bagId ?? null;
        const initialCatId = paramCatId ? Number(paramCatId) : null;
        setExpense((prev) => ({
          expenseId: null,
          name: "",
          date: dayjs().format("YYYY-MM-DD"),
          amount: 1,
          price: 0,
          priceString: "0",
          value: 0,
          deductions: 0,
          deductionsString: "0",
          additions: 0,
          additionsString: "0",
          cost: 0,
          comment: "",
          bag: null,
          category: null,
          tags: null,
          ...prev,
          bagId: prev?.bagId ?? initialBagId,
          categoryId: prev?.categoryId ?? initialCatId,
        }));
      }
    };
    getBags();
  }, [expenseId, searchParams]);

  useEffect(() => {
    const getCategories = async () => {
      if (expense?.bagId != null) {
        const data: Category[] = (await api.getCategories(expense.bagId)) ?? [];
        setCategories(data);
        setExpense((prev) => {
          if (!prev) return prev;
          const existsInBag = data.some((c) => c.categoryId === prev.categoryId);
          if (existsInBag) return prev;
          return { ...prev, categoryId: data[0]?.categoryId ?? null };
        });
      }
    };
    getCategories();
  }, [expense?.bagId]);

  useEffect(() => {
    const getTags = async () => {
      if (expenseId) {
        const data = await api.getTags([Number(expenseId)]);
        setTags(data ?? []);
      }
    };
    getTags();
  }, [expenseId]);

  useEffect(() => {
    const getTagGroup = async () => {
      if (expense?.categoryId) {
        const data: TagGroup[] = (await api.getTagGroupForCategory(expense.categoryId)) ?? [];
        setTagGroups(data);
        if (data.length > 0 && data[0].tagGroupId != null) {
          setSelectedTagGroup(data[0].tagGroupId);
        } else {
          setSelectedTagGroup(-1);
        }
      }
    };
    getTagGroup();
  }, [expense?.categoryId]);

  useEffect(() => {
    const getTags = async () => {
      if (selectedTagGroup > 0) {
        const data: Tag[] = (await api.getTagsByTagGroupId(selectedTagGroup)) ?? [];
        setAllTags(data);
        setSelectedNewTagIndex(0);
      } else {
        setAllTags([]);
      }
    };
    getTags();
  }, [selectedTagGroup]);

  const goBack = () => {
    const qs = new URLSearchParams();
    if (expense?.bagId) qs.set("bagId", String(expense.bagId));
    if (expense?.categoryId) qs.set("categoryId", String(expense.categoryId));
    navigate(`/Expenses${qs.toString() ? `?${qs.toString()}` : ""}`);
  };

  const save = async () => {
    if (!expense) return;
    await api.saveExpense(expense);
    if (expense.expenseId) {
      await api.saveTags(expense, tags);
    }
    goBack();
  };

  const handleDelete = async () => {
    if (!expense?.expenseId) return;
    if (!window.confirm(`Delete expense "${expense.name || "#" + expense.expenseId}"?`)) return;
    await api.deleteExpense(expense.expenseId);
    goBack();
  };

  const updateField = (patch: Partial<Expense>) => {
    setExpense((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const updateNumberField = (
    field: "amount" | "price" | "additions" | "deductions",
    raw: string
  ) => {
    const normalized = normalizeAmount(raw);
    const parsed = parseFloat(normalized);
    const num = Number.isFinite(parsed) ? parsed : 0;
    const stringField = field === "amount" ? null : (`${field}String` as const);
    setExpense((prev) => {
      if (!prev) return prev;
      const next: Expense = { ...prev, [field]: num };
      if (stringField) {
        (next as any)[stringField] = normalized;
      }
      return next;
    });
  };

  const removeTag = (expenseTagId: number | null, tagId: number | null) => {
    if (expenseTagId) {
      api.removeTagFromExpense(expenseTagId);
    }
    setTags((prev) =>
      prev.filter((x) =>
        expenseTagId != null ? x.expenseTagId !== expenseTagId : x.tagId !== tagId
      )
    );
  };

  const addTagToExpense = () => {
    const selectedNewTag = allTags[selectedNewTagIndex];
    if (!expense?.expenseId || !selectedNewTag) return;
    if (tags.some((t) => t.tagId === selectedNewTag.tagId)) return;
    const newTag: ExpenseTag = {
      expenseId: expense.expenseId,
      expenseTagId: null,
      tag: selectedNewTag,
      tagId: selectedNewTag.tagId!,
    };
    setTags((prev) => [...prev, newTag]);
  };

  const computedValue = (expense?.price || 0) * (expense?.amount || 0);
  const computedCost =
    Math.round(
      100 * (computedValue + (expense?.additions || 0) - (expense?.deductions || 0))
    ) / 100;

  const selectedBagName = bags.find((b) => b.bagId === expense?.bagId)?.name;
  const selectedCatName = categories.find((c) => c.categoryId === expense?.categoryId)?.name;

  return (
    <section className="page">
      <header className="page__header">
        <div>
          <button type="button" className="page__back" onClick={goBack}>
            ← Back to expenses
          </button>
          <h1 className="page__title">{expenseId ? "Edit expense" : "Add expense"}</h1>
          {(selectedBagName || selectedCatName) && (
            <p className="page__subtitle">
              {[selectedBagName, selectedCatName].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
      </header>

      {expense && (
        <div className="card card--pad">
          <div className="form">
            <section className="form__section">
              <h2 className="form__section-title">Details</h2>
              <div className="form__grid form__grid--2">
                <div className="field">
                  <label className="field__label" htmlFor="f-name">
                    Name
                  </label>
                  <div className="field__input">
                    <input
                      id="f-name"
                      name="name"
                      type="text"
                      placeholder="e.g. Blat dębowy 300cm"
                      value={expense.name ?? ""}
                      onChange={(e) => updateField({ name: e.target.value })}
                      autoFocus
                    />
                  </div>
                </div>

                <div className="field">
                  <span className="field__label">Date</span>
                  <DatePicker
                    format="YYYY.MM.DD"
                    value={expense.date ? dayjs(expense.date) : null}
                    onChange={(v) =>
                      v && v.isValid() && updateField({ date: v.format("YYYY-MM-DD") })
                    }
                    slotProps={{ textField: { size: "small", fullWidth: true } }}
                  />
                </div>
              </div>

              <div className="field">
                <label className="field__label" htmlFor="f-comment">
                  Comment
                </label>
                <div className="field__input">
                  <input
                    id="f-comment"
                    name="comment"
                    type="text"
                    placeholder="Optional note, receipt info, discount…"
                    value={expense.comment ?? ""}
                    onChange={(e) => updateField({ comment: e.target.value })}
                  />
                </div>
              </div>
            </section>

            <section className="form__section">
              <h2 className="form__section-title">Bag</h2>
              <div className="choices">
                {bags.map((b) => (
                  <button
                    key={b.bagId}
                    type="button"
                    className={`choice ${expense.bagId === b.bagId ? "is-selected" : ""}`}
                    onClick={() => updateField({ bagId: b.bagId })}
                  >
                    {b.name}
                  </button>
                ))}
              </div>
            </section>

            <section className="form__section">
              <h2 className="form__section-title">Category</h2>
              <div className="choices">
                {categories.map((c) => (
                  <button
                    key={c.categoryId}
                    type="button"
                    className={`choice ${expense.categoryId === c.categoryId ? "is-selected" : ""}`}
                    onClick={() => updateField({ categoryId: c.categoryId })}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </section>

            <section className="form__section">
              <h2 className="form__section-title">Amounts</h2>
              <div className="form__grid form__grid--3">
                <div className="field">
                  <label className="field__label" htmlFor="f-amount">
                    Amount (qty)
                  </label>
                  <div className="field__input">
                    <input
                      id="f-amount"
                      type="text"
                      inputMode="decimal"
                      value={expense.amount ?? ""}
                      onChange={(e) => updateNumberField("amount", e.target.value)}
                    />
                  </div>
                </div>

                <div className="field">
                  <label className="field__label" htmlFor="f-price">
                    Price
                  </label>
                  <div className="field__input">
                    <input
                      id="f-price"
                      type="text"
                      inputMode="decimal"
                      value={expense.priceString ?? expense.price ?? ""}
                      onChange={(e) => updateNumberField("price", e.target.value)}
                    />
                    <span className="field__adornment">PLN</span>
                  </div>
                </div>

                <div className="field">
                  <span className="field__label">Value</span>
                  <div className="field__input is-readonly">
                    <input type="text" readOnly value={fmtMoney(computedValue)} />
                    <span className="field__adornment">PLN</span>
                  </div>
                </div>

                <div className="field">
                  <label className="field__label" htmlFor="f-additions">
                    Additions
                  </label>
                  <div className="field__input">
                    <input
                      id="f-additions"
                      type="text"
                      inputMode="decimal"
                      value={expense.additionsString ?? expense.additions ?? ""}
                      onChange={(e) => updateNumberField("additions", e.target.value)}
                    />
                    <span className="field__adornment">PLN</span>
                  </div>
                  <p className="field__hint">Shipping, installation, extra fees.</p>
                </div>

                <div className="field">
                  <label className="field__label" htmlFor="f-deductions">
                    Deductions
                  </label>
                  <div className="field__input">
                    <input
                      id="f-deductions"
                      type="text"
                      inputMode="decimal"
                      value={expense.deductionsString ?? expense.deductions ?? ""}
                      onChange={(e) => updateNumberField("deductions", e.target.value)}
                    />
                    <span className="field__adornment">PLN</span>
                  </div>
                  <p className="field__hint">Discounts, cashback, rebates.</p>
                </div>

                <div className="field">
                  <span className="field__label">Final cost</span>
                  <div className="field__input is-readonly">
                    <input
                      type="text"
                      readOnly
                      value={fmtMoney(computedCost)}
                      style={{ fontWeight: 600, color: "var(--text)" }}
                    />
                    <span className="field__adornment">PLN</span>
                  </div>
                </div>
              </div>

              <div className="callout">
                <strong>Cost =</strong> {fmtQty(expense.amount)} × {fmtMoney(expense.price)} +{" "}
                {fmtMoney(expense.additions)} − {fmtMoney(expense.deductions)} ={" "}
                <strong>{fmtMoney(computedCost)} PLN</strong>
              </div>
            </section>

            {expense.expenseId != null && (
              <section className="form__section">
                <h2 className="form__section-title">Tags</h2>
                <div className="choices">
                  {tags.length === 0 ? (
                    <span className="tbl__muted" style={{ fontSize: 13 }}>
                      No tags assigned yet
                    </span>
                  ) : (
                    tags.map((x) => (
                      <span key={x.expenseTagId ?? x.tagId} className="pill pill--tag">
                        #{x.tag?.name}
                        <button
                          type="button"
                          className="pill__x"
                          title="Remove tag"
                          onClick={() => removeTag(x.expenseTagId, x.tagId)}
                        >
                          ×
                        </button>
                      </span>
                    ))
                  )}
                </div>

                {tagGroups.length > 0 && (
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                    <div className="field__input" style={{ height: 36, minWidth: 180 }}>
                      <select
                        value={selectedTagGroup}
                        onChange={(e) => setSelectedTagGroup(Number(e.target.value))}
                      >
                        {tagGroups.map((g) => (
                          <option key={g.tagGroupId} value={g.tagGroupId}>
                            {g.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field__input" style={{ height: 36, minWidth: 180 }}>
                      <select
                        value={selectedNewTagIndex}
                        onChange={(e) => setSelectedNewTagIndex(Number(e.target.value))}
                      >
                        {allTags.map((t, index) => (
                          <option key={t.tagId ?? index} value={index}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      style={{ height: 36 }}
                      onClick={addTagToExpense}
                    >
                      ＋ Add tag
                    </button>
                  </div>
                )}
              </section>
            )}

            <footer className="form__footer">
              <div>
                {expense.expenseId != null && (
                  <button type="button" className="btn btn--danger" onClick={handleDelete}>
                    Delete
                  </button>
                )}
              </div>
              <div className="form__footer-right">
                <button type="button" className="btn btn--ghost" onClick={goBack}>
                  Cancel
                </button>
                <button type="button" className="btn btn--primary" onClick={save}>
                  {expenseId ? "Save changes" : "Add expense"}
                </button>
              </div>
            </footer>
          </div>
        </div>
      )}
    </section>
  );
}
