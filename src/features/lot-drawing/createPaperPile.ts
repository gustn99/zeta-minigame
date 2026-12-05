export type PaperPlacement = {
  id: string;
  x: number;
  y: number;
  rotation: number;
  layer: number;
  scale: number;
  opening: number;
};

// 배치에 쓸 난수는 실행마다 한 번만 정한다. 제비 내용과의 대응은 바꾸지 않는다.
export function createPaperPile(ids: readonly string[], random: () => number): PaperPlacement[] {
  const layers = ids.map((_, index) => index + 1);
  for (let index = layers.length - 1; index > 0; index--) {
    const target = Math.floor(random() * (index + 1));
    [layers[index], layers[target]] = [layers[target], layers[index]];
  }

  return ids.map((id, index) => {
    const angle = random() * Math.PI * 2;
    const distance = Math.sqrt(random());

    return {
      id,
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      rotation: random() * 360,
      layer: layers[index],
      scale: 0.92 + random() * 0.16,
      opening: random() < 0.3 ? 22 + random() * 18 : random() * 16,
    };
  });
}
