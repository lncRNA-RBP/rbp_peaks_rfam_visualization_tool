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

// Structure files are served as static assets by bare filename.
export function structureUrl(filename: string): string {
  return `/static/structures/${filename}`;
}
