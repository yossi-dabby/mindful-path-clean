import { isQaReport } from './qa-reports.mjs';
import { createServer } from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { lstat, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import serveHandler from 'serve-handler';
import { createAdminVerifier, createPilotHandler, loadPilot } from './hebrew-pilot.mjs';
import { handleAppleAppSiteAssociation } from './apple-app-site-association.mjs';
import { handlePublicInformation } from './public-information.mjs';
import { handlePublicSeo, isPublicDiscoveryAsset } from './public-seo.mjs';
import { isPublicMigrationHost, isPublicArtworkHost } from './public-site-mode.mjs';
import { handlePublicDomainMigration } from './public-domain-migration.mjs';
import { SHARE_ASSETS } from './introduction/share-cards.mjs';
import { FILM_ASSETS } from './introduction/film.mjs';
import { createPrivateAttachmentHandler } from './private-attachments.mjs';

// Only existing, explicitly versioned public art is eligible for a longer TTL.
const versionedPublicArt = new Set(['/art/botanical/garden-path-v2.webp', ...SHARE_ASSETS]);

export async function createAppServer({ verifyAdmin, pilot, distRoot } = {}) {
  const handlePilot = createPilotHandler({
    pilot: pilot || await loadPilot(),
    verifyAdmin: verifyAdmin || createAdminVerifier(process.env.BASE44_APP_ID || process.env.VITE_BASE44_APP_ID),
  });
  const securityHeaders = JSON.parse(await readFile(new URL('../serve.json', import.meta.url), 'utf8')).headers;
  const handleAttachment = createPrivateAttachmentHandler();
  return createServer(async (req, res) => {
    try {
      // Return a real 404 even if an old report or the SPA fallback is present.
      let path;
      try { path = decodeURIComponent(req.url.split('?')[0]); }
      catch { res.writeHead(400); res.end(); return; }
      if (isQaReport(path)) {
        res.writeHead(404, { 'Cache-Control': 'no-store' });
        res.end();
        return;
      }
      if (handlePublicDomainMigration(req, res)) return;
      const migrationHost = isPublicMigrationHost(req.headers.host);
      if (handleAppleAppSiteAssociation(req, res)) return;
      if (handlePublicSeo(req, res)) return;
      if (handlePublicInformation(req, res)) return;
      // Only these release-owned files are served outside dist. Keep them out of
      // Capacitor builds and let serve-handler handle byte ranges for seeking.
      const mediaPath = req.url.split('?')[0];
      if (FILM_ASSETS.includes(mediaPath) && isPublicArtworkHost(req.headers.host)) {
        if (!['GET', 'HEAD'].includes(req.method)) {
          res.writeHead(405, { Allow: 'GET, HEAD' }); res.end(); return;
        }
        res.setHeader('Cache-Control', 'public, max-age=86400, must-revalidate');
        await serveHandler(req, res, {
          public: fileURLToPath(new URL('./public-media/', import.meta.url)),
          headers: securityHeaders, directoryListing: false, symlinks: false, cleanUrls: false,
        });
        return;
      }
      // Managed public hosts never enter authenticated/private handlers.
      if (!migrationHost) {
        if (await handleAttachment(req, res)) return;
        if (await handlePilot(req, res)) return;
      }
      // Only dist is public. Source files, private bundles and unknown API URLs
      // must never fall through to SPA fallback or directory listings.
      const pathname = new URL(req.url, 'http://localhost').pathname;
      if (pathname.startsWith('/api/') || /^\/(server|base44|content|src|node_modules)(\/|$)/.test(pathname)) {
        res.writeHead(404); res.end(); return;
      }
      // The app shell must be revalidated after a deployment. Unknown assets
      // from an earlier bundle must return 404, never the SPA HTML.
      const publicRoot = distRoot || fileURLToPath(new URL('../dist/', import.meta.url));
      const versionedArt = isPublicArtworkHost(req.headers.host) && versionedPublicArt.has(pathname);
      const cacheableRequest = versionedArt && ['GET', 'HEAD'].includes(req.method)
        && !req.headers.range && !req.headers.authorization && !req.headers.cookie;
      const assetExists = cacheableRequest && (await lstat(join(publicRoot, pathname.slice(1))).catch(() => null))?.isFile();
      res.setHeader('Cache-Control', assetExists ? 'public, max-age=86400, must-revalidate' : 'no-cache, must-revalidate');
      // Fallback HTML is the private app shell, not a public discovery page.
      if (!isPublicDiscoveryAsset(pathname)) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      await serveHandler(req, res, {
        public: publicRoot,
        rewrites: (migrationHost || versionedArt || pathname.startsWith('/assets/') || pathname.startsWith('/art/share/')) ? [] : [{ source: '**', destination: '/index.html' }],
        headers: securityHeaders,
        directoryListing: false,
        symlinks: false,
      });
    } catch {
      if (!res.headersSent) { res.writeHead(503, { 'Cache-Control': 'no-store' }); res.end(); }
      else res.destroy();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = await createAppServer();
  server.listen(Number(process.env.PORT || 3000), '0.0.0.0');
}
