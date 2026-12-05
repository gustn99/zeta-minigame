export type PaperPlacement = {
  id: string;
  x: number;
  y: number;
  rotation: number;
  layer: number;
};

// 좌표는 판의 비율로 보관해 크기가 바뀌어도 같은 제비가 같은 자리를 유지한다.
export function createPaperPile(ids: readonly string[], random: () => number): PaperPlacement[] {
  const layers = ids.map((_, index) => index + 1);
  for (let index = layers.length - 1; index > 0; index--) {
    const target = Math.floor(random() * (index + 1));
    [layers[index], layers[target]] = [layers[target], layers[index]];
  }

  const startAngle = random() * Math.PI * 2;
  const angleStep = Math.PI * (3 - Math.sqrt(5));

  return ids.map((id, index) => {
    const angle = startAngle + index * angleStep + (random() - 0.5) * 0.5;
    const distance = Math.sqrt((index + 0.5) / ids.length) * 0.27;

    return {
      id,
      x: 0.5 + Math.cos(angle) * distance,
      y: 0.5 + Math.sin(angle) * distance,
      rotation: random() * 360,
      layer: layers[index],
    };
  });
}
