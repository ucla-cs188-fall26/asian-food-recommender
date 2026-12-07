import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
} from '@xyflow/react'
import type { EdgeProps } from '@xyflow/react'
import { COLUMN_GAP } from '../graph/layout'

/** How far from the source card the shared vertical line runs. */
const TRUNK_OFFSET = 28
/** Space kept clear at each end of a label, for the corner and the arrowhead. */
const LABEL_MARGIN = 12
const LABEL_MAX_WIDTH = COLUMN_GAP - TRUNK_OFFSET - 2 * LABEL_MARGIN

/**
 * Edge for the left-to-right tree. Edges leaving one card share a vertical
 * line close to that card, then run straight into their target. Each label is
 * centred on that straight run, so it is clear which change produced which
 * card and labels never stack on top of each other.
 */
export function ChangeEdge({
  sourceX,
  sourceY,
  sourcePosition,
  targetX,
  targetY,
  targetPosition,
  label,
  markerEnd,
  style,
}: EdgeProps) {
  const [path] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 8,
    centerX: sourceX + TRUNK_OFFSET,
  })

  // The straight run into the target starts at the shared vertical line, or at
  // the source card itself when the edge is one straight line.
  const straight = Math.abs(sourceY - targetY) < 1
  const runStart = straight ? sourceX : sourceX + TRUNK_OFFSET
  const labelX = (runStart + targetX) / 2

  return (
    <>
      <BaseEdge path={path} markerEnd={markerEnd} style={style} />
      {label && (
        <EdgeLabelRenderer>
          <div
            className="nodrag nopan pointer-events-none absolute truncate rounded bg-white px-1.5 py-0.5 text-[11px] font-semibold text-ink"
            style={{
              maxWidth: LABEL_MAX_WIDTH,
              transform: `translate(-50%, -50%) translate(${labelX}px, ${targetY}px)`,
            }}
            title={typeof label === 'string' ? label : undefined}
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  )
}
