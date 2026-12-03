import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import * as api from "../../Services/apiService";
import Bag from "../../Objects/Bag";

export function BagsTable() {
  const [bags, setBags] = useState<Bag[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      const data = await api.bagsGet();
      setBags(data ?? []);
    };
    fetchData();
  }, []);

  return (
    <section className="page">
      <header className="page__header">
        <div>
          <h1 className="page__title">Bags</h1>
          <p className="page__subtitle">
            {bags.length} bags · click a bag to view its expenses
          </p>
        </div>
        <div className="page__actions">
          <Link className="btn btn--primary" to="/BagAdd">
            ＋ Add bag
          </Link>
        </div>
      </header>

      <div className="card">
        <table className="tbl">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th className="hide-sm">Description</th>
              <th className="tbl__num">Actions</th>
            </tr>
          </thead>
          <tbody>
            {bags.map((x) => (
              <tr
                key={x.bagId}
                className="is-link"
                onClick={() => navigate(`/Expenses?bagId=${x.bagId}`)}
              >
                <td className="tbl__muted tbl__nowrap">#{x.bagId}</td>
                <td className="tbl__strong">{x.name}</td>
                <td className="tbl__muted hide-sm">{x.description || "—"}</td>
                <td className="tbl__num tbl__nowrap" onClick={(e) => e.stopPropagation()}>
                  <Link className="tbl__link" to={`/BagEdit/${x.bagId}`}>
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
            {bags.length === 0 && (
              <tr>
                <td colSpan={4} className="tbl__empty">
                  No bags found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
