import { useMemo } from 'react';
import { useClient, useRouter } from '../lib/ports';
import { commitPath } from '../lib/router';
import { formatDate, formatNumber, timeAgo } from '../lib/format';
import { useAsync } from '../lib/use-async';
import { t } from '../../i18n';
import type { GraphCommit } from '../lib/types';

const HISTORY_LIMIT = 80;
const ROW_HEIGHT = 26;
const LANE_WIDTH = 14;
const LANE_PAD = 8;
const NODE_RADIUS = 4.5;
const NODE_STROKE = 1.5;
const CURVE = 9;

/** Lane colours come from the theme tokens so both themes follow automatically. */
const LANE_COLORS = ['--accent', '--success', '--done', '--warn', '--danger'] as const;
const laneColor = (lane: number): string => `var(${LANE_COLORS[lane % LANE_COLORS.length]})`;
const laneX = (lane: number): number => LANE_PAD + lane * LANE_WIDTH;

interface GraphEdge {
  from: number;
  to: number;
}

/** Lane that keeps running through this row (already compacted column numbers). */
interface GraphPass {
  from: number;
  to: number;
}

interface GraphRow {
  commit: GraphCommit;
  /** Column of the node, in the space of the lanes entering the row. */
  lane: number;
  /** True when a line arrives from the previous row. */
  incoming: boolean;
  passes: GraphPass[];
  edges: GraphEdge[];
}

interface GraphLayout {
  rows: GraphRow[];
  /** Widest lane count across the history; every row uses it so text stays aligned. */
  lanes: number;
}

/**
 * Lane pass over a newest-first history.
 *
 * `lanes[i]` holds the commit that column i is waiting for. A row takes the lane
 * already queued for its sha, or opens a new one. The first parent inherits that
 * lane, extra parents open extra lanes, and a parent already queued elsewhere
 * becomes a merge edge instead of a duplicate column. Columns left empty by a
 * merge are dropped immediately, so lanes shift left at the merge row.
 */
function layoutGraph(commits: GraphCommit[]): GraphLayout {
  const lanes: (string | null)[] = [];
  const rows: GraphRow[] = [];
  let widest = 1;

  for (const commit of commits) {
    let lane = lanes.indexOf(commit.sha);
    const incoming = lane !== -1;
    if (!incoming) {
      lane = lanes.length;
      lanes.push(commit.sha);
    }

    const beforeCount = lanes.length;
    lanes[lane] = null;

    const rawTargets: number[] = [];
    commit.parents.forEach((parent, index) => {
      let target = lanes.indexOf(parent);
      if (target === -1) {
        target = index === 0 ? lane : lanes.length;
        lanes[target] = parent;
      }
      rawTargets.push(target);
    });

    /** old column -> compacted column; holes are closed here. */
    const shift = new Map<number, number>();
    const compact: (string | null)[] = [];
    lanes.forEach((value, index) => {
      if (value === null) return;
      shift.set(index, compact.length);
      compact.push(value);
    });
    lanes.length = 0;
    lanes.push(...compact);

    const passes: GraphPass[] = [];
    for (let index = 0; index < beforeCount; index += 1) {
      if (index === lane) continue;
      const to = shift.get(index);
      if (to !== undefined) passes.push({ from: index, to });
    }

    const edges: GraphEdge[] = rawTargets.map((target) => ({ from: lane, to: shift.get(target) ?? target }));

    const lanesUsed = Math.max(beforeCount, lanes.length, lane + 1, ...edges.map((edge) => edge.to + 1));
    widest = Math.max(widest, lanesUsed);

    rows.push({
      commit,
      lane,
      incoming,
      passes,
      edges,
    });
  }

  return { rows, lanes: widest };
}

function RowArt({ row, lanes }: { row: GraphRow; lanes: number }) {
  const width = lanes * LANE_WIDTH - LANE_WIDTH + LANE_PAD * 2;
  const cy = ROW_HEIGHT / 2;
  const x = (lane: number): number => laneX(lane);

  return (
    <svg
      className="graph-art"
      width={width}
      height={ROW_HEIGHT}
      viewBox={`0 0 ${width} ${ROW_HEIGHT}`}
      aria-hidden="true"
      focusable="false"
    >
      {row.passes.map((pass) => {
        if (pass.from === pass.to) {
          return (
            <line
              key={`pass-${pass.from}`}
              x1={x(pass.from)}
              y1={0}
              x2={x(pass.to)}
              y2={ROW_HEIGHT}
              stroke={laneColor(pass.to)}
              strokeWidth={2}
              strokeLinecap="round"
            />
          );
        }
        return (
          <path
            key={`pass-${pass.from}`}
            d={`M ${x(pass.from)} 0 C ${x(pass.from)} ${CURVE}, ${x(pass.to)} ${ROW_HEIGHT - CURVE}, ${x(pass.to)} ${ROW_HEIGHT}`}
            fill="none"
            stroke={laneColor(pass.to)}
            strokeWidth={2}
            strokeLinecap="round"
          />
        );
      })}

      {row.incoming ? (
        <line
          x1={x(row.lane)}
          y1={0}
          x2={x(row.lane)}
          y2={cy}
          stroke={laneColor(row.lane)}
          strokeWidth={2}
          strokeLinecap="round"
        />
      ) : null}

      {row.edges.map((edge, index) => {
        const color = laneColor(edge.to);
        if (edge.to === edge.from) {
          return (
            <line
              key={`edge-${index}`}
              x1={x(edge.from)}
              y1={cy}
              x2={x(edge.to)}
              y2={ROW_HEIGHT}
              stroke={color}
              strokeWidth={2}
              strokeLinecap="round"
            />
          );
        }
        return (
          <path
            key={`edge-${index}`}
            d={`M ${x(edge.from)} ${cy} C ${x(edge.from)} ${cy + CURVE}, ${x(edge.to)} ${ROW_HEIGHT - CURVE}, ${x(edge.to)} ${ROW_HEIGHT}`}
            fill="none"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
          />
        );
      })}

      <circle
        cx={x(row.lane)}
        cy={cy}
        r={NODE_RADIUS}
        fill={laneColor(row.lane)}
        stroke="var(--bg)"
        strokeWidth={NODE_STROKE}
      />
    </svg>
  );
}

export function GraphPanel({ repoId, branch }: { repoId: string; branch: string | null }) {
  const client = useClient();
  const router = useRouter();
  const state = useAsync<GraphCommit[]>(
    () => client.graph(repoId, HISTORY_LIMIT, branch),
    [client, repoId, branch],
  );
  const layout = useMemo(() => layoutGraph(state.data ?? []), [state.data]);

  if (state.loading && !state.data) {
    return <div className="empty">{t('panel.loading')}</div>;
  }

  if (state.error) {
    return (
      <div className="error-box" role="alert">
        <span>{t('panel.error')}</span>
      </div>
    );
  }

  if (layout.rows.length === 0) {
    return <div className="empty">{t('graph.empty')}</div>;
  }

  return (
    <div className="box graph-panel">
      <div className="box__header">
        <span>{t('graph.title')}</span>
        <span className="graph-count">
          {branch ? <span className="graph-count__branch">{branch}</span> : null}
          {formatNumber(layout.rows.length)}
        </span>
      </div>

      <div className="graph-rows">
        {layout.rows.map((row) => (
          <button
            key={row.commit.sha}
            type="button"
            className="graph-row"
            title={`${row.commit.shortSha} — ${row.commit.subject}`}
            onClick={() => router.navigate(commitPath(repoId, row.commit.sha, branch))}
          >
            <span className="graph-row__art">
              <RowArt row={row} lanes={layout.lanes} />
            </span>
            <span className="graph-row__subject">{row.commit.subject || t('common.noMessage')}</span>
            <span className="graph-row__meta">
              <span className="graph-row__author">{row.commit.author}</span>
              <span className="graph-row__time" title={formatDate(row.commit.date)}>
                {timeAgo(row.commit.date)}
              </span>
            </span>
            <span className="graph-row__sha">{row.commit.shortSha}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
