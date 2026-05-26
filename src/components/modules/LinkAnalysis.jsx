import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Share2 } from 'lucide-react';
import cytoscape from 'cytoscape';
import PageHeader from '../common/PageHeader.jsx';
import { useCDRStore } from '../../store/cdrStore.js';
import { applyFilters, buildLinkGraph } from '../../services/analytics.js';
import EmptyState from '../common/EmptyState.jsx';
import FilterBar from '../common/FilterBar.jsx';
import { useUIStore } from '../../store/uiStore.js';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useContextMenuStore } from '../../store/contextMenuStore.js';

export default function LinkAnalysis() {
  const { rows, filters } = useCDRStore();
  const theme = useUIStore((s) => s.theme);
  const [params] = useSearchParams();
  const focus = params.get('focus') || '';
  const navigate = useNavigate();
  const [minWeight, setMinWeight] = useState(2);
  const filtered = useMemo(() => applyFilters(rows, filters), [rows, filters]);
  const { nodes, edges } = useMemo(() => buildLinkGraph(filtered, { minWeight }), [filtered, minWeight]);
  const containerRef = useRef(null);
  const cyRef = useRef(null);
  const showCtx = useContextMenuStore((s) => s.show);

  useEffect(() => {
    if (!containerRef.current) return;
    if (rows.length === 0) return;

    const cy = cytoscape({
      container: containerRef.current,
      elements: [
        ...nodes.map((n) => ({ data: { id: n.id, label: n.id, deg: n.degree } })),
        ...edges.map((e) => ({ data: { id: `${e.source}__${e.target}`, source: e.source, target: e.target, weight: e.weight } })),
      ],
      layout: { name: 'cose', animate: false, idealEdgeLength: 100, nodeRepulsion: 6000 },
      style: [
        {
          selector: 'node',
          style: {
            'background-color': theme === 'dark' ? '#2f7bff' : '#1c5ef1',
            label: 'data(label)',
            color: theme === 'dark' ? '#e7eaf2' : '#10141d',
            'font-size': 9,
            'text-margin-y': -8,
            width: 'mapData(deg, 1, 50, 18, 60)',
            height: 'mapData(deg, 1, 50, 18, 60)',
            'border-color': '#0b3a99',
            'border-width': 1,
          },
        },
        {
          selector: 'edge',
          style: {
            'line-color': theme === 'dark' ? '#4b5b7a' : '#94a3b8',
            'target-arrow-shape': 'triangle',
            'target-arrow-color': theme === 'dark' ? '#4b5b7a' : '#94a3b8',
            'curve-style': 'bezier',
            width: 'mapData(weight, 1, 30, 1, 6)',
            'arrow-scale': 0.8,
          },
        },
        { selector: 'node.focus', style: { 'background-color': '#dc2626', 'border-color': '#7f1d1d' } },
        { selector: 'edge.focus', style: { 'line-color': '#dc2626', 'target-arrow-color': '#dc2626', width: 3 } },
      ],
    });

    if (focus) {
      const n = cy.getElementById(focus);
      if (n.nonempty()) {
        n.addClass('focus');
        n.connectedEdges().addClass('focus');
        cy.center(n);
        cy.zoom({ level: 1.1, position: n.position() });
      }
    }

    cy.on('cxttap', 'node', (e) => {
      const id = e.target.id();
      const pos = e.originalEvent;
      showCtx({ x: pos.clientX, y: pos.clientY, payload: { kind: 'phone', value: id, source: 'link-analysis' } });
    });
    cy.on('tap', 'node', (e) => {
      const id = e.target.id();
      navigate(`/bparty?number=${encodeURIComponent(id)}`);
    });

    cyRef.current = cy;
    return () => cy.destroy();
  }, [nodes, edges, theme, focus, rows.length, navigate, showCtx]);

  if (rows.length === 0) {
    return (
      <div>
        <PageHeader icon={Share2} title="Link Analysis" />
        <EmptyState />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        icon={Share2}
        title="Link Analysis"
        description="Network graph of A↔B parties weighted by call frequency. Right-click nodes for context actions."
        actions={
          <div className="flex items-center gap-2 text-xs">
            <span className="text-ink-500">Min weight</span>
            <input type="number" min="1" max="50" value={minWeight} onChange={(e) => setMinWeight(+e.target.value || 1)}
                   className="input !w-20 !py-1 !px-2 !text-xs"/>
            <span className="badge-blue">{nodes.length} nodes</span>
            <span className="badge-gray">{edges.length} edges</span>
          </div>
        }
      />

      <FilterBar compact />

      <div className="mt-4 card overflow-hidden">
        <div ref={containerRef} className="h-[70vh] w-full" />
      </div>
      <p className="mt-2 text-xs text-ink-500">
        Click a node for B-Party / SDR lookup. Right-click for suspect-group actions.
      </p>
    </div>
  );
}
