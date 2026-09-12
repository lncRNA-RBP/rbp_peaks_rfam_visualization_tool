import { Link, useParams } from "react-router-dom";
import { fetchFamily } from "../api/client";
import { useFetch } from "../useFetch";
import StructureImage from "../components/StructureImage";
import PeaksTable from "../components/PeaksTable";
import { evalue, num, rfamUrl } from "../format";

// Larger uniform zoom for the blown-up expanded structures.
const EXPANDED_SCALE = 1.9;

export default function FamilyPage() {
  const { rbpName = "", accession = "" } = useParams();
  const { data, loading, error } = useFetch(
    () => fetchFamily(rbpName, accession),
    [rbpName, accession],
  );

  if (loading)
    return <p className="muted page-pad">Loading {accession}…</p>;
  if (error)
    return (
      <div className="page-pad">
        <p className="error">Could not load {accession} — {error}.</p>
        <Link to={`/rbp/${rbpName}`} className="backlink">
          &larr; Back to {rbpName}
        </Link>
      </div>
    );
  if (!data) return null;

  const { family, peaks } = data;

  return (
    <div className="family-page">
      <div className="page-pad">
        <Link to={`/rbp/${rbpName}`} className="backlink">
          &larr; {rbpName}
        </Link>
      </div>

      <header className="family-page__head page-pad">
        <div>
          <h1 className="family-page__title">{family.family_id}</h1>
          <a
            className="family-page__acc"
            href={rfamUrl(family.accession)}
            target="_blank"
            rel="noreferrer"
          >
            {family.accession} {"↗"}
          </a>
        </div>
        <dl className="family-page__metrics">
          <div>
            <dt>{rbpName} peaks</dt>
            <dd>{family.hit_count}</dd>
          </div>
          <div>
            <dt>Best bit-score</dt>
            <dd>{num(family.best_bit_score, 1)}</dd>
          </div>
          <div>
            <dt>Best E-value</dt>
            <dd>{evalue(family.best_evalue)}</dd>
          </div>
        </dl>
      </header>

      <section className="family-page__structures">
        <figure className="structure-cell structure-cell--large">
          <figcaption className="structure-cell__caption">
            {family.family_id} Structure
          </figcaption>
          <div className="structure-cell__canvas structure-cell__canvas--large">
            <StructureImage
              filename={family.rfam_svg_file}
              alt={`${family.family_id} Rfam structure`}
              scale={EXPANDED_SCALE}
            />
          </div>
        </figure>
        <figure className="structure-cell structure-cell--large">
          <figcaption className="structure-cell__caption">
            Peak Structure
            <span className="structure-cell__count">
              {family.hit_count} peaks
            </span>
          </figcaption>
          <div className="structure-cell__canvas structure-cell__canvas--large">
            <StructureImage
              filename={family.svg_file}
              alt={`${rbpName} × ${family.family_id} peak structure`}
              scale={EXPANDED_SCALE}
            />
          </div>
        </figure>
      </section>

      <section className="family-page__peaks page-pad">
        <h2 className="section-label">
          Peaks &middot; {peaks.length}
          {data.returned >= data.limit ? ` (showing first ${data.limit})` : ""}
        </h2>
        <PeaksTable peaks={peaks} />
      </section>
    </div>
  );
}
