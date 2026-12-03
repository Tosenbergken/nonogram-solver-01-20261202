// nonogram-solver entry for nonogram-solver-01-run-20261202.
// Strategy: line solving to a fixed point, then full depth-first search with probing at the root.
// All work is counted in line solves (never the clock) so the two graded runs write identical bytes.
// Local run on the practice set:
//   mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { EMPTY, FILLED, lineSolve, makePuzzle, probe, search, UNKNOWN } from './nonogram.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Shared work budget in line solves across the whole set, allocated by puzzle area.
const TOTAL_BUDGET = 1_600_000;

function readPuzzle(dir: string) {
  const lines = readFileSync(join(dir, 'puzzle.txt'), 'utf8').split('\n');
  const [width, height] = lines[0]!.trim().split(' ').map(Number);
  const rows: number[][] = [];
  const cols: number[][] = [];
  for (let y = 0; y < height!; y++) {
    const t = lines[1 + y]!.trim();
    rows.push(t === '' ? [] : t.split(' ').map(Number));
  }
  for (let x = 0; x < width!; x++) {
    const t = lines[1 + height! + x]!.trim();
    cols.push(t === '' ? [] : t.split(' ').map(Number));
  }
  return makePuzzle(width!, height!, rows, cols);
}

function render(puzzle, grid) {
  const out: string[] = [];
  for (let y = 0; y < puzzle.height; y++) {
    let line = '';
    for (let x = 0; x < puzzle.width; x++) {
      const c = grid[y * puzzle.width + x];
      line += c === FILLED ? '#' : '.';
    }
    out.push(line);
  }
  return out.join('\n') + '\n';
}

function solveOne(puzzle, budget) {
  const grid = new Int8Array(puzzle.width * puzzle.height);
  let r = lineSolve(puzzle, grid, budget);
  let spent = r.work;
  if (r.status === 'solved') return { grid, spent };
  if (r.status === 'contradiction') return { grid, spent };
  // Probe once at the root: cheap deductions before the search.
  if (spent < budget) {
    const pr = probe(puzzle, grid, budget - spent);
    spent += pr.work;
    if (pr.status === 'solved') return { grid, spent };
  }
  if (spent < budget) {
    const sr = search(puzzle, { limit: 1, budget: budget - spent, probing: false, start: grid });
    spent += sr.work;
    if (sr.solutions.length > 0) return { grid: sr.solutions[0]!, spent };
  }
  return { grid, spent };
}

const ids = readdirSync(I).sort();
let areas = 0;
const puzzles = new Map<string, ReturnType<typeof readPuzzle>>();
for (const id of ids) {
  const p = readPuzzle(join(I, id));
  puzzles.set(id, p);
  areas += p.width * p.height;
}
mkdirSync(O, { recursive: true });
for (const id of ids) {
  const p = puzzles.get(id)!;
  const budget = Math.max(5_000, Math.floor((TOTAL_BUDGET * p.width * p.height) / areas));
  const { grid } = solveOne(p, budget);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), render(p, grid));
}
