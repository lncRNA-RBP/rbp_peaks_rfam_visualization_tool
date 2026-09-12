import type { RbpCard as RbpCardData } from "../types";
import { text } from "../format";

interface Props {
  rbp: RbpCardData;
  hitCount: number;
  familyCount: number;
}

export default function RbpCard({ rbp, hitCount, familyCount }: Props) {
  return (
    <div className="rbp-card">
      <div className="rbp-card__eyebrow">RNA-binding protein</div>
      <h1 className="rbp-card__name">{rbp.rbp_name}</h1>
      {rbp.rbp_full_name && (
        <p className="rbp-card__fullname">{rbp.rbp_full_name}</p>
      )}
      <dl className="rbp-card__stats">
        <div>
          <dt>Peaks</dt>
          <dd>{hitCount}</dd>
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
