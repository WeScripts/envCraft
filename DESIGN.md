---
name: envcraft-design-system
title: envCraft Design System
spec: awesome-design-md
version: 1.0.0
default_theme: light
theme_storage_key: envcraft_theme
layout: full-width
fonts:
  display: Plus Jakarta Sans
  sans: DM Sans
  mono: JetBrains Mono
---

# DESIGN.md — envCraft Design System

## 1. Visual Theme & Atmosphere

- **Mood & Aesthetic**: Minimalist, high-contrast, terminal-native developer configuration workspace. Crisp 1px zinc hairlines, tabular numeric alignment, and zero decorative gradients.
- **Default Theme**: **Light mode is the default** (`color-scheme: light`), with optional `.dark` mode toggled via the header or Command Palette (`Ctrl/Cmd+K`), persisted under `localStorage['envcraft_theme']`, and pre-applied synchronously in `index.html`.
- **Information Density**: Supports `comfortable` (default) and `compact` densities (`localStorage['envcraft_density_v1']`) with `.tabular-nums` for variable counts, sizes, and timestamps.

## 2. Color Palette & Typography

- **Light Mode**: `#fafafa` canvas, `#ffffff` elevated cards/header, `#f4f4f5` subtle fills, `#e4e4e7` 1px borders, `#18181b` primary ink.
- **Dark Mode (`.dark`)**: `#09090b` canvas, `#111114` elevated cards/header, `#18181b` subtle fills, `#27272a` 1px borders, `#f4f4f5` primary ink.
- **Semantic Accents**: `emerald` (valid/matched/comment), `amber` (warning/unsaved/secret), `red` (error/destructive), `zinc` (neutral).
- **Fonts**: `Plus Jakarta Sans` (headings/wordmark), `DM Sans` (UI/body), `JetBrains Mono` (keys, values, raw `.env`, shortcuts, counters).

## 3. Layout & Components

- **Full-Width Shell**: `<header>`, Path Bar, `<main>`, and `<footer>` span `100%` viewport width (`w-full px-4 sm:px-6`) with no `max-w-7xl` page cap.
- **Hash Routing**: Tabs sync with `#/editor`, `#/example`, `#/backups`, `#/raw`, and `#/ai`.
- **Shared UI Primitives (`src/components/ui/`)**: `Button`, `Badge`, `Card`, `Modal`, `ConfirmModal`, `CommandPalette`, `ErrorBoundary`, and `useDialogA11y`.
