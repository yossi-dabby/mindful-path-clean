# Registered video library

## What ships

The app uses stable film IDs in the existing Videos and VideoPlayer routes. MP01–MP56 form eight series. CB01–CB17 preserve the original English portrait videos. The admin preview remains a separate route and access grant. The repository contains the translated catalog, application code, Worker and tests. Video, VTT, artwork bundles, account data and session credentials stay outside Git.

The Worker reads the existing private R2 binding named PILOT. It checks the current user and the app's accountAccess decision before issuing a short grant or serving a bearer request. The member namespace is /library-v1/. Only the explicitly listed IDs, six caption languages for MP films and ten cover bundles are accepted. The legacy keys are under legacy-cbt/. No public R2 endpoint, DNS change, new subscription, Firebase change or Base44 schema migration is needed.

The player uses a short-lived, origin-bound HttpOnly cookie for same-site range requests, with a separate cookie for the pilot. Native and cookie-restricted clients use authenticated fetch, progressive playback on supported devices and a buffered fallback. All requests use the approved application origins. A local preview needs fixtures or an approved test origin.

Bookmarks use an account-owned Playlist and PlaylistVideo links. The saved list is created on the first save. VideoProgress remains scoped by account and film, preserving the highest confirmed percentage and the existing completion rule. Existing playlist links and history for the 17 migrated files resolve through the catalog. Independent videos configured in Base44 retain their existing routes.

## Release sequence

1. Review the PR and CI results. Record the current Cloudflare deployment ID for rollback. Check the private R2 binding, custom domain and the existing origin list against the deployment.
2. With service deployment approval, deploy the reviewed cloudflare/media-pilot/worker.js to mindful-path-media-pilot using the existing configuration in cloudflare/media-pilot/wrangler.jsonc. Application publication and Worker deployment are independent. The previous Worker does not serve the library.
3. Confirm the health route succeeds. From the app origin verify that anonymous media requests fail, a signed-in eligible ordinary user can seek in MP01, MP08, MP21, MP22, MP36, MP38, MP39, MP56, CB01 and CB17 and an ordinary user cannot open the admin pilot. Verify 206 responses for ranges, VTT MIME types, all six subtitle choices, no subtitles on demand and working artwork. Never paste bearer or session data into tickets or logs.
4. After app release approval, check the web and native builds. On a physical device check orientation, fullscreen, background pause, resume after navigation and playlist persistence. Switch test accounts and confirm saved items and progress stay separate. Check the Hebrew right-to-left layout and the other six interface languages.
5. If the service check fails, keep the previous app published. For a rollback of a published release, restore the previous app and Worker deployments. Leave R2 objects, Firebase originals and user records intact. To halt library access immediately, roll the Worker back first.

## Focused local verification

Run the repository build, lint, typecheck and unit suite. Run the video-library, mp01-preview, video-thumbnail and runtime-round4-video.audit Playwright specs on web-desktop and mobile-390x844. The committed tests use synthetic accounts and storage fixtures. Live service checks and physical device testing are separate.

## Extension through MP56

Keep the previous objects. Upload 35 multilingual masters as MP22.mp4 through MP56.mp4, plus 210 separate WebVTT files and covers4.json through covers9.json in library-v1/. Groups 4–8 hold seven episode posters apiece, while group 9 supplies the five collection covers without overwriting covers0. Verify all 251 new keys before enabling the expanded Worker. Leave public bucket access disabled. A 401 or 404 alone does not establish whether an object is present.

Play at 1×. MP36–38 run 144 seconds each, so collection six runs 19:12. The other 53 films run 180 seconds. These timings are baked into the source. Do not apply another speed multiplier. MP41 and MP43 lead to the journal where the viewer can choose a template. MP54 provides general resources and describes professional help. It does not initiate contact or open a clinical form.

Check the episode 21→22 transition, 36 resume, 38 worry game, 40 experiment and 56 final practice as an eligible user. Check the seven languages, role-based access and preserved legacy records. Hold release until private storage and authenticated playback checks are complete.

## A minute with Cora

The member library has a separate ten-lesson guide at /Videos?view=tutorials. Its TC01–TC10 IDs are permanent and independent of the 56 MP and 17 CB films. Each lesson links to its tool and a related episode. The two Advanced Analytics links use the existing Premium checks. The English narration was produced at 0.90. Play at 1.0 and use the original frame timing.

Keep the source masters with their selectable tracks in private storage. For the app, use fast-start MP4 copies with the original 1080p video and English audio, without embedded tracks. Place the 10 MP4s, the 70 UTF-8 WebVTT files (TC01.en.vtt through TC10.pt.vtt, languages en, he, es, fr, de, it and pt), and covers10.json under the existing private library-v1/ prefix. The cover sheet uses TC01 through TC10 and intro as keys. Each value is a WebP image in base64. Do not upload the ZIP or masters to a public path.

Stage the 81 objects, then deploy the allowlist change to the existing Worker before releasing the app. Retain the current deployment for rollback. Check anonymous rejection, member playback and seeking, seven subtitle choices and Off, back navigation, separate TC08 and MP08 progress, and the old catalog. Roll back application and Worker versions as needed without deleting user progress or media.

### First week with Cora

The Starter Path uses the existing eligible-member stream and caption controls on demand.
W00 introduces setup, W01–W07 follow the seven path activities, and W08 is an optional
closing film after day seven. All nine have English audio and selectable en/he/es/fr/de/it/pt
captions. Voice speed is already applied in the source. Playback is 1×. Watching or skipping
does not submit a response, complete a day or create a separate tracking record. The
eight-series catalog and the ten standalone tutorials keep their original identifiers.
