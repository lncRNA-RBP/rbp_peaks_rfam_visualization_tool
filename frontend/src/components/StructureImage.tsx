import { useState } from "react";
import { structureUrl } from "../api/client";

interface Props {
  filename: string | null;
  alt: string;
  // Uniform zoom applied to the SVG's natural size. Every R2R diagram shares the
  // same intrinsic scale (nucleotide font is a fixed unit at a fixed px/mm), so
  // rendering each at natural-size × the same factor keeps nucleotides the same
  // size across structures regardless of the molecule's overall shape.
  scale?: number;
  // Reports the SVG's natural dimensions once loaded (for layout decisions).
  onNatural?: (naturalWidth: number, naturalHeight: number) => void;
}

export default function StructureImage({
  filename,
  alt,
  scale = 1,
  onNatural,
}: Props) {
  const [failed, setFailed] = useState(false);
  const [width, setWidth] = useState<number | null>(null);

  if (!filename) {
    return <div className="structure-missing">No structure available</div>;
  }
  if (failed) {
    return (
      <div className="structure-missing">
        Structure file not found
        <code>{filename}</code>
      </div>
    );
  }
  return (
    <img
      className="structure-img"
      src={structureUrl(filename)}
      alt={alt}
      loading="lazy"
      style={width ? { width: `${width}px` } : undefined}
      onLoad={(e) => {
        const nat = e.currentTarget.naturalWidth;
        const natH = e.currentTarget.naturalHeight;
        if (nat > 0) {
          setWidth(Math.round(nat * scale));
          onNatural?.(nat, natH);
        }
      }}
      onError={() => setFailed(true)}
    />
  );
}
