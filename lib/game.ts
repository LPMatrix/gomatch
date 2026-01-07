export type StoneColor = 'black' | 'white';
export type BoardState = (StoneColor | null)[][];

export const BOARD_SIZE = 19;

// Helper to deep clone board
export const cloneBoard = (b: BoardState): BoardState => b.map(row => [...row]);

// Check if coordinates are on board
export const isOnBoard = (x: number, y: number): boolean => 
  x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE;

// Get neighbors of a point
export const getNeighbors = (x: number, y: number): [number, number][] => {
  const neighbors: [number, number][] = [];
  if (isOnBoard(x + 1, y)) neighbors.push([x + 1, y]);
  if (isOnBoard(x - 1, y)) neighbors.push([x - 1, y]);
  if (isOnBoard(x, y + 1)) neighbors.push([x, y + 1]);
  if (isOnBoard(x, y - 1)) neighbors.push([x, y - 1]);
  return neighbors;
};

// Find group and its liberties
export const getGroup = (b: BoardState, x: number, y: number) => {
  const color = b[y][x];
  if (!color) return null;

  const group: [number, number][] = [];
  const liberties: [number, number][] = [];
  const visited = new Set<string>();
  const queue = [[x, y]];
  visited.add(`${x},${y}`);

  while (queue.length > 0) {
    const [cx, cy] = queue.shift()!;
    group.push([cx, cy]);

    const neighbors = getNeighbors(cx, cy);
    for (const [nx, ny] of neighbors) {
      if (!visited.has(`${nx},${ny}`)) {
        const neighborColor = b[ny][nx];
        if (neighborColor === color) {
          visited.add(`${nx},${ny}`);
          queue.push([nx, ny]);
        } else if (neighborColor === null) {
          // Check if liberty is already counted
          if (!liberties.some(([lx, ly]) => lx === nx && ly === ny)) {
             liberties.push([nx, ny]);
          }
        }
      }
    }
  }

  return { group, liberties };
};

export type MoveResult = {
  success: boolean;
  newBoard?: BoardState;
  captured?: [number, number][];
  error?: string;
};

export const attemptMove = (
  board: BoardState, 
  x: number, 
  y: number, 
  turn: StoneColor,
  history: BoardState[]
): MoveResult => {
  if (board[y][x] !== null) return { success: false, error: 'Point occupied' };

  const nextBoard = cloneBoard(board);
  nextBoard[y][x] = turn;

  const opponent = turn === 'black' ? 'white' : 'black';
  let capturedStones: [number, number][] = [];
  
  // Check for captures of opponent stones
  const neighbors = getNeighbors(x, y);
  neighbors.forEach(([nx, ny]) => {
    if (nextBoard[ny][nx] === opponent) {
      const groupData = getGroup(nextBoard, nx, ny);
      if (groupData && groupData.liberties.length === 0) {
        capturedStones = [...capturedStones, ...groupData.group];
      }
    }
  });

  // Remove captured stones
  capturedStones.forEach(([cx, cy]) => {
    nextBoard[cy][cx] = null;
  });

  // Check for suicide
  const myGroupData = getGroup(nextBoard, x, y);
  if (myGroupData && myGroupData.liberties.length === 0 && capturedStones.length === 0) {
    return { success: false, error: 'Suicide is not allowed' };
  }

  // Ko rule check
  if (history.length > 0) {
     const prevBoard = history[history.length - 1];
     // Simple Ko check: board cannot repeat immediate previous state
     // Full Ko might require checking all history, but simple ko is usually previous state
     // Actually strict Ko is "cannot repeat WHOLE BOARD state". 
     // Usually checking the very last state is enough for simple Ko, but superko checks all.
     // For now, let's just check the immediate previous state (Simple Ko).
     const isKo = nextBoard.every((row, ry) => row.every((cell, rx) => cell === prevBoard[ry][rx]));
     if (isKo) {
       return { success: false, error: 'Ko rule violation' };
     }
  }

  return { success: true, newBoard: nextBoard, captured: capturedStones };
};
