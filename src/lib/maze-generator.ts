import { Edge, MazeGraph, Node, PathNode } from "./interfaces/maze";

export type Direction = "west" | "north" | "east" | "south";

function getAdjacentPathNodes(
  graph: MazeGraph,
  pathNodeId: string
):
  | {
      [key in Direction]?: string;
    }[]
  | null {
  const curr = graph.pathNodes.find((pn) => pn.id === pathNodeId);
  if (!curr) return null;
  // west
  const westNeighbour =
    curr.col > 0
      ? graph.pathNodes.find(
          (pn) => pn.row === curr.row && pn.col === curr.col - 1
        )
      : null;
  // north
  const northNeighbour =
    curr.row > 0
      ? graph.pathNodes.find(
          (pn) => pn.row === curr.row - 1 && pn.col === curr.col
        )
      : null;
  // east
  const eastNeighbour =
    curr.col < graph.cols - 1
      ? graph.pathNodes.find(
          (pn) => pn.row === curr.row && pn.col === curr.col + 1
        )
      : null;
  // south
  const southNeighbour =
    curr.row < graph.rows - 1
      ? graph.pathNodes.find(
          (pn) => pn.row === curr.row + 1 && pn.col === curr.col
        )
      : null;

  const neighbours = {
    west: westNeighbour,
    north: northNeighbour,
    east: eastNeighbour,
    south: southNeighbour,
  };

  // return Object.entries(neighbours).map(([direction, pn]) => ({
  //   [direction as Direction]: pn ? pn.id : undefined,
  // }));

  const validNeighbours = Object.entries(neighbours).filter(
    ([, pn]) => pn !== null && pn !== undefined
  );

  return validNeighbours.map(([direction, pn]) => ({
    [direction as Direction]: (pn as { id: string }).id,
  }));
}

function getMazeNodeAtCoord(
  row: number,
  col: number,
  graph: MazeGraph
): Node | null {
  const node = graph.nodes.find((n) => n.row === row && n.col === col);
  return node ?? null;
}

export function getEdgeBetween(
  pathNode1: PathNode,
  pathNode2: PathNode,
  graph: MazeGraph
): Edge | null {
  // Check if the two path nodes are adjacent
  const areAdjacent =
    (pathNode1.row === pathNode2.row &&
      Math.abs(pathNode1.col - pathNode2.col) === 1) ||
    (pathNode1.col === pathNode2.col &&
      Math.abs(pathNode1.row - pathNode2.row) === 1);

  if (!areAdjacent) {
    return null; // Not adjacent
  }

  // Find direction from pathNode1 to pathNode2
  let direction: Direction;
  if (pathNode1.row === pathNode2.row) {
    direction = pathNode1.col < pathNode2.col ? "east" : "west";
  } else {
    direction = pathNode1.row < pathNode2.row ? "south" : "north";
  }

  let node1: Node | null;
  let node2: Node | null;
  // End nodes of common edge between two adjacent path nodes
  // east
  if (direction === "east") {
    node1 = getMazeNodeAtCoord(pathNode1.row, pathNode1.col + 1, graph); // top right of pathNode1
    node2 = getMazeNodeAtCoord(pathNode1.row + 1, pathNode1.col + 1, graph); // bottom right of pathNode1
  }
  // west
  else if (direction === "west") {
    node1 = getMazeNodeAtCoord(pathNode1.row, pathNode1.col, graph); // top left of pathNode1
    node2 = getMazeNodeAtCoord(pathNode1.row + 1, pathNode1.col, graph); // bottom left of pathNode1
  }
  // north
  else if (direction === "north") {
    node1 = getMazeNodeAtCoord(pathNode1.row, pathNode1.col, graph); // top left of pathNode1
    node2 = getMazeNodeAtCoord(pathNode1.row, pathNode1.col + 1, graph); // top right of pathNode1
  }
  // south
  else {
    node1 = getMazeNodeAtCoord(pathNode1.row + 1, pathNode1.col, graph); // bottom left of pathNode1
    node2 = getMazeNodeAtCoord(pathNode1.row + 1, pathNode1.col + 1, graph); // bottom right of pathNode1
  }

  if (node1 && node2) {
    return (
      graph.edges.find(
        (e) =>
          (e.from === node1.id && e.to === node2.id) ||
          (e.from === node2.id && e.to === node1.id)
      ) ?? null
    );
  }
  return null;
}

export default function generateMaze(graph: MazeGraph): MazeGraph {
  const { edges, pathNodes } = graph;
  const visited = new Set<string>();

  const start = pathNodes[0].id; // pathNodes represent maze cells

  visited.add(start);

  const stack = [start];

  while (stack.length > 0) {
    // get the pathNode top of stack
    const current = stack[stack.length - 1];

    // check all adjacent pathNodes
    const adjacentPathNodesIds = getAdjacentPathNodes(graph, current);

    if (!adjacentPathNodesIds) {
      stack.pop();
      continue;
    }

    // filter out the visited pathNodes
    const unvisitedPathNodes = adjacentPathNodesIds
      .map((obj) => Object.values(obj)[0])
      .filter((id) => id && !visited.has(id)) as string[];

    // if there are no unvisited pathNodes, pop the current pathNode off the stack
    if (unvisitedPathNodes.length === 0) {
      stack.pop();
      continue;
    }

    // pick a random unvisited pathNode
    if (unvisitedPathNodes.length > 0) {
      const randomIdx = Math.floor(Math.random() * unvisitedPathNodes.length);
      const randomUnvisitedPathNodeId = unvisitedPathNodes[randomIdx];

      const currentPathNode = pathNodes.find((pn) => pn.id === current);
      const randomPathNode = pathNodes.find(
        (pn) => pn.id === randomUnvisitedPathNodeId
      );
      if (!currentPathNode || !randomPathNode) continue;
      // remove the wall between the current pathNode and the chosen pathNode
      const edgeToRemove = getEdgeBetween(
        currentPathNode,
        randomPathNode,
        graph
      );

      if (edgeToRemove) {
        graph.edges = graph.edges.filter(
          (e) =>
            !(
              (e.from === edgeToRemove.from && e.to === edgeToRemove.to) ||
              (e.from === edgeToRemove.to && e.to === edgeToRemove.from)
            )
        );
      }

      // mark the chosen pathNode as visited and push it onto the stack
      visited.add(randomUnvisitedPathNodeId);
      stack.push(randomUnvisitedPathNodeId);
    }
  }
  return graph;
}
