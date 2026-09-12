// Display formatting per WEB_README.md conventions.

export const NA = "—"; // em dash for NULL / not applicable

export function num(value: number | null | undefined, decimals: number): string {
  if (value === null || value === undefined) return NA;
  return value.toFixed(decimals);
}

export function evalue(value: number | null | undefined): string {
  if (value === null || value === undefined) return NA;
  if (value === 0) return "0";
  return value.toExponential(1); // e.g. 2.3e-14
}

export function genomeLocation(
  chromosome: string | null,
  start: number | null,
  end: number | null,
): string {
  if (!chromosome || start === null || end === null) return NA;
  return `${chromosome}:${start}-${end}`;
}

// Inclusive range with an en dash, e.g. "7–105".
export function range(
  from: number | null | undefined,
  to: number | null | undefined,
): string {
  if (from === null || from === undefined) return NA;
  if (to === null || to === undefined) return `${from}`;
  return `${from}–${to}`;
}

export function text(value: string | null | undefined): string {
  if (value === null || value === undefined || value === "") return NA;
  return value;
}

export const rfamUrl = (accession: string) =>
  `https://rfam.org/family/${accession}`;

export const ncbiUrl = (refseq: string) =>
  `https://www.ncbi.nlm.nih.gov/nuccore/${refseq}`;
