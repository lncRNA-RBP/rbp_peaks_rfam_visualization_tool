import { fetchRbps } from "../api/client";
import { useFetch } from "../useFetch";
import SearchBar from "../components/SearchBar";

export default function SearchPage() {
  const { data, loading, error } = useFetch(fetchRbps, []);

  return (
    <div className="search-page">
      <div className="search-hero">
        <h1 className="search-hero__title">
          RBP Binding Peaks Exploration
          <br />
          <span className="search-hero__title-sub">× Rfam Explorer</span>
        </h1>

        {loading && <p className="muted">Loading proteins…</p>}
        {error && (
          <p className="error">
            Could not load RBPs — {error}. Is the API running?
          </p>
        )}
        {data && <SearchBar items={data.rbps} />}
        {data && (
          <p className="search-hero__hint">
            {data.rbps.length} protein{data.rbps.length === 1 ? "" : "s"} with
            hits. Start typing to search.
          </p>
        )}
      </div>
    </div>
  );
}
