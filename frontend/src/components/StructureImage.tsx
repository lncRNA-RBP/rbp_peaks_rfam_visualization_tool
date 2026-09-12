import { useState } from "react";
import { structureUrl } from "../api/client";

interface Props {
  filename: string | null;
  alt: string;
  className?: string;
}

// Renders a structure SVG by filename with loading + missing states.
export default function StructureImage({ filename, alt, className }: Props) {
  const [failed, setFailed] = useState(false);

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
      className={className ? `structure-img ${className}` : "structure-img"}
      src={structureUrl(filename)}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}
