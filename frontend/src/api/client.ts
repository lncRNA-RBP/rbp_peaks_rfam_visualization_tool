import type {
  FamilyDetailResponse,
  RbpDetailResponse,
  RbpIndexItem,
} from "../types";

async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    let detail = "";
    try {
      const body = await res.json();
      detail = body?.error ? `: ${body.error}` : "";
    } catch {
      /* ignore non-JSON error bodies */
    }
    throw new Error(`Request failed (${res.status})${detail}`);
  }
  return res.json() as Promise<T>;
}

export function fetchRbps(): Promise<{ rbps: RbpIndexItem[] }> {
  return getJSON("/api/rbps");
}

export function fetchRbp(rbpName: string): Promise<RbpDetailResponse> {
  return getJSON(`/api/rbps/${encodeURIComponent(rbpName)}`);
}

export function fetchFamily(
  rbpName: string,
  accession: string,
): Promise<FamilyDetailResponse> {
  return getJSON(
    `/api/rbps/${encodeURIComponent(rbpName)}/families/${encodeURIComponent(
      accession,
    )}`,
  );
}

// Structure files are served from the repo-root `structures/` tree, laid out by
// RBP. The DB stores bare file names; these helpers map them to their routed URL.
//
//   structures/families/<accession>.svg      -> familyStructureUrl
//   structures/<RBP>/peak_structures/<file>   -> peakStructureUrl

// The Rfam family diagram is shared across RBPs and keyed by accession.
export function familyStructureUrl(svgFile: string): string {
  return `/static/structures/families/${svgFile}`;
}

// The peak structure is per-RBP and lives under that RBP's folder.
export function peakStructureUrl(rbpName: string, svgFile: string): string {
  return `/static/structures/${encodeURIComponent(
    rbpName,
  )}/peak_structures/${svgFile}`;
}
