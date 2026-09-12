import { Link } from "react-router-dom";
import type { FamilySummary } from "../types";
import StructureImage from "./StructureImage";
import { evalue, num } from "../format";

interface Props {
  family: FamilySummary;
  rbpName: string;
  color: string;
}

export default function FamilyRow({ family, rbpName, color }: Props) {
  const to = `/rbp/${rbpName}/family/${family.accession}`;
  return (
    <div className="family-row">
      <div className="family-row__accent" style={{ background: color }} />
      <div className="family-row__body">
        <div className="family-row__head">
          <div>
            <Link to={to} className="family-row__name">
              {family.family_id}
            </Link>
            <span className="family-row__acc">{family.accession}</span>
          </div>
          <div className="family-row__metrics">
            <span>
              best bit-score <b>{num(family.best_bit_score, 1)}</b>
            </span>
            <span>
              best E-value <b>{evalue(family.best_evalue)}</b>
            </span>
          </div>
        </div>

        <div className="family-row__structures">
          <figure className="structure-cell">
            <figcaption className="structure-cell__caption">
              {family.family_id} Structure
            </figcaption>
            <StructureImage
              filename={family.rfam_svg_file}
              alt={`${family.family_id} Rfam structure`}
            />
          </figure>

          <figure className="structure-cell">
            <figcaption className="structure-cell__caption">
              Peak Structure
              <span className="structure-cell__count">
                {family.hit_count} peaks
              </span>
            </figcaption>
            <StructureImage
              filename={family.svg_file}
              alt={`${rbpName} × ${family.family_id} peak structure`}
            />
          </figure>
        </div>

        <Link to={to} className="family-row__cta">
          View all peaks &amp; enlarged structures &rarr;
        </Link>
      </div>
    </div>
  );
}
