import { HEIGHT, WIDTH, renderFrame } from './scene';

/** Article hero: a real frame from the explainer with editorial typography on top. */
export function renderHero(ctx: CanvasRenderingContext2D) {
  const off = document.createElement('canvas');
  off.width = WIDTH;
  off.height = HEIGHT;
  renderFrame(off.getContext('2d')!, 600, { hud: false });
  ctx.fillStyle = '#0B1019';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.drawImage(off, 0, 0, WIDTH, HEIGHT, 330, 40, WIDTH, HEIGHT);

  const g = ctx.createLinearGradient(0, 0, WIDTH * 0.62, 0);
  g.addColorStop(0, 'rgba(11,16,25,0.97)');
  g.addColorStop(0.7, 'rgba(11,16,25,0.82)');
  g.addColorStop(1, 'rgba(11,16,25,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#00E5FF';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('CYBERSECURITY · ANATOMY EXPLAINER', 96, 250);

  ctx.fillStyle = '#E8EEF7';
  ctx.font = '700 92px "Space Grotesk", sans-serif';
  ['Inside a Hardware', 'Security Module'].forEach((l, i) => ctx.fillText(l, 92, 300 + i * 104));

  ctx.fillStyle = '#B8C3D4';
  ctx.font = '500 32px "Space Grotesk", sans-serif';
  ['How a key is generated, authorized, used to sign,', 'and audited without ever leaving the boundary.'].forEach((l, i) =>
    ctx.fillText(l, 96, 540 + i * 44),
  );

  const chips: [string, string][] = [
    ['#00E5FF', 'transport'],
    ['#FFD166', 'actuation'],
    ['#9D4EDD', 'control'],
  ];
  let x = 96;
  ctx.font = '500 22px "JetBrains Mono", monospace';
  for (const [c, t] of chips) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x + 9, 666, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#B8C3D4';
    ctx.fillText(t, x + 28, 653);
    x += ctx.measureText(t).width + 76;
  }

  ctx.fillStyle = 'rgba(131,146,168,0.9)';
  ctx.font = '400 18px "JetBrains Mono", monospace';
  ctx.fillText('Conceptual schematic · not a product geometry · not to scale', 96, 980);
  ctx.restore();
}
