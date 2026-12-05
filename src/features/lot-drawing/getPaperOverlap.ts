import type { PaperPlacement } from './createPaperPile';

// 종이 면을 표본으로 나눠 위에 놓인 종이에 가려지는 비율을 추정한다.
// 접힌 면의 입체 변형과 그림자는 제외하고 선택 판정과 같은 평면을 사용한다.
export function getPaperOverlap(papers: readonly PaperPlacement[], paperWidth: number, paperHeight: number) {
  const samplesPerSide = 6;
  const shapes = papers.map(paper => {
    const angle = paper.rotation * Math.PI / 180;
    return {
      ...paper,
      cosine: Math.cos(angle),
      sine: Math.sin(angle),
      halfWidth: paperWidth * paper.scale / 2,
      halfHeight: paperHeight * paper.scale / 2,
    };
  });
  let totalArea = 0;
  let hiddenArea = 0;
  let leastVisible = 1;

  for (const shape of shapes) {
    const covering = shapes.filter(other => other.layer > shape.layer);
    let hidden = 0;

    for (let row = 0; row < samplesPerSide; row++) {
      for (let column = 0; column < samplesPerSide; column++) {
        const localX = ((column + 0.5) / samplesPerSide * 2 - 1) * shape.halfWidth;
        const localY = ((row + 0.5) / samplesPerSide * 2 - 1) * shape.halfHeight;
        const x = shape.x + localX * shape.cosine - localY * shape.sine;
        const y = shape.y + localX * shape.sine + localY * shape.cosine;
        const covered = covering.some(other => {
          const dx = x - other.x;
          const dy = y - other.y;
          return Math.abs(dx * other.cosine + dy * other.sine) <= other.halfWidth
            && Math.abs(-dx * other.sine + dy * other.cosine) <= other.halfHeight;
        });
        if (covered) hidden++;
      }
    }

    const area = shape.halfWidth * shape.halfHeight * 4;
    const hiddenRatio = hidden / (samplesPerSide * samplesPerSide);
    totalArea += area;
    hiddenArea += area * hiddenRatio;
    leastVisible = Math.min(leastVisible, 1 - hiddenRatio);
  }

  return { ratio: totalArea ? hiddenArea / totalArea : 0, leastVisible };
}
