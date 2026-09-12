import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Sector,
  Tooltip,
} from "recharts";
import type { FamilySummary } from "../types";
import { familyColor } from "../palette";

interface Props {
  families: FamilySummary[];
  rbpName: string;
}

interface Slice {
  name: string;
  accession: string;
  value: number;
  color: string;
}

// Enlarged sector for the hovered slice.
function ActiveSlice(props: any) {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props;
  return (
    <Sector
      cx={cx}
      cy={cy}
      innerRadius={innerRadius}
      outerRadius={outerRadius + 6}
      startAngle={startAngle}
      endAngle={endAngle}
      fill={fill}
    />
  );
}

function PieTooltip({ active, payload, total }: any) {
  if (!active || !payload || !payload.length) return null;
  const s: Slice = payload[0].payload;
  const pct = total > 0 ? ((s.value / total) * 100).toFixed(1) : "0";
  return (
    <div className="pie-tooltip">
      <div className="pie-tooltip__title">
        <span className="pie-tooltip__swatch" style={{ background: s.color }} />
        {s.name}
      </div>
      <div className="pie-tooltip__acc">{s.accession}</div>
      <div className="pie-tooltip__count">
        {s.value} peaks &middot; {pct}%
      </div>
    </div>
  );
}

export default function FamilyPie({ families, rbpName }: Props) {
  const navigate = useNavigate();
  const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);

  const data: Slice[] = families.map((f, i) => ({
    name: f.family_id,
    accession: f.accession,
    value: f.hit_count,
    color: familyColor(i),
  }));
  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="family-pie">
      <div className="family-pie__chart">
        <ResponsiveContainer width="100%" height={240}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={58}
              outerRadius={88}
              paddingAngle={1.5}
              stroke="#fff"
              strokeWidth={1}
              activeIndex={activeIndex}
              activeShape={ActiveSlice}
              onMouseEnter={(_, i) => setActiveIndex(i)}
              onMouseLeave={() => setActiveIndex(undefined)}
              onClick={(_, i) =>
                navigate(`/rbp/${rbpName}/family/${data[i].accession}`)
              }
              isAnimationActive={false}
            >
              {data.map((d) => (
                <Cell key={d.accession} fill={d.color} cursor="pointer" />
              ))}
            </Pie>
            <Tooltip content={<PieTooltip total={total} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="family-pie__center">
          <span className="family-pie__total">{total}</span>
          <span className="family-pie__total-label">peaks</span>
        </div>
      </div>
      <ul className="family-pie__legend">
        {data.map((d, i) => (
          <li
            key={d.accession}
            className="family-pie__legend-item"
            onMouseEnter={() => setActiveIndex(i)}
            onMouseLeave={() => setActiveIndex(undefined)}
            onClick={() => navigate(`/rbp/${rbpName}/family/${d.accession}`)}
          >
            <span
              className="family-pie__legend-swatch"
              style={{ background: d.color }}
            />
            <span className="family-pie__legend-name">{d.name}</span>
            <span className="family-pie__legend-count">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
