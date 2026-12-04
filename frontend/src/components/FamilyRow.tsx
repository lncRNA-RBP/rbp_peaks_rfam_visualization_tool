import { Link } from "react-router-dom";
import type { FamilySummary } from "../types";
import StructureImage from "./StructureImage";
import { familyStructureUrl, peakStructureUrl } from "../api/client";
import { evalue, num } from "../format";

interface Props {
  family: FamilySummary;
  rbpName: string;
  color: string;
}

// Uniform zoom for the compact preview structures (see StructureImage).
const PREVIEW_SCALE = 1.25;

// The whole row is a single link to the expanded family view.
export default function FamilyRow({ family, rbpName, color }: Props) {
  const to = `/rbp/${rbpName}/family/${family.accession}`;
  return (
    <Link to={to} className="family-row">
      <div className="family-row__accent" style={{ background: color }} />
      <div className="family-row__body">
        <div className="family-row__head">
          <div>
            <span className="family-row__name">{family.family_id}</span>
            <span className="family-row__acc">{family.accession}</span>
          </div>
          <div className="family-row__metrics">
            <span>
              best bit-score <b>{num(family.best_bit_score, 1)}</b>
            </span>
            <span>
              best E-value <b>{evalue(family.best_evalue)}</b>
            </span>
            <span className="family-row__expand">Open expanded view &rarr;</span>
          </div>
        </div>

        <div className="family-row__structures">
          <figure className="structure-cell">
            <figcaption className="structure-cell__caption">
              {family.family_id} Structure
            </figcaption>
            <div className="structure-cell__canvas">
              <StructureImage
                src={
                  family.rfam_svg_file
                    ? familyStructureUrl(family.rfam_svg_file)
                    : null
                }
                label={family.rfam_svg_file}
                alt={`${family.family_id} Rfam structure`}
                scale={PREVIEW_SCALE}
              />
            </div>
          </figure>

          <figure className="structure-cell">
            <figcaption className="structure-cell__caption">
              Peak Structure
              <span className="structure-cell__count">
                {family.hit_count} peaks
              </span>
            </figcaption>
            <div className="structure-cell__canvas">
              <StructureImage
                src={
                  family.svg_file
                    ? peakStructureUrl(rbpName, family.svg_file)
                    : null
                }
                label={family.svg_file}
                alt={`${rbpName} × ${family.family_id} peak structure`}
                scale={PREVIEW_SCALE}
              />
            </div>
          </figure>
        </div>
      </div>
    </Link>
  );
}
