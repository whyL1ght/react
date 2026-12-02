// Simple horizontal chart. Every row is a button: row = { id, label, value }.
// On click we call onSelect(row.id), so the label can be translated without changing the id.
export default function BarList({ title, rows, onSelect }) {
  const max = Math.max(1, ...rows.map((r) => r.value));

  return (
    <div className="card">
      <h3>{title}</h3>
      {rows.map((row) => (
        <button
          key={row.id}
          className="bar-row"
          onClick={() => onSelect(row.id)}
        >
          <span className="bar-label">{row.label}</span>
          <span className="bar-track">
            <span
              className="bar-fill"
              style={{ width: `${(row.value / max) * 100}%` }}
            />
          </span>
          <span className="bar-value">{row.value}</span>
        </button>
      ))}
    </div>
  );
}
