// Triggers a native browser download of a CSV string already present in the
// backend response (no second network round-trip, no server-side storage).
export default function ExportButton({ csv, filename = "export.csv", label = "Download CSV" }) {
  if (!csv) return null;
  return (
    <button
      className="btn btn-primary"
      onClick={() => {
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }}
    >
      {"\u2B07"} {label}
    </button>
  );
}