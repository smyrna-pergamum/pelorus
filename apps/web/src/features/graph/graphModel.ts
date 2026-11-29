import type { GraphEdge, GraphNode, NodeKind } from '../../demo/data'

export function neighbours(id: string, edges: readonly GraphEdge[]): Set<string> {
  const out = new Set<string>([id])
  for (const e of edges) {
    if (e.from === id) out.add(e.to)
    if (e.to === id) out.add(e.from)
  }
  return out
}

/** Edges whose both ends are visible under the active kind filter. */
export function visibleEdges(nodes: readonly GraphNode[], edges: readonly GraphEdge[], kinds: ReadonlySet<NodeKind>): GraphEdge[] {
  const ids = new Set(nodes.filter((n) => kinds.has(n.kind)).map((n) => n.id))
  return edges.filter((e) => ids.has(e.from) && ids.has(e.to))
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v))
}
