---
name: genjutsu
description: Creative art direction, visual polish, and anti-AI-slop design audit pipeline. Finds and fixes weak points in visual hierarchy, spacing rhythm, and color contrast, providing concrete rationale for every adjustment.
---

# Genjutsu — Creative Direction & The Final Polish

Genjutsu is the finishing pass that elevates functional, technical code into an intentional, award-winning visual experience. It removes the generic "AI slop" look by rigorously auditing hierarchy, whitespace rhythm, and color contrast.

---

## 🥋 Core Trigger & Prompt Workflow

From the DOA animation & design kit:
```markdown
genjutsu skill'ini kullanarak son geçişi yap.
Hiyerarşi, boşluk ve kontrast açısından zayıf üç yeri
bul ve düzelt. Ne değiştirdiğini gerekçesiyle yaz.
```

When invoked with this prompt or during any final design pass:
1. **Locate the 3 weakest design areas**:
   - One in **Hierarchy** (unclear visual focal point, competing headlines, weak typography scale)
   - One in **Spacing / Rhythm** (crowded content, uneven section margins, awkward padding)
   - One in **Contrast / Readability** (subtle grey text failing WCAG AA, washed out button backgrounds, poor border visibility)
2. **Apply Direct Fixes**:
   - Rewrite/refactor the CSS and markup directly in the project.
   - Ground all new values in the project's design tokens (or `marka.md`).
3. **Document Rationale Clearly**:
   - Explain *what* was changed, *why* it was weak previously, and *how* the change improves the user experience.

---

## 🔍 The 3-Domain Audit Framework

### 1. Hierarchy (Görsel Hiyerarşi)
- **The Squint Test**: When squinting at the page, is the single most important call-to-action or value proposition immediately prominent?
- **Type Scale Ratio**: Avoid using only slight size variations (e.g. 18px headline with 16px body). Enforce bold scale contrast (e.g. 36px Display / 16px Body).
- **Secondary Weights**: Dim secondary metadata, timestamps, and utility badges using muted text opacity rather than smaller font sizes that strain readability.

### 2. Spacing & Rhythm (Boşluk & Ritim)
- **Macro Whitespace**: Double the space between major sections (e.g. 96px - 128px) so content has room to breathe.
- **Proximity Principle**: Related items (title + description) must be closer together than unrelated items (description + button group).
- **Consistent Internal Padding**: Card containers must have consistent inner padding (e.g. `p-6` or `p-8` throughout).

### 3. Contrast & Polish (Kontrast & Cila)
- **WCAG AA Compliance**: Ensure text-to-background contrast ratio is at least 4.5:1 for normal text and 3:1 for large display text.
- **Layering & Depth**: Replace flat grey backgrounds with subtle depth (e.g. `bg-zinc-950` base, `bg-zinc-900/60` card with `border-white/10` stroke and a soft diffusion drop-shadow).
- **Optical Micro-Adjustments**: Adjust button icon alignments, letter-spacing (`tracking-tight` on large headers, `tracking-wide` on small uppercase badges), and border sharpness.

---

## 📊 How Success is Measured (From DOA Guide)

Ask these three litmus questions after applying Genjutsu:
1. **Brand recognition**: Can someone guess which brand this belongs to just by the visual style?
2. **Systemic consistency**: Do two different pages look like they were born from the exact same design system?
3. **Objective intent**: Did you eliminate vague "make it look pretty" decisions in favor of intentional, tokenized rules?

If all three are YES, the visual system is solid and production-ready.
