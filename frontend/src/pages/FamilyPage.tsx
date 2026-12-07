import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  fetchFamily,
  familyStructureUrl,
  peakStructureUrl,
} from "../api/client";
import { useFetch } from "../useFetch";
import StructureImage from "../components/StructureImage";
import PeaksTable from "../components/PeaksTable";
import { evalue, num, rfamUrl } from "../format";

// Larger uniform zoom for the blown-up expanded structures.
const EXPANDED_SCALE = 1.9;
// Aspect ratio (width / height) at or above which a structure is "long" and the
// two structures stack top/bottom (full width) instead of sitting side by side.
const LONG_ASPECT = 1.5;

export default function FamilyPage() {
  const { rbpName = "", accession = "" } = useParams();
  const { data, loading, error } = useFetch(
    () => fetchFamily(rbpName, accession),
    [rbpName, accession],
  );

  // Aspect ratios of the two structures, measured once their SVGs load.
  const [ratios, setRatios] = useState<{ rfam?: number; peak?: number }>({});
  useEffect(() => setRatios({}), [rbpName, accession]);
  const stacked =
    (ratios.rfam ?? 0) >= LONG_ASPECT || (ratios.peak ?? 0) >= LONG_ASPECT;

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

      <section
        className={
          stacked
            ? "family-page__structures family-page__structures--stacked"
            : "family-page__structures"
        }
      >
        <figure className="structure-cell structure-cell--large">
          <figcaption className="structure-cell__caption">
            {family.family_id} Structure
          </figcaption>
          <div className="structure-cell__canvas structure-cell__canvas--large">
            <StructureImage
              src={
                family.rfam_svg_file
                  ? familyStructureUrl(family.rfam_svg_file)
                  : null
              }
              label={family.rfam_svg_file}
              alt={`${family.family_id} Rfam structure`}
              scale={EXPANDED_SCALE}
              onNatural={(w, h) =>
                setRatios((r) => ({ ...r, rfam: h > 0 ? w / h : 0 }))
              }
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
              src={
                family.svg_file
                  ? peakStructureUrl(rbpName, family.svg_file)
                  : null
              }
              label={family.svg_file}
              alt={`${rbpName} × ${family.family_id} peak structure`}
              scale={EXPANDED_SCALE}
              onNatural={(w, h) =>
                setRatios((r) => ({ ...r, peak: h > 0 ? w / h : 0 }))
              }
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
