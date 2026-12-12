# MobilyaPlan English Brand Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep the product name MobilyaPlan on the English marketing site while preserving technical furnituredraw host compatibility.

**Architecture:** Replace the language-dependent display brand in translations, SEO, logo, navbar, footer, blog portal, legacy Astro templates, and English profile title. Pin the invariant with server-rendered behavior tests and real before/after captures.

**Tech Stack:** Astro 5 static output, React 19 SSR, TypeScript, Node test runner with `tsx`.

**Spec:** `docs/superpowers/specs/2026-12-12-mobilyaplan-main-brand-fix-design.md`

## Global Constraints

- Product name is exactly `MobilyaPlan` in Turkish and English.
- Keep lowercase `furnituredraw.com` host routing and authentication compatibility.
- Do not change pricing, checkout, legal copy, or page design.
- Preserve the unrelated uncommitted `.gitignore` change and do not commit `dist/`.
- QA artifacts are git-excluded under `artifacts/fix-mobilyaplan-product-name/`.

## Tasks

### Task 1: Pin and implement the cross-locale product name

- [x] Add failing translation, SEO/JSON-LD, logo, and English app-shell tests.
- [x] Watch all four tests fail on `main`.
- [x] Replace retired display aliases in active and legacy copy; render one MobilyaPlan logo wordmark.
- [x] Watch all focused tests pass.
- [x] Verify 43 tests, typecheck, build, alias scan, and static Turkish/English HTML.
- [x] Commit `fix: keep MobilyaPlan branding on English pages`.

### Task 2: Capture QA evidence

- [x] Capture five before states from `main` commit `287456d`.
- [x] Capture five after states from the branch at identical URLs, states, and viewports.
- [x] Write `artifacts/fix-mobilyaplan-product-name/README.md`.
- [x] Verify ten screenshots and confirm no open PR exists to update.
- [x] Confirm artifacts remain git-excluded.

### Task 3: Release after approval

- [ ] Obtain explicit approval to push, open a PR, merge to `main`, and deploy.
- [ ] Confirm the production workflow succeeds.
- [ ] Verify `https://mobilyaplan.app/en` contains MobilyaPlan and no retired display alias.
