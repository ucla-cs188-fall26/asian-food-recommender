import { useEffect, useRef, useState } from 'react'
import {
  Background,
  Controls,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import type { Recipe } from '../domain/types'
import type { GraphState } from '../graph/graphState'
import { layoutGraph, layoutSize, NODE_HEIGHT, NODE_WIDTH } from '../graph/layout'
import type { Direction } from '../graph/layout'
import { ChangeEdge } from './ChangeEdge'
import { ScenarioNode } from './ScenarioNode'
import type { ScenarioFlowNode } from './ScenarioNode'
import { notice, smallButton } from './styles'

interface FlowGraphProps {
  graph: GraphState
  recipes: readonly Recipe[]
  onExpand: (nodeId: string) => void
  onSelect: (nodeId: string) => void
}

const nodeTypes = { scenario: ScenarioNode }
const edgeTypes = { change: ChangeEdge }

// React Flow styles edges through props, not class names, so these colours
// repeat the `--color-*` tokens from index.css.
const EDGE_COLOR = '#c51e2c'
const EDGE_LABEL_COLOR = '#141414'
const EDGE_LABEL_BACKGROUND = '#ffffff'
const GRID_COLOR = '#dedad6'

/** Space around the stacked column, in graph pixels. */
const STACK_PADDING = 12

/** One stacked column on narrow screens, a left-to-right tree otherwise. */
function useDirection(): Direction {
  const [narrow, setNarrow] = useState(
    () => window.matchMedia('(max-width: 767px)').matches,
  )
  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)')
    const update = () => setNarrow(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return narrow ? 'TB' : 'LR'
}

function GraphCanvas({ graph, recipes, onExpand, onSelect }: FlowGraphProps) {
  const direction = useDirection()
  const stacked = direction === 'TB'
  const positions = layoutGraph(graph, direction)
  const size = layoutSize(positions)

  const nodes: ScenarioFlowNode[] = Object.values(graph.nodes).map(
    (scenario) => ({
      id: scenario.id,
      type: 'scenario',
      position: positions[scenario.id],
      selected: scenario.id === graph.selectedId,
      data: {
        scenario,
        parent: scenario.parentId ? graph.nodes[scenario.parentId] : undefined,
        recipes,
        direction,
        onExpand,
      },
    }),
  )

  const edges = graph.edges.map((edge) => ({
    ...edge,
    // Stacked cards already name their change in the heading, and a label
    // would not fit in the narrow gutter the edge runs through.
    label: stacked ? undefined : edge.label,
    // Tree: labels sit beside the card each edge enters. Stacked: plain steps.
    type: stacked ? 'smoothstep' : 'change',
    markerEnd: { type: MarkerType.ArrowClosed, color: EDGE_COLOR },
    style: { stroke: EDGE_COLOR, strokeWidth: 1.5 },
    labelStyle: { fill: EDGE_LABEL_COLOR, fontSize: 11, fontWeight: 600 },
    labelBgStyle: { fill: EDGE_LABEL_BACKGROUND },
    labelBgPadding: [6, 4] as [number, number],
  }))

  // Re-fit the whole graph when it starts over, flips direction, or its box
  // changes size.
  const { fitView, fitBounds } = useReactFlow()
  const container = useRef<HTMLDivElement>(null)
  const padding = stacked ? 0 : 0.12
  useEffect(() => {
    let frame = 0
    const fit = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        void fitView({ padding, maxZoom: 1, duration: 200 })
      })
    }
    fit()
    const observer = new ResizeObserver(fit)
    if (container.current) observer.observe(container.current)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [graph.rootId, direction, padding, fitView])

  // When a card opens a new layer, glide to that card and its new branches so
  // the user sees where they came from.
  // One "id, parent, x, y" line per node, so the effect below reruns only when
  // nodes change and can read where the new ones were placed. Ids contain
  // spaces and commas, so lines and fields use tabs and newlines.
  const nodeKey = Object.values(graph.nodes)
    .map((n) => {
      const { x, y } = positions[n.id]
      return [n.id, n.parentId ?? '', x, y].join('\t')
    })
    .join('\n')
  const known = useRef<Set<string>>(null)
  const { rootId } = graph
  useEffect(() => {
    const entries = nodeKey.split('\n').map((line) => {
      const [id, parentId, x, y] = line.split('\t')
      return { id, parentId, x: Number(x), y: Number(y) }
    })
    const byId = new Map(entries.map((entry) => [entry.id, entry]))
    const previous = known.current
    known.current = new Set(byId.keys())
    const added = previous ? entries.filter((e) => !previous.has(e.id)) : []
    // A fresh graph is fitted whole by the effect above.
    if (!added.length || added.some((e) => e.id === rootId)) return
    if (stacked) {
      void fitView({ padding, maxZoom: 1, duration: 200 })
      return
    }
    // New cards are not measured yet, so frame them from the layout instead
    // of asking React Flow for their size.
    const parent = byId.get(added[0].parentId)
    const focus = parent ? [parent, ...added] : added
    const left = Math.min(...focus.map((e) => e.x))
    const top = Math.min(...focus.map((e) => e.y))
    const right = Math.max(...focus.map((e) => e.x)) + NODE_WIDTH
    const bottom = Math.max(...focus.map((e) => e.y)) + NODE_HEIGHT
    const frame = requestAnimationFrame(() => {
      void fitBounds(
        { x: left, y: top, width: right - left, height: bottom - top },
        { padding: 0.12, duration: 600 },
      )
    })
    return () => cancelAnimationFrame(frame)
  }, [nodeKey, rootId, stacked, padding, fitView, fitBounds])

  // A first-time guide over the graph, gone after the first card is used.
  const [guideOpen, setGuideOpen] = useState(true)
  const explored = Object.values(graph.nodes).some((n) => n.depth > 1)
  const showGuide = guideOpen && !explored && graph.selectedId === graph.rootId

  // Stacked: the box takes the column's own shape, so the whole graph shows at
  // a readable size and the page scrolls through it. Tree: a fixed-height box
  // the user pans and zooms inside.
  const stackedWidth = size.width + 2 * STACK_PADDING
  const stackedHeight = size.height + 2 * STACK_PADDING

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[520px] text-[13px] leading-relaxed text-muted">
          Each arrow is one change to your kitchen.{' '}
          <strong className="text-go">Green cards</strong> have recipes you can
          cook now.
        </p>
        <button
          type="button"
          className={smallButton}
          onClick={() => {
            onSelect(graph.rootId)
            void fitView({
              nodes: [{ id: graph.rootId }],
              padding: 0.3,
              maxZoom: 1,
              duration: 200,
            })
          }}
        >
          Back to start
        </button>
      </div>
      <div
      ref={container}
      className={`relative w-full overflow-hidden rounded-lg border border-line-soft bg-canvas ${
        stacked ? '' : 'h-[min(78vh,720px)] min-h-[520px]'
      }`}
      style={
        stacked
          ? {
              aspectRatio: `${stackedWidth} / ${stackedHeight}`,
              maxHeight: stackedHeight,
            }
          : undefined
      }
      aria-label="Recipe scenario graph"
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodeClick={(_, node) => onSelect(node.id)}
        onNodeDoubleClick={(_, node) => onExpand(node.id)}
        fitView
        fitViewOptions={{ padding, maxZoom: 1 }}
        minZoom={0.15}
        maxZoom={1.6}
        panOnDrag={!stacked}
        zoomOnScroll={!stacked}
        zoomOnPinch={!stacked}
        zoomOnDoubleClick={false}
        preventScrolling={!stacked}
        nodesConnectable={false}
        nodesDraggable={false}
        deleteKeyCode={null}
      >
        <Background color={GRID_COLOR} gap={20} size={1} />
        {!stacked && <Controls showInteractive={false} />}
      </ReactFlow>
      {showGuide && (
        <div
          className="absolute right-3 bottom-3 z-10 max-w-[300px] rounded-lg border-2 border-ink bg-card p-3.5 text-[13px] leading-snug shadow-[3px_3px_0_#141414] motion-safe:animate-appear"
          role="note"
        >
          <p className="mb-1.5 font-extrabold">How to explore</p>
          <ol className="mb-2.5 list-decimal space-y-1 pl-4">
            <li>Click a card to see its recipes below the graph.</li>
            <li>
              Press <strong>Show next changes →</strong> to go one change deeper.
            </li>
          </ol>
          <button
            type="button"
            className={smallButton}
            onClick={() => setGuideOpen(false)}
          >
            Got it
          </button>
        </div>
      )}
      </div>
    </>
  )
}

export function FlowGraph(props: FlowGraphProps) {
  const stacked = useDirection() === 'TB'
  return (
    <>
      {props.graph.message && (
        <p className={notice} role="status">
          {props.graph.message}
        </p>
      )}
      <ReactFlowProvider>
        <GraphCanvas {...props} />
      </ReactFlowProvider>
      {!stacked && (
        <p className="pt-2.5 text-xs text-muted">
          Scroll to zoom; drag to move the map.
        </p>
      )}
    </>
  )
}
