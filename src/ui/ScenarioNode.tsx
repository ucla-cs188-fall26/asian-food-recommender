import { Handle, Position } from '@xyflow/react'
import type { Node, NodeProps } from '@xyflow/react'
import { changeLabel } from '../domain/branches'
import { summarizeFilters } from '../domain/filters'
import { evaluate, topRecipes } from '../domain/scoring'
import { DIFFICULTY_LABELS } from '../domain/types'
import type { Recipe } from '../domain/types'
import type { GraphNode } from '../graph/graphState'
import { NODE_HEIGHT, NODE_WIDTH, STACK_INDENT } from '../graph/layout'
import type { Direction } from '../graph/layout'
import { primaryButton } from './styles'

export type ScenarioFlowNode = Node<
  {
    scenario: GraphNode
    parent?: GraphNode
    recipes: readonly Recipe[]
    direction: Direction
    onExpand: (id: string) => void
  },
  'scenario'
>

const badge = 'rounded px-1.5 py-px text-[11px] font-bold whitespace-nowrap'

export function ScenarioNode({ data, selected }: NodeProps<ScenarioFlowNode>) {
  const { scenario, parent, recipes, direction, onExpand } = data
  const isRoot = scenario.depth === 0
  const top = topRecipes(recipes, scenario.state)
  const parentTopIds = parent
    ? topRecipes(recipes, parent.state).map((e) => e.recipe.id)
    : []
  const readyCount = top.filter((e) => e.makeable).length
  const ready = readyCount > 0

  return (
    <article
      className={[
        // Readiness is carried by colour so it reads before any text does.
        'group flex cursor-pointer flex-col rounded-[10px] p-3.5 text-ink transition-[box-shadow,border-color] motion-safe:animate-appear',
        'shadow-[0_3px_10px_#14141410] hover:shadow-[0_6px_18px_#14141426]',
        isRoot ? 'border-[3px]' : 'border-2',
        ready
          ? 'border-go-line bg-card hover:border-go'
          : 'border-line-strong bg-card hover:border-ink',
        selected ? 'outline-4 outline-offset-3 outline-moss' : '',
      ].join(' ')}
      style={{ width: NODE_WIDTH, height: NODE_HEIGHT }}
      title={summarizeFilters(scenario.state)}
    >
      {/* Edges always arrive at the left side of a card. */}
      {!isRoot && <Handle type="target" position={Position.Left} />}

      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-extrabold uppercase tracking-wide text-muted">
          {isRoot ? 'Start here' : `Change ${scenario.depth}`}
        </p>
        {selected && (
          <span className={`${badge} bg-moss text-card`}>Showing below</span>
        )}
      </div>
      <h3 className="mt-0.5 truncate text-[17px] leading-tight font-[750]">
        {isRoot ? 'Your kitchen' : changeLabel(scenario.change!)}
      </h3>

      <p
        className={`mt-2 rounded-md px-2 py-1 text-[13px] font-bold ${
          ready ? 'bg-go-bg text-go' : 'bg-ready-bg text-muted'
        }`}
      >
        {ready ? `✓ ${readyCount} ready to cook` : 'Nothing ready yet'}
      </p>

      <ul className="nodrag nowheel mt-1.5 min-h-0 flex-1 overflow-y-auto">
        {top.map((e) => {
          const isNew = parent && !parentTopIds.includes(e.recipe.id)
          const nowReady =
            parent &&
            e.makeable &&
            !evaluate(e.recipe, parent.state)?.makeable
          return (
            <li key={e.recipe.id} className="border-t border-line-soft py-1.5">
              <div
                className="truncate text-[14px] leading-tight font-semibold"
                title={e.recipe.name}
              >
                {e.recipe.name}
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                {nowReady ? (
                  <span className={`${badge} bg-go text-card`}>Now ready</span>
                ) : e.makeable ? (
                  <span className={`${badge} bg-go-bg text-go`}>Ready</span>
                ) : (
                  <span className={`${badge} bg-ready-bg text-muted`}>
                    {e.changesNeeded} {e.changesNeeded === 1 ? 'change' : 'changes'} away
                  </span>
                )}
                {isNew && !nowReady && (
                  <span className={`${badge} bg-sage-strong text-forest-dark`}>
                    New
                  </span>
                )}
                <span className={`${badge} font-normal text-muted`}>
                  {DIFFICULTY_LABELS[e.recipe.difficulty]}
                </span>
              </div>
            </li>
          )
        })}
        {!top.length && (
          <li className="border-t border-line-soft py-1.5 text-[13px]">
            No recipes for these cuisines.
          </li>
        )}
      </ul>

      <div className="pt-2">
        {scenario.expanded ? (
          <p className="text-[12px] leading-tight text-muted">
            {scenario.note ?? 'Next changes shown →'}
          </p>
        ) : (
          <button
            className={`nodrag w-full ${primaryButton} py-2`}
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              onExpand(scenario.id)
            }}
          >
            Show next changes →
          </button>
        )}
      </div>

      {/* Tree: edges leave from the right. Stacked: they drop from the
          bottom-left corner and run down the gutter beside the indented
          children. */}
      {direction === 'LR' ? (
        <Handle type="source" position={Position.Right} />
      ) : (
        <Handle
          type="source"
          position={Position.Bottom}
          style={{ left: STACK_INDENT / 2 }}
        />
      )}
    </article>
  )
}
