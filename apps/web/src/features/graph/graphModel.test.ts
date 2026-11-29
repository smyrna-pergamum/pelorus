import { describe, expect, it } from 'vitest'
import { GRAPH_EDGES, GRAPH_NODES, type NodeKind } from '../../demo/data'
import { clamp, neighbours, visibleEdges } from './graphModel'

describe('graph model', () => {
  it('finds direct neighbours of powershell.exe', () => {
    const n = neighbours('p2', GRAPH_EDGES)
    expect(n.has('p1')).toBe(true)
    expect(n.has('n1')).toBe(true)
    expect(n.has('u1')).toBe(false)
  })

  it('hides edges touching filtered-out kinds', () => {
    const kinds = new Set<NodeKind>(['process', 'file'])
    const edges = visibleEdges(GRAPH_NODES, GRAPH_EDGES, kinds)
    expect(edges.every((e) => !e.to.startsWith('t') && !e.to.startsWith('n'))).toBe(true)
    expect(edges.length).toBeGreaterThan(0)
  })

  it('every edge references existing nodes', () => {
    const ids = new Set(GRAPH_NODES.map((n) => n.id))
    expect(GRAPH_EDGES.every((e) => ids.has(e.from) && ids.has(e.to))).toBe(true)
  })

  it('clamps', () => {
    expect(clamp(5, 0, 3)).toBe(3)
    expect(clamp(-1, 0, 3)).toBe(0)
  })
})
