export function sleeve(image,item) {
  // Match object-fit: cover for the square sleeve and the vinyl's centre label.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  const { naturalWidth: w, naturalHeight: h } = image;
  const side = Math.min(w,h);
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,(w-side)/2,(h-side)*(item.coverY ?? .5),side,side,0,0,1024,1024);
  if (item.finishedCover) return canvas;
  const gradient = ctx.createLinearGradient(0,610,0,1024);
  gradient.addColorStop(0,'rgba(3,2,12,0)');
  gradient.addColorStop(.64,'rgba(3,2,12,.57)');
  gradient.addColorStop(1,'rgba(3,2,12,.86)');
  ctx.fillStyle=gradient;
  ctx.fillRect(0,610,1024,414);
  ctx.textAlign='center';
  ctx.fillStyle='#fff6ea';
  ctx.font='italic 100px Georgia, serif';
  const width=ctx.measureText(item.title).width;
  if (width>908) ctx.font='italic '+Math.floor(90800/width)+'px Georgia, serif';
  ctx.fillText(item.title,512,879);
  ctx.font='500 26px Arial,sans-serif';
  ctx.fillText(item.artist.toUpperCase().split('').join('  '),512,952);
  return canvas;
}

