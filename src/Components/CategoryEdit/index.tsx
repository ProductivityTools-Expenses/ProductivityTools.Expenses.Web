import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import * as api from "../../Services/apiService";
import Category from "../../Objects/Category";
import TagGroup from "../../Objects/TagGroup";

export function CategoryEdit() {
  const { categoryId, backUrl, urlParam } = useParams();
  const navigate = useNavigate();

  const [category, setCategory] = useState<Category>({
    categoryId: null,
    name: "",
  });
  const [tagGroups, setTagGroups] = useState<TagGroup[]>([]);
  const [allTagGroups, setAllTagGroups] = useState<TagGroup[]>([]);
  const [selectedTagGroupId, setSelectedTagGroupId] = useState<string>("");

  useEffect(() => {
    const getCategory = async () => {
      const data = await api.getCategory(Number(categoryId));
      if (data) setCategory(data);
    };
    if (categoryId !== undefined) {
      getCategory();
    }
  }, [categoryId]);

  const loadCategoryTagGroups = async (catId: number) => {
    const data = await api.getTagGroupForCategory(catId);
    setTagGroups(data ?? []);
  };

  useEffect(() => {
    if (category.categoryId) {
      loadCategoryTagGroups(category.categoryId);
    }
  }, [category.categoryId]);

  useEffect(() => {
    const getAllTagGroups = async () => {
      const data: TagGroup[] = (await api.getAllTagGroups()) ?? [];
      setAllTagGroups(data);
      if (data[0]?.tagGroupId != null) {
        setSelectedTagGroupId(String(data[0].tagGroupId));
      }
    };
    getAllTagGroups();
  }, []);

  const backTarget = backUrl != null ? `/${backUrl}/${urlParam}` : "/CategoriesTable";

  const save = async () => {
    await api.saveCategory(category);
    navigate(backTarget);
  };

  const addTagGroupToCategory = async () => {
    if (!selectedTagGroupId || !categoryId) return;
    await api.addTagGroupToCategory(Number(selectedTagGroupId), Number(categoryId));
    await loadCategoryTagGroups(Number(categoryId));
  };

  return (
    <section className="page">
      <header className="page__header">
        <div>
          <Link className="page__back" to={backTarget}>
            ← Back
          </Link>
          <h1 className="page__title">
            {categoryId ? `Edit category · ${category.name || `#${categoryId}`}` : "Add category"}
          </h1>
        </div>
      </header>

      <div className="card card--pad">
        <div className="form">
          <section className="form__section">
            <h2 className="form__section-title">Details</h2>
            <div className="field">
              <label className="field__label" htmlFor="f-cat-name">
                Name
              </label>
              <div className="field__input">
                <input
                  id="f-cat-name"
                  name="name"
                  type="text"
                  value={category.name || ""}
                  onChange={(e) => setCategory({ ...category, name: e.target.value })}
                  autoFocus
                />
              </div>
            </div>
          </section>

          <footer className="form__footer">
            <div />
            <div className="form__footer-right">
              <Link className="btn btn--ghost" to={backTarget}>
                Cancel
              </Link>
              <button type="button" className="btn btn--primary" onClick={save}>
                Save
              </button>
            </div>
          </footer>
        </div>
      </div>

      {categoryId && (
        <div className="section">
          <div className="section__head">
            <div className="section__title-wrap">
              <h2 className="section__title">Assigned tag groups</h2>
              <span className="section__meta">{tagGroups.length} assigned</span>
            </div>
          </div>

          <div className="card">
            <table className="tbl tbl--dense">
              <thead>
                <tr>
                  <th>Tag group</th>
                </tr>
              </thead>
              <tbody>
                {tagGroups.map((x) => (
                  <tr key={x.tagGroupId}>
                    <td className="tbl__strong">{x.name}</td>
                  </tr>
                ))}
                {tagGroups.length === 0 && (
                  <tr>
                    <td className="tbl__empty">No tag groups assigned to this category</td>
                  </tr>
                )}
              </tbody>
            </table>

            {allTagGroups.length > 0 && (
              <div className="inline-form">
                <div className="field__input">
                  <select
                    name="tags"
                    value={selectedTagGroupId}
                    onChange={(e) => setSelectedTagGroupId(e.target.value)}
                  >
                    {allTagGroups.map((x) => (
                      <option key={x.tagGroupId} value={x.tagGroupId ?? ""}>
                        {x.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  style={{ height: 36 }}
                  onClick={addTagGroupToCategory}
                >
                  ＋ Add tag group
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
