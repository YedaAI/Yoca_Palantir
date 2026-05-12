import { Link } from "react-router-dom";

import { formatLabel } from "../lib/format.js";

export function ControlBarChart(props: {
  data: readonly { controlId: string; count: number; href?: string }[];
}): JSX.Element {
  const maxCount = Math.max(1, ...props.data.map((item) => item.count));

  return (
    <div className="chart-list" role="img" aria-label="Cases by control requirement">
      {props.data.map((item) => {
        const inner = (
          <>
            <div className="chart-row-header">
              <span className="chart-label">{item.controlId}</span>
              <span className="chart-value">{item.count}</span>
            </div>
            <div className="chart-bar-track">
              <div
                className="chart-bar-fill"
                style={{ width: `${String((item.count / maxCount) * 100)}%` }}
              />
            </div>
          </>
        );
        if (item.href !== undefined) {
          return (
            <Link
              key={item.controlId}
              to={item.href}
              className="chart-row chart-row-link"
              aria-label={`Filter queue by ${item.controlId} (${String(item.count)} cases)`}
            >
              {inner}
            </Link>
          );
        }
        return (
          <div key={item.controlId} className="chart-row">
            {inner}
          </div>
        );
      })}
    </div>
  );
}

export function ConfidenceDonutChart(props: {
  data: readonly { confidence: string; count: number; color: string; href?: string }[];
}): JSX.Element {
  const total = props.data.reduce((sum, item) => sum + item.count, 0);
  const circumference = 2 * Math.PI * 42;
  let consumed = 0;

  return (
    <div className="donut-wrap">
      <svg
        className="donut-chart"
        viewBox="0 0 120 120"
        role="img"
        aria-label="Findings by confidence"
      >
        <circle cx="60" cy="60" r="42" className="donut-track" />
        {props.data.map((item) => {
          const ratio = total === 0 ? 0 : item.count / total;
          const segment = ratio * circumference;
          const dashOffset = circumference * 0.25 - consumed;
          consumed += segment;

          const arc = (
            <circle
              cx="60"
              cy="60"
              r="42"
              fill="none"
              stroke={item.color}
              strokeDasharray={`${String(segment)} ${String(circumference - segment)}`}
              strokeDashoffset={String(dashOffset)}
              strokeLinecap="round"
              strokeWidth="16"
              className={item.href !== undefined ? "donut-arc-link" : undefined}
            />
          );

          if (item.href !== undefined) {
            return (
              <Link
                key={item.confidence}
                to={item.href}
                aria-label={`Filter queue by ${item.confidence} (${String(item.count)} findings)`}
              >
                {arc}
              </Link>
            );
          }
          return <g key={item.confidence}>{arc}</g>;
        })}
        <circle cx="60" cy="60" r="24" className="donut-center" />
        <text x="60" y="56" textAnchor="middle" className="donut-number">
          {total}
        </text>
        <text x="60" y="70" textAnchor="middle" className="donut-caption">
          findings
        </text>
      </svg>

      <ul className="donut-legend">
        {props.data.map((item) => {
          const inner = (
            <>
              <span className="donut-swatch" style={{ backgroundColor: item.color }} />
              <span>{formatLabel(item.confidence)}</span>
              <strong>{item.count}</strong>
            </>
          );
          if (item.href !== undefined) {
            return (
              <li key={item.confidence}>
                <Link to={item.href} className="donut-legend-link">
                  {inner}
                </Link>
              </li>
            );
          }
          return <li key={item.confidence}>{inner}</li>;
        })}
      </ul>
    </div>
  );
}
