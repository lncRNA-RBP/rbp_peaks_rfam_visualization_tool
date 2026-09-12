import { Link, useParams } from "react-router-dom";
import { fetchRbp } from "../api/client";
import { useFetch } from "../useFetch";
import RbpCard from "../components/RbpCard";
import FamilyPie from "../components/FamilyPie";
import FamilyRow from "../components/FamilyRow";
import { familyColor } from "../palette";

export default function RbpPage() {
  const { rbpName = "" } = useParams();
  const { data, loading, error } = useFetch(
    () => fetchRbp(rbpName),
    [rbpName],
  );

  if (loading) return <p className="muted page-pad">Loading {rbpName}…</p>;
  if (error)
    return (
      <div className="page-pad">
        <p className="error">Could not load {rbpName} — {error}.</p>
        <Link to="/" className="backlink">&larr; Back to search</Link>
      </div>
    );
  if (!data) return null;

  const totalHits = data.families.reduce((s, f) => s + f.hit_count, 0);

  return (
    <div className="rbp-page">
      <div className="page-pad">
        <Link to="/" className="backlink">&larr; Search</Link>
      </div>

      <section className="rbp-top">
        <RbpCard
          rbp={data.rbp}
          hitCount={totalHits}
          familyCount={data.families.length}
        />
        <div className="rbp-top__pie">
          <h2 className="section-label">Peaks by Rfam family</h2>
          <FamilyPie families={data.families} rbpName={rbpName} />
        </div>
      </section>

      <section className="rbp-families">
        <h2 className="section-label">
          Rfam families &middot; {data.families.length}
        </h2>
        <div className="family-list">
          {data.families.map((f, i) => (
            <FamilyRow
              key={f.rfam_id}
              family={f}
              rbpName={rbpName}
              color={familyColor(i)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
