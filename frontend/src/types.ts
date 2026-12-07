// Shapes returned by the Django API. Mirrors WEB_README.md columns.
// NULLs come through as null.

export interface RbpIndexItem {
  rbp_id: number;
  rbp_name: string;
  rbp_full_name: string | null;
  // Total eCLIP peaks for this RBP (hit or not); NULL if the card lacks it.
  peak_count: number | null;
  // Rfam hits = rbp_peak rows (a peak hitting several families counts once each).
  hit_count: number | null;
  family_count: number;
}

export interface RbpCard {
  rbp_id: number;
  rbp_name: string;
  rbp_full_name: string | null;
  rbp_description: string | null;
  species: string | null;
  cell_lines: string[];
  rbp_domain: string | null;
  peak_count: number | null;
  hit_count: number | null;
}

export interface FamilySummary {
  rfam_id: number;
  accession: string;
  family_id: string;
  rfam_svg_file: string | null;
  sto_file: string | null;
  svg_file: string | null;
  hit_count: number;
  best_bit_score: number | null;
  best_evalue: number | null;
}

export interface PeakHit {
  peak_id: number;
  peak_name: string;
  chromosome: string | null;
  chrom_start: number | null;
  chrom_end: number | null;
  strand: string | null;
  homer_annotation: string | null;
  eclip_score: number | null;
  mdl_from: number | null;
  mdl_to: number | null;
  seq_from: number | null;
  seq_to: number | null;
  hit_strand: string | null;
  trunc: string | null;
  bit_score: number | null;
  evalue: number | null;
  inc: string | null;
  refseq_accession: string | null;
}

export interface RbpDetailResponse {
  rbp: RbpCard;
  families: FamilySummary[];
}

export interface FamilyDetailResponse {
  rbp: { rbp_id: number; rbp_name: string };
  family: FamilySummary;
  peaks: PeakHit[];
  limit: number;
  offset: number;
  returned: number;
}
