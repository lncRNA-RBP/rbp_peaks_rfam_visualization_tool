"""Read-only JSON endpoints for the RBP x Rfam visualization tool.

SQL is taken from WEB_README.md (queries 1-4), which is index-backed. Rows are
returned largely as stored; the frontend handles display formatting (rounding,
scientific notation, NULL rendering) per the README.
"""
from django.conf import settings
from django.http import HttpResponse, HttpResponseNotFound, JsonResponse

from .db import fetch_all, fetch_one


def spa(request):
    """Return the built SPA shell for any non-API route (client-side routing).

    The web server serves real files (index.html, /assets/*) from disk; this is
    only hit for deep links like /rbp/FOO that have no file on disk.
    """
    index = settings.FRONTEND_DIST / "index.html"
    try:
        html = index.read_text(encoding="utf-8")
    except FileNotFoundError:
        return HttpResponseNotFound(
            "Frontend build not found. Run `npm run build` in frontend/."
        )
    return HttpResponse(html)


def health(request):
    """Liveness + DB reachability probe."""
    try:
        fetch_one("SELECT 1 AS ok")
        return JsonResponse({"ok": True})
    except Exception as exc:  # noqa: BLE001 - surface the reason to the client
        return JsonResponse(
            {"ok": False, "error": str(exc)}, status=503
        )


def rbp_index(request):
    """RBP index -- only RBPs that have hits (WEB_README query 1)."""
    rows = fetch_all(
        """
        SELECT r.rbp_id, r.rbp_name, m.rbp_full_name,
               m.peak_count, m.hit_count,
               COUNT(DISTINCT p.rfam_id) AS family_count
        FROM encore_rbps r
        JOIN rbp_peak p          ON p.rbp_id = r.rbp_id
        LEFT JOIN rbp_metadata m ON m.rbp_id = r.rbp_id
        GROUP BY r.rbp_id, r.rbp_name, m.rbp_full_name, m.peak_count, m.hit_count
        ORDER BY r.rbp_name
        """
    )
    return JsonResponse({"rbps": rows})


def _resolve_cell_lines(cell_list):
    """Map a comma-separated cell_list ("1,2") to display names via
    encore_cell_lines, preserving the listed order and dropping unknown ids."""
    if not cell_list:
        return []
    ids = []
    for part in str(cell_list).split(","):
        part = part.strip()
        if part.isdigit():
            ids.append(int(part))
    if not ids:
        return []
    rows = fetch_all("SELECT cell_line_id, cell_line_name FROM encore_cell_lines")
    names = {r["cell_line_id"]: r["cell_line_name"] for r in rows}
    return [names[i] for i in ids if i in names]


def rbp_detail(request, rbp_name):
    """RBP name card + the families it hits, with structure files.

    WEB_README query 2 (card) + query 3 (families).
    """
    card = fetch_one(
        """
        SELECT r.rbp_id, r.rbp_name, m.rbp_full_name, m.rbp_description,
               m.species, m.cell_list, m.rbp_domain,
               m.peak_count, m.hit_count
        FROM encore_rbps r
        LEFT JOIN rbp_metadata m ON m.rbp_id = r.rbp_id
        WHERE r.rbp_name = %s
        """,
        (rbp_name,),
    )
    if card is None:
        return JsonResponse({"error": "RBP not found"}, status=404)

    card["cell_lines"] = _resolve_cell_lines(card.pop("cell_list", None))

    families = fetch_all(
        """
        SELECT f.rfam_id, f.accession, f.family_id, f.rfam_svg_file,
               s.sto_file, s.svg_file,
               COUNT(*)         AS hit_count,
               MAX(p.bit_score) AS best_bit_score,
               MIN(p.evalue)    AS best_evalue
        FROM rbp_peak p
        JOIN rfam_family f          ON f.rfam_id = p.rfam_id
        LEFT JOIN peak_structures s ON s.rbp_id = p.rbp_id AND s.rfam_id = p.rfam_id
        WHERE p.rbp_id = %s
        GROUP BY f.rfam_id, f.accession, f.family_id, f.rfam_svg_file,
                 s.sto_file, s.svg_file
        ORDER BY best_bit_score DESC
        """,
        (card["rbp_id"],),
    )
    return JsonResponse({"rbp": card, "families": families})


def family_detail(request, rbp_name, accession):
    """One RBP x family: family summary (structure files) + all peaks.

    WEB_README query 3 (single family) + query 4 (hits, paginated).
    """
    card = fetch_one(
        "SELECT rbp_id, rbp_name FROM encore_rbps WHERE rbp_name = %s",
        (rbp_name,),
    )
    if card is None:
        return JsonResponse({"error": "RBP not found"}, status=404)

    family = fetch_one(
        """
        SELECT f.rfam_id, f.accession, f.family_id, f.rfam_svg_file,
               s.sto_file, s.svg_file,
               COUNT(*)         AS hit_count,
               MAX(p.bit_score) AS best_bit_score,
               MIN(p.evalue)    AS best_evalue
        FROM rbp_peak p
        JOIN rfam_family f          ON f.rfam_id = p.rfam_id
        LEFT JOIN peak_structures s ON s.rbp_id = p.rbp_id AND s.rfam_id = p.rfam_id
        WHERE p.rbp_id = %s AND f.accession = %s
        GROUP BY f.rfam_id, f.accession, f.family_id, f.rfam_svg_file,
                 s.sto_file, s.svg_file
        """,
        (card["rbp_id"], accession),
    )
    if family is None:
        return JsonResponse(
            {"error": "Family not found for this RBP"}, status=404
        )

    try:
        limit = min(max(int(request.GET.get("limit", 1000)), 1), 5000)
    except (TypeError, ValueError):
        limit = 1000
    try:
        offset = max(int(request.GET.get("offset", 0)), 0)
    except (TypeError, ValueError):
        offset = 0

    peaks = fetch_all(
        """
        SELECT peak_id, peak_name, chromosome, chrom_start, chrom_end, strand,
               homer_annotation, eclip_score, mdl_from, mdl_to, seq_from, seq_to,
               hit_strand, trunc, bit_score, evalue, inc, refseq_accession
        FROM rbp_peak
        WHERE rbp_id = %s AND rfam_id = %s
        ORDER BY bit_score DESC
        LIMIT %s OFFSET %s
        """,
        (card["rbp_id"], family["rfam_id"], limit, offset),
    )
    return JsonResponse(
        {
            "rbp": card,
            "family": family,
            "peaks": peaks,
            "limit": limit,
            "offset": offset,
            "returned": len(peaks),
        }
    )
