function PaperSkeletons({ count = 4, listView = false }) {
  return (
    <div className={listView ? "paper-list-view" : "paper-grid"} aria-busy="true" aria-label="Loading papers">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="paper-card skeleton-card">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
            <div style={{ display: "flex", gap: 6 }}>
              <span className="skeleton-line" style={{ width: 52, height: 20, borderRadius: 999 }} />
              <span className="skeleton-line" style={{ width: 44, height: 20, borderRadius: 999 }} />
              <span className="skeleton-line" style={{ width: 84, height: 20, borderRadius: 999 }} />
            </div>
            <span className="skeleton-line" style={{ width: 32, height: 32, borderRadius: 8 }} />
          </div>
          <span className="skeleton-line" style={{ width: "86%", height: 20 }} />
          <span className="skeleton-line" style={{ width: "62%", height: 14 }} />
          <span className="skeleton-line" style={{ width: "100%", height: 12 }} />
          <span className="skeleton-line" style={{ width: "92%", height: 12 }} />
          <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
            <span className="skeleton-line" style={{ width: 68, height: 20 }} />
            <span className="skeleton-line" style={{ width: 78, height: 20 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default PaperSkeletons;
