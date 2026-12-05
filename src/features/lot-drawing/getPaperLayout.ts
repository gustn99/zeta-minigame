import type { PaperPlacement } from './createPaperPile';
import { getPaperOverlap } from './getPaperOverlap';

// 입력의 비율 좌표 대신 화면의 픽셀 좌표를 가진 종이다.
export type PositionedPaper = PaperPlacement;
export type PaperLayout = {
  width: number;
  height: number;
  paperWidth: number;
  paperHeight: number;
  papers: PositionedPaper[];
};

type Size = { width: number; height: number };
const aspectRatio = 1.3;
const foldMargin = 8;
const clamp = (value: number, minimum: number, maximum: number) => Math.max(minimum, Math.min(maximum, value));

function getPaperExtent(paper: PaperPlacement, paperWidth: number) {
  const angle = paper.rotation * Math.PI / 180;
  const cosine = Math.abs(Math.cos(angle));
  const sine = Math.abs(Math.sin(angle));

  return {
    x: paperWidth * (cosine + aspectRatio * sine) * paper.scale / 2 + foldMargin,
    y: paperWidth * (sine + aspectRatio * cosine) * paper.scale / 2 + foldMargin,
  };
}

function placePapers(pile: readonly PaperPlacement[], paperWidth: number, bounds: Size): PositionedPaper[] {
  const columns = Math.max(1, Math.min(pile.length, Math.round(Math.sqrt(pile.length * bounds.width / bounds.height))));
  const rows = Math.ceil(pile.length / columns);
  const order = pile.map((paper, index) => ({ paper, index })).sort((first, second) => first.paper.x - second.paper.x);
  const papers: PositionedPaper[] = [];

  // 구획마다 하나씩 놓고 기존 난수로 흔들어, 중앙 몰림과 외딴 종이를 줄인다.
  // 구획에는 최소 거리 조건이 없으며 종이가 서로 겹칠 수 있다.
  order.forEach(({ paper, index }, position) => {
    const row = Math.floor(position / columns);
    const rowCount = Math.min(columns, pile.length - row * columns);
    const column = position % columns;
    const x = rowCount === 1 ? 0.5 : clamp(column / (rowCount - 1) + paper.x * 0.16 / (rowCount - 1), 0, 1);
    const y = rows === 1 ? 0.5 : clamp(row / (rows - 1) + paper.y * 0.16 / (rows - 1), 0, 1);
    const extent = getPaperExtent(paper, paperWidth);

    papers[index] = {
      ...paper,
      x: (x - 0.5) * Math.max(0, bounds.width - extent.x * 2),
      y: (y - 0.5) * Math.max(0, bounds.height - extent.y * 2),
    };
  });

  return papers;
}

function centerPapers(papers: PositionedPaper[], paperWidth: number, center: { x: number; y: number }) {
  if (!papers.length) return;

  const extents = papers.map(paper => getPaperExtent(paper, paperWidth));
  const left = Math.min(...papers.map((paper, index) => paper.x - extents[index].x));
  const right = Math.max(...papers.map((paper, index) => paper.x + extents[index].x));
  const top = Math.min(...papers.map((paper, index) => paper.y - extents[index].y));
  const bottom = Math.max(...papers.map((paper, index) => paper.y + extents[index].y));

  for (const paper of papers) {
    paper.x += center.x - (left + right) / 2;
    paper.y += center.y - (top + bottom) / 2;
  }
}

export function getPaperLayout(pile: readonly PaperPlacement[], width: number, height: number): PaperLayout {
  const preferredWidth = clamp(Math.min(width, height) * 0.17, 40, 84);
  if (!pile.length || width <= 0 || height <= 0) {
    return { width, height, paperWidth: preferredWidth, paperHeight: preferredWidth * aspectRatio, papers: [] };
  }

  const count = Math.max(1, pile.length);
  const center = { x: width / 2, y: height * 0.35 };
  const maximum = { width: Math.max(1, width * 0.86), height: Math.max(1, (height * 0.55 - center.y) * 2) };
  const maximumArea = maximum.width * maximum.height;
  const diagonal = Math.hypot(1, aspectRatio) * Math.max(1, ...pile.map(paper => paper.scale));
  let paperWidth = Math.min(
    preferredWidth,
    Math.max(1, maximum.width - foldMargin * 2) / diagonal,
    Math.max(1, maximum.height - foldMargin * 2) / diagonal,
  );

  const crowded = clamp((count - 4) / 12, 0, 1);
  const overlapRange = count === 1 ? { minimum: 0, maximum: 0 } : { minimum: 0.08 + crowded * 0.12, maximum: 0.24 + crowded * 0.16 };
  const targetOverlap = (overlapRange.minimum + overlapRange.maximum) / 2;
  let best: { papers: PositionedPaper[]; paperWidth: number; score: number; acceptable: boolean } | null = null;

  for (let attempt = 0; attempt < 8; attempt++) {
    const totalArea = pile.reduce((sum, paper) => sum + paperWidth ** 2 * aspectRatio * paper.scale ** 2, 0);
    const minimumArea = Math.min(maximumArea, totalArea * 1.1);
    const largestArea = Math.min(maximumArea, totalArea * 3);
    const extents = pile.map(paper => getPaperExtent(paper, paperWidth));
    const minimumWidth = Math.max(0, ...extents.map(extent => extent.x * 2));
    const minimumHeight = Math.max(0, ...extents.map(extent => extent.y * 2));
    let acceptable = false;
    let crowdedAtMaximum = false;

    // 같은 종이 크기에서 배치 면적 전체를 먼저 살핀 뒤, 필요할 때만 종이를 줄인다.
    for (let step = 0; step <= 6; step++) {
      const area = minimumArea + (largestArea - minimumArea) * step / 6;
      const scale = Math.sqrt(area / maximumArea);
      const bounds = {
        width: Math.min(maximum.width, Math.max(minimumWidth, maximum.width * scale)),
        height: Math.min(maximum.height, Math.max(minimumHeight, maximum.height * scale)),
      };
      const papers = placePapers(pile, paperWidth, bounds);
      const overlap = getPaperOverlap(papers, paperWidth, paperWidth * aspectRatio);
      const outsideRange = Math.max(0, overlapRange.minimum - overlap.ratio, overlap.ratio - overlapRange.maximum);
      const hiddenPaper = Math.max(0, 0.18 - overlap.leastVisible);
      const score = outsideRange * 4 + Math.abs(overlap.ratio - targetOverlap) + hiddenPaper * 4;
      const withinRange = outsideRange === 0 && hiddenPaper === 0;

      if (!best || (withinRange && !best.acceptable) || (withinRange === best.acceptable && score < best.score)) {
        best = { papers, paperWidth, score, acceptable: withinRange };
      }
      if (withinRange) acceptable = true;
      if (step === 6) crowdedAtMaximum = overlap.ratio > overlapRange.maximum || hiddenPaper > 0;
    }

    if (acceptable || !crowdedAtMaximum) break;

    const capacityScale = Math.sqrt(maximumArea / Math.max(1, totalArea * (1 - targetOverlap)));
    paperWidth *= Math.min(0.9, capacityScale * 0.9);
  }

  const papers = best?.papers ?? [];
  const fittedWidth = best?.paperWidth ?? paperWidth;
  centerPapers(papers, fittedWidth, center);

  return { width, height, paperWidth: fittedWidth, paperHeight: fittedWidth * aspectRatio, papers };
}
