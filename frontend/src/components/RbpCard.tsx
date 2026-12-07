import type { RbpCard as RbpCardData } from "../types";
import { text } from "../format";

interface Props {
  rbp: RbpCardData;
  familyCount: number;
}

export default function RbpCard({ rbp, familyCount }: Props) {
  return (
    <div className="rbp-card">
      <div className="rbp-card__eyebrow">RNA-binding protein</div>
      <h1 className="rbp-card__name">{rbp.rbp_name}</h1>
      {rbp.rbp_full_name && (
        <p className="rbp-card__fullname">{rbp.rbp_full_name}</p>
      )}
      <div className="rbp-card__meta">
        {rbp.species && (
          <div className="rbp-card__meta-row">
            <span className="rbp-card__meta-label">Species</span>
            <span className="rbp-card__species">{rbp.species}</span>
          </div>
        )}
        {rbp.cell_lines.length > 0 && (
          <div className="rbp-card__meta-row">
            <span className="rbp-card__meta-label">Cell lines</span>
            <span className="rbp-card__chips">
              {rbp.cell_lines.map((c) => (
                <span key={c} className="chip">
                  {c}
                </span>
              ))}
            </span>
          </div>
        )}
        {rbp.rbp_domain && (
          <div className="rbp-card__meta-row">
            <span className="rbp-card__meta-label">Domain</span>
            <span className="rbp-card__species">{rbp.rbp_domain}</span>
          </div>
        )}
      </div>
      <dl className="rbp-card__stats">
        <div>
          <dt>eCLIP peaks</dt>
          <dd>{rbp.peak_count ?? text(null)}</dd>
        </div>
        <div>
          <dt>Rfam hits</dt>
          <dd>{rbp.hit_count ?? text(null)}</dd>
        </div>
        <div>
          <dt>Rfam families</dt>
          <dd>{familyCount}</dd>
        </div>
      </dl>
      <p className="rbp-card__description">
        {rbp.rbp_description ? rbp.rbp_description : text(null)}
      </p>
    </div>
  );
}
