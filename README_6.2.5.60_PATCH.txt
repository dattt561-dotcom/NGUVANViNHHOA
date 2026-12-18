# PHYSICS HUB 6.2.5.60 — PATCH NOTES & INSTALLATION

Patch base: 6.2.5.59
Release: 6.2.5.60
Package type: overlay patch (not a standalone full source archive)

## Install
1. Back up the deployed 6.2.5.59 application.
2. Extract this archive at the existing web root, preserving folders.
3. Deploy the six production files listed below in the same release. Do not deploy only the parser file: `index.html` and `sw.js` contain the matching build version and MD5 fingerprints.
4. Purge/revalidate the host/CDN cache for `index.html` and `sw.js`, then open/reload the site once so the new updater code is loaded.
5. Verify the footer version and the always-visible update tab (`ĐÃ DÙNG BẢN MỚI NHẤT` or a retry status).

The first rollout from 6.2.5.59 requires at least one reload after deploying 6.2.5.60, because code that has not yet been loaded cannot display a new tab in an already-running old page. After this patch is loaded, future releases are probed automatically and a newer version displays a non-dismissible mandatory overlay. Active exam attempts defer the blocking overlay until submission.

## Production files to deploy (6)
- `index.html`
- `sw.js`
- `js/pages/12-teacher-assignments.js`
- `js/features/30-community.js`
- `js/features/41-login-sync-password.js`
- `js/features/45-platform-upgrade.js`

The `tools/` files are regression tests only; do not copy them into the public web root unless you keep a private source/test workspace.

## What changed
- DOCX split-run labels such as `a` + `⟦HVSTYLE:...⟧` + `)` and `A` + style marker + `.` are normalized only for label matching. The original fragments still flow to `hvExamStyles`, preserving color/underline metadata.
- The inline choice splitter accepts style/underline tokens between the label letter and punctuation and remains conservative around abbreviations and prose boundaries.
- Word-split `a)`/`b)` in a genuine essay section remains ESSAY; a true/false context still produces grouped TF statements and resolves inline `Đúng`/`Sai` markers.
- The update tab is created immediately, stays visible even when current/latest or network probe fails, resolves app root from the updater script (works under nested hosting routes), persists mandatory release version, and blocks old app when a newer release is detected.
- During a running exam, the tab moves to a safe bottom position and blocking/reload is deferred until submission.
- Build version and service-worker namespace are bumped to 6.2.5.60; all 69 local asset MD5 fingerprints are synchronized between HTML and Service Worker.

## No database migration
This patch is frontend/runtime only. No SQL migration or Supabase schema change is required.
