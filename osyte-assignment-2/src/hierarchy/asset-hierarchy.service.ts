import { Injectable } from '@nestjs/common';

export interface HierarchyNode {
  name: string;
  path: string;
  children: HierarchyNode[];
}

@Injectable()
export class AssetHierarchyService {
  buildHierarchyTree(assetPaths: string[]): HierarchyNode[] {
    const root: HierarchyNode[] = [];

    for (const fullPath of assetPaths) {
      const segments = fullPath.split('/').filter(Boolean);
      let currentLevel = root;
      let builtPath = '';

      for (const segment of segments) {
        builtPath = builtPath ? `${builtPath}/${segment}` : segment;
        let node = currentLevel.find((n) => n.name === segment);

        if (!node) {
          node = { name: segment, path: builtPath, children: [] };
          currentLevel.push(node);
        }

        currentLevel = node.children;
      }
    }

    return this.sortTree(root);
  }

  private sortTree(nodes: HierarchyNode[]): HierarchyNode[] {
    return nodes
      .map((n) => ({ ...n, children: this.sortTree(n.children) }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
}
