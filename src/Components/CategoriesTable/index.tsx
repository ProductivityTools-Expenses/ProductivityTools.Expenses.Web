import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import * as api from "../../Services/apiService";
import Category from "../../Objects/Category";

export function CategoriesTable() {
  const [categories, setCategories] = useState<Category[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      const data = await api.getCategoriesAll();
      setCategories(data ?? []);
    };
    fetchData();
  }, []);

  return (
    <section className="page">
      <header className="page__header">
        <div>
          <h1 className="page__title">Categories</h1>
          <p className="page__subtitle">{categories.length} categories</p>
        </div>
        <div className="page__actions">
          <Link className="btn btn--primary" to="/CategoryEdit">
            ＋ Add category
          </Link>
        </div>
      </header>

      <div className="card">
        <table className="tbl">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th className="tbl__num">Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((x) => (
              <tr
                key={x.categoryId}
                className="is-link"
                onClick={() => navigate(`/CategoryEdit/${x.categoryId}`)}
              >
                <td className="tbl__muted tbl__nowrap">#{x.categoryId}</td>
                <td className="tbl__strong">{x.name}</td>
                <td className="tbl__num tbl__nowrap" onClick={(e) => e.stopPropagation()}>
                  <Link className="tbl__link" to={`/CategoryEdit/${x.categoryId}`}>
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
            {categories.length === 0 && (
              <tr>
                <td colSpan={3} className="tbl__empty">
                  No categories found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
