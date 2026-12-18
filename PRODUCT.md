# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: React 18 + TypeScript + Vite + Tailwind CSS v4, bundled offline with `vite-plugin-singlefile` (Opsi A chosen by user: static offline web app running without internet or localhost server, structured with clean modular code).

## Users

- **Event Operator (Backstage / Control Desk):** Manages participant imports, prize sequence, event branding & percentage-based layout positioning, runs the live draw in coordination with the stage MC, handles forfeited/redrawn winners, and exports Excel reports.
- **Live Event Audience & MC (Main Stage Display):** Views the main screen across projectors, TVs, widescreens, laptops, tablets, or phones during live prize drawings (typically hundreds of participants, e.g., automotive/dealer events identified by `Nomor Rangka`).

## Product Purpose

An offline-first dual-window live lucky draw system ("Program Undian") separating backstage operator control from the public stage display. Success means zero-latency reliable control without internet or a local server, safe handling of live-stage edge cases (absent/forfeited winners vs technical redraws, duplicate import detection, safety guards against accidental resets), and an unmistakable, celebratory stage presentation that avoids generic "AI slop".

## Positioning

Runs 100% offline directly in the browser (`file://` or static bundle) with synchronized dual-window communication (`window.open` + `postMessage` + broadcast fallback), IndexedDB storage capable of holding high-resolution event backgrounds and prize imagery, and a responsive percentage-coordinate (`%`) stage layout editor.

## Operating Context

- Live stage ceremonies with hundreds of pre-registered participants imported from Excel (`Nomor Rangka`, `Nama`, `Nomor HP`).
- Dual-screen setup: Operator laptop screen controlling a secondary Main Display window projected onto a TV, projector, or widescreen monitor.
- High-pressure live moments requiring keyboard shortcuts (`Space` to start/stop), audio cues (drumroll & fanfare with mute toggle), typed confirmation guards (`HAPUS` / `RESET`) on destructive actions, and JSON backup/restore across machines.

## Capabilities and Constraints

- **Two distinct views:** Operator Console and Main Display (opened in a new window via "Buka Tampilan Utama").
- **Offline & Serverless:** Must function completely without internet connection or localhost server.
- **Menu Peserta:** Excel template download, Excel import (`Nomor Rangka`, `Nama`, `Nomor HP`) with validation & duplicate detection, single participant CRUD + search, and guarded Delete All.
- **Menu Hadiah:** CRUD for prize name, prize image, quantity, and draw sequence order. Multi-quantity prizes are drawn 1-by-1.
- **Draw Rules:** Each participant can win at most once per event. Lottery animation shuffles `Nomor Rangka` first, then reveals `Nama` and `Nomor Rangka` on the Main Display (phone numbers are omitted from Main Display and shown in full to the Operator and in Excel exports). Prize image and prize name are also shown on the Main Display.
- **Two Winner Reset Modes:** (1) *Hangus / Gugur* (forfeited — absent winner cannot win again and is logged in reports) and (2) *Ulangi* (returned to eligible pool).
- **Menu Event:** CRUD for events (name, JPG/JPEG/PNG background, logo) plus interactive drag-and-drop percentage-based (`%`) layout editor for Event Name, Event Logo, Prize Display, and Lottery Box, responsive across phone, tablet, laptop, TV, and widescreen.
- **Menu Report:** Draw recap table, Excel export, JSON backup/restore, and guarded Total Event Reset.

## Brand Commitments

- **Visual restraint with festive prestige:** Festive/celebratory on the Main Display without visual clutter ("meriah tetapi tidak terlalu ramai"), paired with a calm, high-clarity "Studio Control Room" aesthetic for the Operator Console. Strictly no "AI slop" (no generic purple-cyan neon gradients, glowy card soup, or gratuitous ornaments).

## Product Principles

1. **Backstage calm, onstage ceremony:** Keep the operator console quiet, legible, and mistake-proof while reserving motion and celebration for the stage display's reveal moments.
2. **Offline resilience first:** Every font, icon, sound effect, Excel parser, and cross-window message must work reliably with zero network or server dependency.
3. **Built for live-event reality:** Protect destructive actions behind explicit confirmation, distinguish absent-winner forfeits from technical redraws, and support instant JSON backup.
4. **Proportional responsiveness:** Store custom stage coordinates in percentages and scale fluidly so customized layouts remain intact across any screen ratio.
