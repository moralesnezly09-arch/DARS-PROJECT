import { Link } from "react-router-dom";
import { StarIcon } from "./Icons";

function PaperCard({ paper, onToggleBookmark, busy = false }) {
  const keywords = Array.isArray(paper.keywords)
    ? paper.keywords.filter(Boolean).slice(0, 3)
    : [];

  return (
    <article
      className={`paper-card ${
        String(paper.course || "").toUpperCase() === "BSIS" ? "is-bsis" : ""
      }`}
    >
      <div className="paper-card-top">
        <div className="paper-card-badges">
          {paper.course && (
            <span className="badge badge-maroon">{paper.course}</span>
          )}
          {paper.year && <span className="badge">{paper.year}</span>}
          {paper.semester && (
            <span className="badge badge-gold">{paper.semester}</span>
          )}
        </div>

        {onToggleBookmark && (
          <button
            type="button"
            className={`bookmark-star-btn ${
              paper.isBookmarked ? "is-active" : ""
            }`}
            onClick={() => onToggleBookmark(paper._id)}
            disabled={busy}
            title={paper.isBookmarked ? "Remove bookmark" : "Save bookmark"}
            aria-label={
              paper.isBookmarked ? "Remove bookmark" : "Save bookmark"
            }
          >
            <StarIcon size={17} filled={Boolean(paper.isBookmarked)} />
          </button>
        )}
      </div>

      <Link to={`/papers/${paper._id}`} className="paper-card-title">
        {paper.title}
      </Link>

      <div className="paper-card-meta">
        <span>{paper.author || "Unknown Author"}</span>
        {paper.adviser ? <span> · Adviser: {paper.adviser}</span> : null}
      </div>

      {paper.abstract && (
        <p className="paper-card-abstract">{paper.abstract}</p>
      )}

      {keywords.length > 0 && (
        <div className="paper-card-keywords">
          {keywords.map((kw, idx) => (
            <Link
              to={`/papers?search=${encodeURIComponent(kw)}`}
              className="keyword-pill keyword-pill-btn"
              key={`${kw}-${idx}`}
              title={`Filter papers by "${kw}"`}
            >
              {kw}
            </Link>
          ))}
        </div>
      )}

      <div className="paper-card-footer">
        <Link to={`/papers/${paper._id}`} className="btn-link">
          Read Study →
        </Link>
      </div>
    </article>
  );
}

export default PaperCard;
