# Reorganize the TXC code section

## Goal
Replace the scattered Spec, Patch, Canary, Difficulty, and Versions navigation with one clear **Code** section organized by release and upgrade.

## Changes
- Create `/code` as the main development page.
  - Lead with the current release, **v0.25.2**, and its status.
  - Show **v0.26.0** as the next coordinated release.
  - Add focused tiles for **Send To Many**, **Smoother Difficulty**, and **Checkpoint Security**.
  - Keep the older release timeline below, so version history remains available without a separate top-level destination.
- Move the complete current `/patch` build guide to `/code/send-to-many`.
  - Fold the useful `/backport` explanation and technical-spec link into this page so “backport” no longer appears as a separate concept in navigation.
  - Keep the canary documentation linked from the guide, but remove Canary from the main navigation.
- Move the difficulty work to `/code/difficulty` and update all internal links.
- Add `/code/checkpoint-security` explaining:
  - why a higher-work private chain can trigger a reorganization,
  - why invalid reward blocks still cannot steal pool rewards,
  - why rebuilding the entire chain is impractical while recent-history attacks are the realistic concern,
  - how hard-coded checkpoints would limit deep rewrites in a future release.
- Simplify the top navigation to **Code**, **Monitor**, and **Node setup**, while retaining the external build docs and repository links.
- Update homepage and footer links to the new structure.
- Preserve old public URLs with redirects:
  - `/patch` and `/backport` → `/code/send-to-many`
  - `/difficulty` → `/code/difficulty`
  - `/versions` → `/code`
  - `/canary` remains available directly, but is no longer in the top navigation.

## Technical details
- Use TanStack file routes matching `/code`, `/code/send-to-many`, `/code/difficulty`, and `/code/checkpoint-security`.
- Give every new content page distinct title, description, Open Graph, and Twitter metadata.
- Keep the existing dark workshop design and reusable page patterns.
- Verify the new navigation and redirects on desktop and mobile, then check the preview for build and runtime errors.
