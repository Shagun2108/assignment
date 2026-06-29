'use client';

import { useState } from 'react';

export interface TreeNode {
  name: string;
  children?: TreeNode[];
}

function buildTreeFromPath(path: string): TreeNode[] {
  const segments = path.split('/').filter(Boolean);
  if (segments.length === 0) return [];

  const root: TreeNode[] = [];
  let current = root;

  for (const segment of segments) {
    let node = current.find((n) => n.name === segment);
    if (!node) {
      node = { name: segment, children: [] };
      current.push(node);
    }
    current = node.children!;
  }

  return root;
}

function TreeNodeView({ node, depth = 0 }: { node: TreeNode; depth?: number }) {
  const [open, setOpen] = useState(depth < 2);
  const hasChildren = node.children && node.children.length > 0;

  return (
    <div style={{ marginLeft: depth * 16 }}>
      <button
        type="button"
        onClick={() => hasChildren && setOpen(!open)}
        style={{
          background: 'none',
          border: 'none',
          cursor: hasChildren ? 'pointer' : 'default',
          fontWeight: depth === 0 ? 600 : 400,
        }}
      >
        {hasChildren ? (open ? '▼' : '▶') : '•'} {node.name}
      </button>
      {open &&
        hasChildren &&
        node.children!.map((child) => (
          <TreeNodeView key={child.name} node={child} depth={depth + 1} />
        ))}
    </div>
  );
}

export function HierarchyExplorer() {
  const [path, setPath] = useState(
    'Alternatives/Private Markets/Private Equity/Venture Capital',
  );
  const tree = buildTreeFromPath(path);

  return (
    <section style={{ border: '1px solid #ddd', borderRadius: 8, padding: 16 }}>
      <h2>Asset Class Hierarchy Explorer</h2>
      <input
        type="text"
        value={path}
        onChange={(e) => setPath(e.target.value)}
        style={{ width: '100%', padding: 8, marginBottom: 12 }}
        placeholder="Alternatives/Private Markets/..."
      />
      {tree.map((node) => (
        <TreeNodeView key={node.name} node={node} />
      ))}
    </section>
  );
}
