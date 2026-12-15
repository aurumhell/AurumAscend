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
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded' });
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
          const xPixels = [], yPixels = [];
          for (let y = 0; y < height; y += 1) {
            for (let x = 0; x < width; x += 1) {
              if (data[(y * width + x) * 4 + 3] < 56) continue;
              xPixels.push(x);
              yPixels.push(y);
            }
          }
          if (xPixels.length > width * height * 0.002) {
            // Ignore isolated edge flecks: use robust 0.5/99.5 percentiles,
            // not a single extreme pixel, for the silhouette's main visual mass.
            const quantile = (values, percentile) => {
              values.sort((a, b) => a - b);
              return values[Math.floor((values.length - 1) * percentile)];
            };
            const minX = quantile(xPixels, 0.005);
            const maxX = quantile(xPixels, 0.995);
            const minY = quantile(yPixels, 0.005);
            const maxY = quantile(yPixels, 0.995);
            const padX = Math.max(1, width * 0.012);
            const padY = Math.max(1, height * 0.012);
            bounds = {
              left: Math.max(0, minX - padX) / width,
              top: Math.max(0, minY - padY) / height,
              right: Math.min(width, maxX + 1 + padX) / width,
              bottom: Math.min(height, maxY + 1 + padY) / height
            };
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
          const centerX = ((b.left + b.right) / 2) * sourceW;
          const scale = (frameH * 0.91) / (visibleH * 0.74);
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

  console.log(JSON.stringify(audit.summary));
  console.log(`Created ${sheetCount} visual contact sheets for ${loaded.length} character splash arts.`);
  if (failed.length) {
    console.error(`Failed to load ${failed.length} splash art images:`, failed.map(item => item.key).join(', '));
    process.exitCode = 1;
  }
} finally {
  await browser.close();
  await new Promise(resolveClose => server.close(resolveClose));
}
