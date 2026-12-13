export function sleeve(image,item) {
  // Typeset the temporary sleeve once into a texture. Final releases can supply
  // finished artwork untouched by setting demo to false.
  if (!item.demo) return image;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image,0,0,1024,1024);
  const gradient = ctx.createLinearGradient(0,690,0,1024);
  gradient.addColorStop(0,'rgba(3,2,12,0)');
  gradient.addColorStop(1,'rgba(3,2,12,.78)');
  ctx.fillStyle=gradient;
  ctx.fillRect(0,690,1024,334);
  ctx.textAlign='center';
  ctx.fillStyle='#ffefe5';
  ctx.font='italic 100px Georgia, serif';
  ctx.fillText(item.title,512,882,908);
  ctx.font='500 23px Arial,sans-serif';
  ctx.fillText(item.artist.toUpperCase().split('').join('  '),512,952);
  return canvas;
}

