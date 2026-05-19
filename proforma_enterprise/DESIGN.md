# Design System Specification: The Precision Ledger

## 1. Overview & Creative North Star
Enterprise-grade software often falls into the trap of "utilitarian clutter." For a complex invoice generation tool, our objective is to pivot away from the standard industrial grid and toward a **"High-End Editorial"** experience.

**Creative North Star: The Sovereign Architect**
This design system treats financial data with the same reverence as a premium editorial magazine. We replace rigid, claustrophobic borders with **intentional asymmetry** and **tonal depth**. The interface should feel like a series of sophisticated, layered workspaces that guide the user through complex workflows without overwhelming them. By leveraging breathing room and a refined red-to-gray palette, we transform a mundane task into a high-utility, premium experience.

---

## 2. Colors & Surface Philosophy
The palette is a sophisticated blend of vibrant reds and slate grays, designed to reduce eye strain during prolonged financial auditing.

### Surface Hierarchy & The "No-Line" Rule
To achieve a premium feel, **1px solid borders for sectioning are strictly prohibited.** We define boundaries through background shifts and tonal nesting.
- **The Base:** Use `background` (#f8f9fa) for the main canvas.
- **The Workspace:** Use `surface_container_low` (#f1f4f6) for major grouping areas (e.g., the primary invoice form container).
- **The Focus Card:** Place a `surface_container_lowest` (#ffffff) card inside a "low" container to create a soft, natural lift.
- **Nesting:** When an element requires further containment (like a line-item row), use `surface_container` (#eaeff1) to create depth through color, not lines.

### Glass & Gradient Signature
- **Floating Elements:** Modals and tooltips must use `surface_container_lowest` at 80% opacity with a `24px` backdrop blur (Glassmorphism).
- **CTA Soul:** Main Action Buttons should utilize a subtle linear gradient from `primary` (#ff5c5c) to a slightly darker red (e.g., `#e65252`) at a 135-degree angle. This provides a "custom-molded" look that flat colors cannot replicate.

---

## 3. Typography: The Editorial Scale
We use two distinct typefaces to balance authoritative headers with high-density data legibility.

- **Display & Headlines (Manrope):** A geometric sans-serif used for page titles and section headers. Its wide stance conveys modern stability.
    - *Example:* Use `headline-sm` (24px) for major sections like "Supplier Details" or "Item Details."
- **Body & Labels (Inter):** A highly legible font designed for screen clarity.
    - *Utility:* Use `body-sm` (12px) for table data and `label-md` (12px) for form captions. 
    - *Hierarchy:* High-contrast color usage (e.g., `on_surface` for values vs. `on_surface_variant` for labels) is mandatory to help users scan dense invoice tables quickly.

---

## 4. Elevation & Depth
Depth is achieved through **Tonal Layering** and physics-based shadows rather than structural boxes.

- **Ambient Shadows:** For elements that truly float (like a "Select Buyer" dropdown), use a shadow with a 32px blur, 0px offset, and 6% opacity of `on_secondary_container`. It should feel like a soft glow of light, not a "drop" shadow.
- **The "Ghost Border" Fallback:** If accessibility requires a visual separator (e.g., high-contrast mode), use a Ghost Border: `outline_variant` (#abb3b7) at **15% opacity**.
- **The Layering Principle:** 
    1. Page Base: `surface`
    2. Section Wrapper: `surface_container_low`
    3. Content Card: `surface_container_lowest` (White)
    4. Data Input: `surface_container_high` (on hover)

---

## 5. Components

### Input Fields & Forms
- **Structure:** Forbid the use of "underline-only" inputs. Use a filled container style with `surface_container_high` and a `rounded-md` (6px) corner. 
- **States:** On focus, the container should transition to `surface_container_lowest` with a 1px "Ghost Border" of `primary` (#ff5c5c).
- **Labels:** Floating labels are discouraged for complex forms. Use `label-md` typography positioned above the field for maximum scan-ability.

### Data Tables (The Invoice Grid)
- **Grid Layout:** Forbid vertical and horizontal divider lines.
- **Alternating Rows:** Use a subtle shift from `surface_container_lowest` to `surface_container_low` for zebra-striping.
- **Totaling Section:** The final amount should be housed in a `primary_container` (using a light tint of primary, e.g., `#ffebe8`) to draw the eye immediately, using `title-lg` typography.

### Buttons
- **Primary:** Gradient-filled (Primary to Primary-Dim), `on_primary` text, `rounded-lg` (8px).
- **Secondary:** `surface_container_high` background with `on_secondary_container` text. No border.
- **Action Chips:** For "Add Item" or "Select Buyer," use `secondary_container` with a `full` (pill) radius to distinguish them from primary form submissions.

### Checkboxes & Radios
- **Active State:** Use `tertiary` (#7C3AED) for selected states. This subtle shift from the primary red provides a "premium-tier" accent color that breaks the monotony of the red-heavy UI.

---

## 6. Do's and Don'ts

### Do
- **Do** use `surface_container_highest` for "Active" or "Selected" states in navigation sidebars.
- **Do** maximize white space between the "Supplier Details" and "Buyer Details" cards to prevent cognitive overload.
- **Do** use `on_surface_variant` for secondary metadata (e.g., HSN codes or Tax Types) to keep the primary `on_surface` values legible.

### Don't
- **Don't** use 100% black (#000000) for text. Always use `on_surface` (#2b3437) to maintain the refined, low-contrast aesthetic.
- **Don't** use "Alert Red" for everything. Reserve `error` (#9e3f4e) only for critical validation failures; use `secondary` for "optional" empty states.
- **Don't** stack more than three levels of surface nesting. If the UI feels "heavy," increase the margin (Spacing Scale) rather than adding another layer.

---
*Director's Note: This design system is about the restraint of the hand. Let the background colors do the heavy lifting, and let the typography provide the authority. Professionalism is not found in more lines, but in more clarity.*