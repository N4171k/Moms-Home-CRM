import { useMemo, useState } from "react";

const PAGE_SIZES = [10, 25, 50, 100];

// Generic sortable, paginated table used by every task page.
// Returns to page 1 whenever the sort column/direction or the data changes;
// per-page pageSize is remembered across renders.
export default function DataTable({ title, rows, columns, defaultPageSize = 10 }) {
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState(1);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const sorted = useMemo(() => {
    if (!sortKey) return rows;
    const copy = [...rows];
    copy.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * sortDir;
      return String(av ?? "").localeCompare(String(bv ?? "")) * sortDir;
    });
    return copy;
  }, [rows, sortKey, sortDir]);

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pageRows = sorted.slice(safePage * pageSize, safePage * pageSize + pageSize);

  if (!rows || !rows.length) {
    return (
      <div className="table-card">
        {title && <h4 className="table-title">{title}</h4>}
        <div className="empty-state">No data to display.</div>
      </div>
    );
  }

  const cols = columns || Object.keys(rows[0]).map((k) => ({ key: k, label: k }));

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir((d) => -d);
    else {
      setSortKey(key);
      setSortDir(1);
    }
    setPage(0);
  };

  const goTo = (p) => setPage(Math.max(0, Math.min(p, totalPages - 1)));

  const from = total ? safePage * pageSize + 1 : 0;
  const to = Math.min(total, (safePage + 1) * pageSize);

  return (
    <div className="table-card">
      {title && <h4 className="table-title">{title}</h4>}
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {cols.map((c) => (
                <th key={c.key} className={typeof rows[0]?.[c.key] === "number" ? "num" : ""} onClick={() => toggleSort(c.key)}>
                  {c.label || c.key}
                  {sortKey === c.key ? (sortDir === 1 ? " \u25B2" : " \u25BC") : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row, i) => (
              <tr key={i}>
                {cols.map((c) => (
                  <td key={c.key} className={typeof row[c.key] === "number" ? "num" : ""}>
                    {formatCell(row[c.key])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="pagination">
        <div className="pagination-info">
          {"Showing "}
          {from}
          {"\u2013"}
          {to}
          {" of "}
          {total} {total === 1 ? "row" : "rows"}
        </div>
        <div className="pagination-controls">
          {total > pageSize && (
            <>
              <button className="btn btn-page" onClick={() => goTo(safePage - 1)} disabled={safePage === 0}>
                {"\u2039 Prev"}
              </button>
              <span className="pagination-page">
                {safePage + 1} / {totalPages}
              </span>
              <button className="btn btn-page" onClick={() => goTo(safePage + 1)} disabled={safePage >= totalPages - 1}>
                {"Next \u203A"}
              </button>
            </>
          )}
          <select
            className="page-size"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(0);
            }}
            aria-label="Rows per page"
          >
            {PAGE_SIZES.map((s) => (
              <option key={s} value={s}>
                {s} / page
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

function formatCell(v) {
  if (v === true) return <span className="badge badge-green">Yes</span>;
  if (v === false) return <span className="badge badge-gray">No</span>;
  if (v === null || v === undefined || v === "") return "\u2014";
  if (typeof v === "number" && !Number.isInteger(v)) return v.toFixed(2);
  return String(v);
}