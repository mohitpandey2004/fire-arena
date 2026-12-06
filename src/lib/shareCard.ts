// Draws a result card on a canvas and shares it (or downloads it as a fallback)
export async function shareResultCard(d: {
  title: string; matchCode?: string; rank?: number | null; kills: number; won: number;
}) {
  const W = 1080, H = 1350;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  if (!x) return;

  const bg = x.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1A0F05'); bg.addColorStop(1, '#0B0E14');
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  const glow = x.createRadialGradient(W / 2, 330, 40, W / 2, 330, 520);
  glow.addColorStop(0, 'rgba(255,77,0,0.35)'); glow.addColorStop(1, 'rgba(255,77,0,0)');
  x.fillStyle = glow; x.fillRect(0, 0, W, H);

  x.textAlign = 'center';
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = '/icons/icon-192x192.png';
    });
    x.drawImage(img, W / 2 - 70, 70, 140, 140);
  } catch {}

  x.fillStyle = '#FFB800'; x.font = 'italic 900 64px sans-serif';
  x.fillText('FIRE ARENA', W / 2, 290);

  const won = d.won > 0 || d.rank === 1;
  x.fillStyle = won ? '#00E676' : '#FFFFFF';
  x.font = '900 110px sans-serif';
  x.fillText(d.rank === 1 ? 'WINNER 🏆' : won ? 'PRIZE WON' : 'MATCH RESULT', W / 2, 460);

  x.fillStyle = '#FFFFFF'; x.font = '700 48px sans-serif';
  const title = d.title.length > 28 ? d.title.slice(0, 27) + '…' : d.title;
  x.fillText(title, W / 2, 550);
  if (d.matchCode) { x.fillStyle = '#94A3B8'; x.font = '600 36px sans-serif'; x.fillText(d.matchCode, W / 2, 604); }

  const boxes = [
    { l: 'RANK', v: d.rank ? `#${d.rank}` : '-', c: '#FFB800' },
    { l: 'KILLS', v: String(d.kills), c: '#FFFFFF' },
    { l: 'WON', v: `${d.won}`, c: '#00E676' },
  ];
  boxes.forEach((b, i) => {
    const bx = 70 + i * 330, by = 700, bw = 300, bh = 300;
    x.fillStyle = 'rgba(255,255,255,0.06)';
    x.beginPath(); (x as any).roundRect(bx, by, bw, bh, 36); x.fill();
    x.fillStyle = b.c; x.font = '900 110px sans-serif'; x.fillText(b.v, bx + bw / 2, by + 170);
    x.fillStyle = '#94A3B8'; x.font = '700 34px sans-serif'; x.fillText(b.l, bx + bw / 2, by + 245);
  });

  x.fillStyle = '#FF4D00'; x.font = '800 44px sans-serif';
  x.fillText('Play. Win. Withdraw.', W / 2, 1140);
  x.fillStyle = '#94A3B8'; x.font = '600 38px sans-serif';
  x.fillText(window.location.host, W / 2, 1210);

  const blob: Blob | null = await new Promise((r) => c.toBlob((b) => r(b), 'image/png'));
  if (!blob) return;
  const file = new File([blob], 'fire-arena-result.png', { type: 'image/png' });
  const nav: any = navigator;
  try {
    if (nav.canShare && nav.canShare({ files: [file] })) {
      await nav.share({ files: [file], text: `Fire Arena par maine ${d.won > 0 ? `${d.won} coins jeete!` : 'match khela!'} ${window.location.origin}` });
      return;
    }
  } catch { return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'fire-arena-result.png';
  document.body.appendChild(a); a.click(); a.remove();
}
