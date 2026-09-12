import type { PeakHit } from "../types";
import { evalue, genomeLocation, num, range, text, ncbiUrl } from "../format";

interface Props {
  peaks: PeakHit[];
}

export default function PeaksTable({ peaks }: Props) {
  return (
    <div className="peaks-table__wrap">
      <table className="peaks-table">
        <thead>
          <tr>
            <th>Peak</th>
            <th>Genome location</th>
            <th>Strand</th>
            <th>HOMER annotation</th>
            <th>Model (from&ndash;to)</th>
            <th>Seq (from&ndash;to)</th>
            <th className="num">Bit-score</th>
            <th className="num">E-value</th>
            <th>Transcript</th>
          </tr>
        </thead>
        <tbody>
          {peaks.map((p) => (
            <tr key={p.peak_id}>
              <td className="mono">{p.peak_name}</td>
              <td className="mono">
                {genomeLocation(p.chromosome, p.chrom_start, p.chrom_end)}
              </td>
              <td className="mono center">{text(p.strand)}</td>
              <td>{text(p.homer_annotation)}</td>
              <td className="mono">{range(p.mdl_from, p.mdl_to)}</td>
              <td className="mono">{range(p.seq_from, p.seq_to)}</td>
              <td className="num">{num(p.bit_score, 1)}</td>
              <td className="num mono">{evalue(p.evalue)}</td>
              <td className="mono">
                {p.refseq_accession ? (
                  <a
                    href={ncbiUrl(p.refseq_accession)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {p.refseq_accession}
                  </a>
                ) : (
                  text(null)
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
