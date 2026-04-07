
# Mobile Responsiveness Fixes

Two main issues to address: (1) Settings page tabs overlapping on mobile, and (2) Estimate editor headers not usable in portrait mode.

## Issue 1: Settings Screen Tab Overlap

The screenshot shows the TabsList with 9 tabs using `flex-wrap`, but on mobile the tab text overlaps with the "Invite New Team Member" heading because the tabs render in multiple rows with no clear visual separation, and the tab triggers have long labels that don't fit.

**Fix in `src/components/settings/SettingsScreen.tsx`**:
- On mobile, convert the TabsList to a horizontally scrollable strip instead of wrapping. Use `overflow-x-auto` with `flex-nowrap` on small screens so tabs scroll left/right instead of stacking and overlapping content
- Make tab triggers smaller on mobile: hide icon labels on `xs` screens (show icon-only), or use shorter labels
- Add `gap-1` and smaller padding on mobile triggers

## Issue 2: Extracta (JobEditor) Header Not Usable in Portrait

The header has the title input (60% width), status text, company selector, back button, and export dropdown all in a single `flex` row. On a phone in portrait this overflows.

**Fix in `src/components/job/JobEditor.tsx`**:
- Stack the header into two rows on mobile: title input on top (full width), action buttons below
- Use `flex-col md:flex-row` on the header
- Make the title input `w-full` on mobile, `w-[60%]` on desktop
- Wrap action buttons in a row that scrolls or wraps gracefully on small screens
- Hide status text on mobile (or show it below the buttons)

## Issue 3: QuoteStack (RetailProposalEditor) Header Same Problem

The header has back button, title input (`w-64` fixed), company selector (`w-[200px]`), Save button, and Export button all in one row.

**Fix in `src/components/retail/RetailProposalEditor.tsx`**:
- Stack into two rows on mobile: back + title on top, buttons below
- Title input should be `w-full` on mobile instead of fixed `w-64`
- On mobile, use icon-only buttons (hide "Save" and "Export PDF" text, keep icons)

---

## Technical Details

### File: `src/components/settings/SettingsScreen.tsx`
- Change TabsList className from `"mb-6 flex-wrap"` to `"mb-6 flex-nowrap overflow-x-auto max-w-full"`
- On mobile tab triggers: hide text labels, show only icons using responsive classes (`hidden sm:inline` on the label text)
- Add `whitespace-nowrap` and `min-w-fit` to each TabsTrigger so they don't shrink/wrap

### File: `src/components/job/JobEditor.tsx`
- Change header from `"flex justify-between items-center mb-6"` to `"flex flex-col md:flex-row md:justify-between md:items-center gap-3 mb-6"`
- Title Input: change `w-[60%]` to `w-full md:w-[60%]`
- Wrap action buttons div with `flex flex-wrap gap-2 items-center`
- Hide status text on mobile: add `hidden md:block`

### File: `src/components/retail/RetailProposalEditor.tsx`
- Change the inner flex container to stack on mobile: `flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3`
- Title input: change from fixed `w-64` to `w-full sm:w-64`
- Action buttons: wrap with `flex flex-wrap gap-2 items-center w-full sm:w-auto`
- On mobile, use shorter button text or icon-only for Save/Export using `hidden sm:inline` on button text spans
