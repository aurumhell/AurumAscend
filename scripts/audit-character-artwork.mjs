import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const root = resolve(process.cwd());
const outputDir = resolve(root, 'artifacts');
const port = Number(process.env.PORT || 4178);
const mime = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml', '.png':'image/png', '.webp':'image/webp',
  '.jpg':'image/jpeg', '.jpeg':'image/jpeg'
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://127.0.0.1:${port}`);
    const requested = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const file = resolve(root, `.${requested}`);
    if (file !== root && !file.startsWith(root + sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const data = await readFile(file);
    res.writeHead(200, {
      'Content-Type': mime[extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    res.end(data);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

const browser = await chromium.launch({ headless: true });
try {
  await mkdir(outputDir, { recursive: true });
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolveListen);
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.goto(`http://127.0.0.1:${port}/card.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.GenshinSupabase?.isConfigured?.(), null, { timeout: 10000 });

  const audit = await page.evaluate(async () => {
    const [catalog, assets] = await Promise.all([
      window.GenshinSupabase.getCharacterCatalog(),
      window.GenshinSupabase.getRegisteredAssets()
    ]);
    const characterRows = (catalog.characters || []).filter(character => character?.key);
    const names = new Map(characterRows.map(character => [
      character.key,
      character.nameRu || character.name || character.apiName || character.key
    ]));
    const artworkRows = assets
      .filter(row => row.owner_type === 'character' && row.asset_type === 'splash-art' && row.public_url)
      .sort((a, b) => a.owner_id.localeCompare(b.owner_id));

    let cursor = 0;
    const concurrency = 10;
    const results = new Array(artworkRows.length);
    const workers = Array.from({ length: Math.min(concurrency, artworkRows.length) }, async () => {
      while (cursor < artworkRows.length) {
        const index = cursor++;
        const row = artworkRows[index];
        const image = new Image();
        image.crossOrigin = 'anonymous';
        const loaded = await new Promise(resolve => {
          const timer = setTimeout(() => resolve(false), 18000);
          image.onload = () => { clearTimeout(timer); resolve(true); };
          image.onerror = () => { clearTimeout(timer); resolve(false); };
          image.src = row.public_url;
        });
        if (!loaded) {
          results[index] = {
            key: row.owner_id, name: names.get(row.owner_id) || row.owner_id,
            url: row.public_url, status: 'load-failed'
          };
          continue;
        }

        let bounds = null;
        let alphaStatus = 'ok';
        try {
          const scale = Math.min(1, 192 / image.naturalWidth, 320 / image.naturalHeight);
          const width = Math.max(1, Math.round(image.naturalWidth * scale));
          const height = Math.max(1, Math.round(image.naturalHeight * scale));
          const sample = document.createElement('canvas');
          sample.width = width;
          sample.height = height;
          const context = sample.getContext('2d', { willReadFrequently: true });
          context.drawImage(image, 0, 0, width, height);
          const data = context.getImageData(0, 0, width, height).data;
          const pixelCount = width * height;
          const mask = new Uint8Array(pixelCount);
          let visiblePixels = 0;
          for (let i = 0; i < pixelCount; i += 1) {
            if (data[i * 4 + 3] >= 56) {
              mask[i] = 1;
              visiblePixels += 1;
            }
          }
          if (visiblePixels > pixelCount * 0.002) {
            const stack = new Int32Array(pixelCount);
            const components = [];
            for (let start = 0; start < pixelCount; start += 1) {
              if (!mask[start]) continue;
              let stackSize = 1;
              stack[0] = start;
              mask[start] = 0;
              let area = 0, minX = width, minY = height, maxX = -1, maxY = -1;
              let sumX = 0, sumY = 0;
              while (stackSize) {
                const index = stack[--stackSize];
                const x = index % width;
                const y = Math.floor(index / width);
                area += 1; sumX += x; sumY += y;
                minX = Math.min(minX, x); maxX = Math.max(maxX, x);
                minY = Math.min(minY, y); maxY = Math.max(maxY, y);
                for (let dy = -1; dy <= 1; dy += 1) {
                  const ny = y + dy;
                  if (ny < 0 || ny >= height) continue;
                  for (let dx = -1; dx <= 1; dx += 1) {
                    if (!dx && !dy) continue;
                    const nx = x + dx;
                    if (nx < 0 || nx >= width) continue;
                    const neighbor = ny * width + nx;
                    if (mask[neighbor]) {
                      mask[neighbor] = 0;
                      stack[stackSize++] = neighbor;
                    }
                  }
                }
              }
              components.push({ area, minX, minY, maxX, maxY, centerX: sumX / area, centerY: sumY / area });
            }
            components.sort((a, b) => b.area - a.area);
            const main = components[0];
            if (main) {
              const relevant = components.filter(component =>
                component === main ||
                (component.area >= main.area * 0.025 &&
                 component.centerX >= main.minX - width * 0.16 &&
                 component.centerX <= main.maxX + width * 0.16 &&
                 component.centerY >= main.minY - height * 0.18 &&
                 component.centerY <= main.maxY + height * 0.18)
              );
              const minX = Math.min(...relevant.map(component => component.minX));
              const minY = Math.min(...relevant.map(component => component.minY));
              const maxX = Math.max(...relevant.map(component => component.maxX));
              const maxY = Math.max(...relevant.map(component => component.maxY));
              const padX = Math.max(1, width * 0.012);
              const padY = Math.max(1, height * 0.012);
              bounds = {
                left: Math.max(0, minX - padX) / width,
                top: Math.max(0, minY - padY) / height,
                right: Math.min(width, maxX + 1 + padX) / width,
                bottom: Math.min(height, maxY + 1 + padY) / height
              };
            }
          } else {
            alphaStatus = 'opaque-or-empty';
          }
        } catch {
          alphaStatus = 'canvas-unavailable';
        }

        const b = bounds || { left: 0, top: 0, right: 1, bottom: 1 };
        const visibleHeightRatio = b.bottom - b.top;
        const visibleWidthRatio = b.right - b.left;
        results[index] = {
          key: row.owner_id,
          name: names.get(row.owner_id) || row.owner_id,
          url: row.public_url,
          status: 'loaded',
          alphaStatus,
          width: image.naturalWidth,
          height: image.naturalHeight,
          aspect: Number((image.naturalWidth / image.naturalHeight).toFixed(4)),
          bounds: b,
          visibleHeightRatio: Number(visibleHeightRatio.toFixed(4)),
          visibleWidthRatio: Number(visibleWidthRatio.toFixed(4)),
          visibleAspect: Number(((visibleWidthRatio * image.naturalWidth) / (visibleHeightRatio * image.naturalHeight)).toFixed(4))
        };
      }
    });
    await Promise.all(workers);
    return {
      assetRows: assets.length,
      characterRows: characterRows.length,
      artworkRows: artworkRows.length,
      results
    };
  });

  const loaded = audit.results.filter(item => item.status === 'loaded');
  const failed = audit.results.filter(item => item.status !== 'loaded');
  const alphaUnavailable = loaded.filter(item => item.alphaStatus !== 'ok');
  const widths = loaded.map(item => item.width).sort((a, b) => a - b);
  const heights = loaded.map(item => item.height).sort((a, b) => a - b);
  audit.summary = {
    loaded: loaded.length,
    failed: failed.length,
    alphaUnavailable: alphaUnavailable.length,
    widthRange: widths.length ? [widths[0], widths[widths.length - 1]] : [],
    heightRange: heights.length ? [heights[0], heights[heights.length - 1]] : [],
    medianVisibleHeightRatio: loaded.length
      ? loaded.map(item => item.visibleHeightRatio).sort((a, b) => a - b)[Math.floor(loaded.length / 2)]
      : null
  };
  await writeFile(resolve(outputDir, 'character-artwork-audit.json'), JSON.stringify(audit, null, 2));

  const sheetCount = Math.ceil(loaded.length / 30);
  for (let sheetIndex = 0; sheetIndex < sheetCount; sheetIndex += 1) {
    const subset = loaded.slice(sheetIndex * 30, (sheetIndex + 1) * 30);
    const dataUrl = await page.evaluate(async ({ subset, sheetIndex, sheetCount }) => {
      const cols = 5, cellW = 220, cellH = 258, rows = Math.ceil(subset.length / cols);
      const canvas = document.createElement('canvas');
      canvas.width = cols * cellW;
      canvas.height = 56 + rows * cellH;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#101a32'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#f1dfb8'; ctx.font = 'bold 22px sans-serif';
      ctx.fillText(`Character artwork audit · ${sheetIndex + 1}/${sheetCount}`, 18, 34);

      for (let i = 0; i < subset.length; i += 1) {
        const item = subset[i];
        const x = (i % cols) * cellW;
        const y = 56 + Math.floor(i / cols) * cellH;
        ctx.fillStyle = '#1a2948'; ctx.fillRect(x + 5, y + 5, cellW - 10, cellH - 10);
        ctx.strokeStyle = '#bda879'; ctx.lineWidth = 1; ctx.strokeRect(x + 5, y + 5, cellW - 10, cellH - 10);
        ctx.save();
        ctx.beginPath(); ctx.rect(x + 10, y + 10, cellW - 20, 198); ctx.clip();
        const image = new Image();
        image.crossOrigin = 'anonymous';
        await new Promise(resolve => {
          const timer = setTimeout(resolve, 12000);
          image.onload = () => { clearTimeout(timer); resolve(); };
          image.onerror = () => { clearTimeout(timer); resolve(); };
          image.src = item.url;
        });
        if (image.naturalWidth) {
          const b = item.bounds || { left: 0, top: 0, right: 1, bottom: 1 };
          const frameW = cellW - 20, frameH = 198;
          const sourceW = image.naturalWidth, sourceH = image.naturalHeight;
          const visibleH = Math.max(0.01, b.bottom - b.top) * sourceH;
          const visibleW = Math.max(0.01, b.right - b.left) * sourceW;
          const centerX = ((b.left + b.right) / 2) * sourceW;
          const scale = Math.min((frameH * 0.91) / (visibleH * 0.74), (frameW * 0.94) / visibleW);
          const left = frameW / 2 - centerX * scale;
          const top = frameH * 0.035 - b.top * sourceH * scale;
          ctx.drawImage(image, x + 10 + left, y + 10 + top, sourceW * scale, sourceH * scale);
        }
        ctx.restore();
        ctx.fillStyle = '#fff0d0'; ctx.font = 'bold 12px sans-serif';
        ctx.fillText(item.name.slice(0, 27), x + 10, y + 224, cellW - 20);
        ctx.fillStyle = '#bdc9dc'; ctx.font = '10px monospace';
        const state = item.alphaStatus === 'ok' ? 'alpha' : item.alphaStatus;
        ctx.fillText(`${item.key} · ${item.width}×${item.height} · ${state}`, x + 10, y + 242, cellW - 20);
      }
      return canvas.toDataURL('image/png');
    }, { subset, sheetIndex, sheetCount });

    const base64 = dataUrl.split(',')[1];
    await writeFile(resolve(outputDir, `character-artwork-${String(sheetIndex + 1).padStart(2, '0')}.png`), Buffer.from(base64, 'base64'));
  }

  console.log(JSON.stringify({
    summary:audit.summary,
    artwork:loaded.map(item=>({
      key:item.key,name:item.name,width:item.width,height:item.height,
      visibleWidthRatio:item.visibleWidthRatio,visibleHeightRatio:item.visibleHeightRatio,
      visibleAspect:item.visibleAspect,alphaStatus:item.alphaStatus
    }))
  },null,2));
  console.log(`Created ${sheetCount} visual contact sheets for ${loaded.length} character splash arts.`);
  if (failed.length) {
    console.error(`Failed to load ${failed.length} splash art images:`, failed.map(item => item.key).join(', '));
    process.exitCode = 1;
  }
} finally {
  await browser.close();
  await new Promise(resolveClose => server.close(resolveClose));
}
