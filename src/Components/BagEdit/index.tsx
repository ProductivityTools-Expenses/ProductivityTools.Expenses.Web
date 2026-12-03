import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import * as api from "../../Services/apiService";
import Bag from "../../Objects/Bag";
import Category from "../../Objects/Category";
import BagCategoryEdit from "../../Objects/BagCategoryEdit";

export function BagEdit() {
  const navigate = useNavigate();
  const { bagId } = useParams();

  const [bag, setBag] = useState<Bag>({
    bagId: null,
    name: "",
    description: "",
    categories: null,
  });

  const [categories, setCategories] = useState<BagCategoryEdit[]>([]);
  const [notAssignedCategories, setNotAssignedCategories] = useState<Category[]>([]);
  const [selectedNewCategoryId, setSelectedNewCategoryId] = useState<string>("");
  const [bagCategoryIdsToRemove, setBagCategoryIdsToRemove] = useState<number[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      const data = await api.bagGet(Number(bagId));
      if (data) setBag(data);
    };
    if (bagId != null) {
      fetchData();
    }
  }, [bagId]);

  useEffect(() => {
    const fetchData = async () => {
      if (bag.bagId) {
        const data = await api.getCategories(bag.bagId);
        setCategories(data ?? []);
      }
    };
    fetchData();
  }, [bag.bagId]);

  useEffect(() => {
    const fetchData = async () => {
      const data: Category[] = (await api.getCategories(null)) ?? [];
      setNotAssignedCategories(data);
      if (data[0]?.categoryId != null) {
        setSelectedNewCategoryId(String(data[0].categoryId));
      }
    };
    fetchData();
  }, []);

  const save = async () => {
    await api.bagSave(bag, categories);
    if (bagCategoryIdsToRemove.length > 0) {
      await api.removeCategoryFromBagCategory(bagCategoryIdsToRemove);
    }
    navigate("/BagsTable");
  };

  const addCategoryToBag = () => {
    const selectedCategory = notAssignedCategories.find(
      (x) => x.categoryId === Number(selectedNewCategoryId)
    );
    if (!selectedCategory) return;
    if (categories.some((c) => c.categoryId === selectedCategory.categoryId)) return;
    setCategories((prev) => [
      ...prev,
      {
        categoryId: selectedCategory.categoryId,
        name: selectedCategory.name,
        bagCategoryId: null,
      },
    ]);
  };

  const removeCategoryFromTheBag = (category: BagCategoryEdit) => {
    if (category.bagCategoryId) {
      setBagCategoryIdsToRemove((prev) => [...prev, category.bagCategoryId!]);
    }
    setCategories((prev) =>
      prev.filter(
        (item) => item.categoryId !== category.categoryId && item.name !== category.name
      )
    );
  };

  const editCategory = (categoryId: number | null) => {
    navigate(`/CategoryEdit/${categoryId}/BagEdit/${bagId}`);
  };

  return (
    <section className="page">
      <header className="page__header">
        <div>
          <Link className="page__back" to="/BagsTable">
            ← All bags
          </Link>
          <h1 className="page__title">{bagId ? `Edit bag · ${bag.name || `#${bagId}`}` : "Add bag"}</h1>
        </div>
      </header>

      <div className="card card--pad">
        <div className="form">
          <section className="form__section">
            <h2 className="form__section-title">Details</h2>
            <div className="form__grid form__grid--2">
              <div className="field">
                <label className="field__label" htmlFor="f-bag-name">
                  Name
                </label>
                <div className="field__input">
                  <input
                    id="f-bag-name"
                    name="name"
                    type="text"
                    value={bag.name || ""}
                    onChange={(e) => setBag({ ...bag, name: e.target.value })}
                    autoFocus
                  />
                </div>
              </div>

              <div className="field">
                <label className="field__label" htmlFor="f-bag-desc">
                  Description
                </label>
                <div className="field__input">
                  <input
                    id="f-bag-desc"
                    name="description"
                    type="text"
                    value={bag.description || ""}
                    onChange={(e) => setBag({ ...bag, description: e.target.value })}
                  />
                </div>
              </div>
            </div>
          </section>

          <footer className="form__footer">
            <div />
            <div className="form__footer-right">
              <Link className="btn btn--ghost" to="/BagsTable">
                Cancel
              </Link>
              <button type="button" className="btn btn--primary" onClick={save}>
                Save
              </button>
            </div>
          </footer>
        </div>
      </div>

      <div className="section">
        <div className="section__head">
          <div className="section__title-wrap">
            <h2 className="section__title">Assigned categories</h2>
            <span className="section__meta">{categories.length} assigned</span>
          </div>
        </div>

        <div className="card">
          <table className="tbl tbl--dense">
            <thead>
              <tr>
                <th>Category</th>
                <th className="tbl__num">Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category.categoryId ?? category.name}>
                  <td className="tbl__strong">{category.name}</td>
                  <td className="tbl__num tbl__nowrap">
                    <button
                      type="button"
                      className="tbl__link"
                      onClick={() => editCategory(category.categoryId)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="tbl__link tbl__link--danger"
                      style={{ marginLeft: 12 }}
                      onClick={() => removeCategoryFromTheBag(category)}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
              {categories.length === 0 && (
                <tr>
                  <td colSpan={2} className="tbl__empty">
                    No categories assigned to this bag
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {notAssignedCategories.length > 0 && (
            <div className="inline-form">
              <div className="field__input">
                <select
                  name="categories"
                  value={selectedNewCategoryId}
                  onChange={(e) => setSelectedNewCategoryId(e.target.value)}
                >
                  {notAssignedCategories.map((x) => (
                    <option key={x.categoryId} value={x.categoryId ?? ""}>
                      {x.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                style={{ height: 36 }}
                onClick={addCategoryToBag}
              >
                ＋ Assign category
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
