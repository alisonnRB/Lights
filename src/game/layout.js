/**
 * Posições (em px CSS) da grade 4x4 e da cordinha para o tamanho da tela.
 * Reserva faixas para o placar/status (topo), os botões (rodapé) e a cordinha (lado).
 */
export function computeLayout(width, height) {
  const portrait = height > width;
  const short = height < 500;
  const header = portrait ? clamp(height * 0.2, 150, 250) : short ? 52 : 88;
  const footer = portrait ? 58 : short ? 6 : 24;
  const side = portrait ? 10 : clamp(width * 0.12, 124, 280);
  const areaW = width - side * 2;
  const areaH = height - header - footer;
  const cell = clamp(Math.min(areaW / 4, areaH / 4), 40, 220);
  const x0 = width / 2 - cell * 1.5;
  const y0 = header + areaH / 2 - cell * 1.5;

  return {
    cell,
    radius: cell * 0.27,
    header,
    footer,
    lamps: Array.from({ length: 16 }, (_, i) => ({
      x: x0 + (i % 4) * cell,
      y: y0 + Math.floor(i / 4) * cell,
    })),
    cord: {
      x: portrait ? 44 : clamp(side * 0.42, 52, 110),
      length: portrait ? header - 80 : clamp(height * 0.36, 90, 300),
    },
  };
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}
