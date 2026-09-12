import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { RbpIndexItem } from "../types";

interface Props {
  items: RbpIndexItem[];
}

export default function SearchBar({ items }: Props) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 12);
    return items
      .filter(
        (r) =>
          r.rbp_name.toLowerCase().includes(q) ||
          (r.rbp_full_name ?? "").toLowerCase().includes(q),
      )
      .slice(0, 12);
  }, [query, items]);

  function choose(item: RbpIndexItem) {
    navigate(`/rbp/${item.rbp_name}`);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open || matches.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, matches.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (matches[highlight]) choose(matches[highlight]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="searchbar">
      <input
        ref={inputRef}
        className="searchbar__input"
        type="text"
        placeholder="Search RNA-binding proteins…  (e.g. EFTUD2)"
        value={query}
        autoFocus
        spellCheck={false}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setHighlight(0);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={onKeyDown}
      />
      {open && matches.length > 0 && (
        <ul className="searchbar__list">
          {matches.map((r, i) => (
            <li
              key={r.rbp_id}
              className={
                i === highlight
                  ? "searchbar__item searchbar__item--active"
                  : "searchbar__item"
              }
              onMouseEnter={() => setHighlight(i)}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(r);
              }}
            >
              <span className="searchbar__name">{r.rbp_name}</span>
              <span className="searchbar__full">{r.rbp_full_name ?? ""}</span>
              <span className="searchbar__counts">
                {r.hit_count} peaks &middot; {r.family_count} families
              </span>
            </li>
          ))}
        </ul>
      )}
      {open && query.trim() && matches.length === 0 && (
        <ul className="searchbar__list">
          <li className="searchbar__empty">No RBP matches “{query}”</li>
        </ul>
      )}
    </div>
  );
}
