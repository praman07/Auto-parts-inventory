# Admin Panel UI & HTML Element Audit (Current Status)

> **Scope:** Admin Panel only (`src/app/dashboard/**` + shared layout components in `src/components/layouts/`).
> **Workspace:** `C:\Users\HomePC\orca\workspaces\SAAS\bramble`
> **Note:** Exact classes/dimensions below are taken directly from current source files. Line counts reflect the current codebase snapshot.

---

## 1. Admin Panel File Inventory

| Route | Source File | Lines | Notes |
| --- | --- | --- | --- |
| *(Shared Layout)* | `src/app/dashboard/layout.tsx` | 98 | Client shell; auth/business gate |
| *(Shared Chrome)* | `src/components/layouts/sidebar.tsx` | 141 | Desktop sidebar + mobile drawer content |
| *(Shared Chrome)* | `src/components/layouts/admin-header.tsx` | 116 | Sticky top header + `CommandPalette` |
| *(Shared Chrome)* | `src/components/layouts/admin-bottom-nav.tsx` | 126 | Mobile floating bottom tab bar |
| `/dashboard` | `src/app/dashboard/page.tsx` | 848 | Home KPIs, charts, recent sales |
| `/dashboard` (loading) | `src/app/dashboard/loading.tsx` | 67 | Route loading skeleton |
| `/dashboard/inventory` | `src/app/dashboard/inventory/page.tsx` | 1045 | Catalog, filters, master-detail |
| `/dashboard/inventory/new` | `src/app/dashboard/inventory/new/page.tsx` | 391 | Add new product form |
| `/dashboard/inventory` (loading) | `src/app/dashboard/inventory/loading.tsx` | 37 | Inventory loading skeleton |
| *(Inventory Sub)* | `src/app/dashboard/inventory/columns.tsx` | 166 | Table column definitions |
| *(Inventory Sub)* | `src/app/dashboard/inventory/data-table.tsx` | 189 | `@tanstack/react-table` wrapper |
| *(Inventory Sub)* | `src/app/dashboard/inventory/product-sheet.tsx` | 1084 | Create/edit product drawer |
| *(Inventory Sub)* | `src/app/dashboard/inventory/restock-sheet.tsx` | 584 | PO generation / PDF export sheet |
| *(Inventory Sub)* | `src/app/dashboard/inventory/stock-arrival-sheet.tsx` | 541 | Stock arrival receiving sheet |
| `/dashboard/sale` | `src/app/dashboard/sale/page.tsx` | 657 | POS / Quick Sale workspace |
| `/dashboard/orders` | `src/app/dashboard/orders/page.tsx` | 106 | Sales history list |
| `/dashboard/orders/[id]` | `src/app/dashboard/orders/[id]/page.tsx` | — | Order detail route |
| `/dashboard/orders/requests` | `src/app/dashboard/orders/requests/page.tsx` | 178 | Customer product requests |
| `/dashboard/stock` | `src/app/dashboard/stock/page.tsx` | 132 | Stock movements ledger |
| `/dashboard/suppliers` | `src/app/dashboard/suppliers/page.tsx` | 121 | Supplier directory |
| `/dashboard/suppliers` (loading) | `src/app/dashboard/suppliers/loading.tsx` | 31 | Suppliers loading skeleton |
| *(Suppliers Sub)* | `src/app/dashboard/suppliers/supplier-sheet.tsx` | 272 | Create/edit supplier sheet |
| `/dashboard/customers` | `src/app/dashboard/customers/page.tsx` | 262 | Customer directory |
| `/dashboard/appointments` | `src/app/dashboard/appointments/page.tsx` | 177 | Workshop bookings |
| `/dashboard/reports` | `src/app/dashboard/reports/page.tsx` | 115 | Analytics & reports |
| `/dashboard/reports` (loading) | `src/app/dashboard/reports/loading.tsx` | 37 | Reports loading skeleton |
| `/dashboard/settings` | `src/app/dashboard/settings/page.tsx` | 122 | Business & GST settings |
| `/dashboard/profile` | `src/app/dashboard/profile/page.tsx` | 51 | Account profile |
| `/dashboard/login` | `src/app/dashboard/login/page.tsx` | 110 | Admin sign-in |
| `/dashboard/onboarding` | `src/app/dashboard/onboarding/page.tsx` | 110 | First-time business setup |
| `/dashboard/gate` | `src/app/dashboard/gate/page.tsx` | 12 | Gate redirect/wrapper |

---

## 2. Shared Layout Shell (`src/app/dashboard/layout.tsx`)

| Element | Placement | Dimensions & Styling | Current Look / Behavior |
| --- | --- | --- | --- |
| Outer wrapper `div` | Viewport root | `flex h-screen overflow-hidden bg-[#ffffff] text-[#202020]` | Full-viewport flex row; **uses `h-screen` (`100vh`) instead of `h-dvh`** |
| Auth/loading gate `div` | Replaces shell when `loading \|\| !user \|\| businesses.length === 0` | `min-h-screen bg-[#ffffff]` | Blank white screen with no skeleton |
| Suspended business card | Centered full viewport | `taste-card max-w-md space-y-2 p-6` | Shows `<h2>` `17px` + `<p>` `13.5px` |
| Desktop `Sidebar` | Leading edge, `md+` | `hidden shrink-0 md:flex w-56` (`224px` wide) | Fixed-width vertical rail |
| Mobile `Sheet` drawer | Slides from `left` on `< md` | `w-56 border-black/[0.08] bg-[#ffffff] p-0` | Reuses `<Sidebar className="flex h-full w-full" />` |
| Main column `div` | Trailing flex child | `flex min-w-0 flex-1 flex-col overflow-hidden bg-[#ffffff]` | Properly has `min-w-0` |
| `main` scroll region | Below `AdminHeader` | `flex-1 overflow-y-auto px-4 py-6 pb-28 md:px-8 md:py-8 md:pb-10` | `pb-28` (`112px`) clears mobile floating nav; **missing `scroll-pt-12` for sticky header** |
| Inner container `div` | Centered inside `main` | `mx-auto max-w-6xl` (`1152px` max width) | Renders `DashboardInstallBanner` + `{children}` |

---

## 3. Desktop Sidebar (`src/components/layouts/sidebar.tsx`)

| Element | Placement | Dimensions & Styling | Current Look / Behavior |
| --- | --- | --- | --- |
| `<aside>` | Leading edge of shell | `relative z-30 flex w-56 flex-col border-r border-black/[0.08] bg-[#ffffff] text-[#202020]` | `224px` wide, white surface, physical `border-r` (not `border-e`) |
| Brand header `div` | Top of sidebar | `flex h-12 shrink-0 items-center justify-between border-b border-black/[0.08] px-4` | `48px` tall, matches header height |
| Brand `<Link>` | Leading in brand header | `group flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em] text-[#202020]` | Logo + truncated business name; **missing `min-w-0` on `<Link>`** |
| Logo box `span` + `<Image>` | Inside brand link | Box `h-6 w-6 shrink-0 rounded-[6px] bg-[#f7f7f7]`; image `20×20px` (`h-5 w-5 object-cover`) | Subtle hover rotate/scale |
| `TasteGoldBadge` | Trailing in brand header | Badge for `"Active workspace"` | Compact status badge |
| `<nav>` list | Middle scrollable area | `h-full overflow-y-auto px-2.5 py-3 pb-10` | `ul.space-y-0.5` |
| Nav `<Link>` items | Inside `<li>` | `flex items-center gap-2.5 overflow-hidden whitespace-nowrap rounded-[0.625rem] px-3 py-1.5 text-[12.5px] font-medium` | Uses Framer Motion `layoutId="sidebar-nav-glider"` spring pill for active state |

---

## 4. Top Header (`src/components/layouts/admin-header.tsx`)

| Element | Placement | Dimensions & Styling | Current Look / Behavior |
| --- | --- | --- | --- |
| `<header>` | Sticky top of main column | `sticky top-0 z-30 flex h-12 shrink-0 items-center justify-between border-b border-black/[0.08] bg-white/82 px-4 backdrop-blur-[10px] md:px-6` | `48px` tall, frosted white translucent bar |
| Mobile menu `<button>` | Leading, `< md` only | `rounded-[0.625rem] p-1.5 md:hidden`; `Menu` icon `16×16px` (`h-4 w-4`) | Has `aria-label="Open navigation"` |
| Page title `<span>` | Leading after menu button | `text-[14px] font-semibold tracking-[-0.015em] text-[#202020]` | Dynamic from `pageTitles[pathname]` |
| Divider `<span>` | Desktop only (`md+`) | `hidden h-3.5 w-px bg-black/[0.08] md:block` | `14px` vertical hairline |
| Search pill `<button>` | Desktop only (`md+`) | `hidden w-48 hover:w-60 rounded-full bg-[#f7f7f7] py-1 pl-3 pr-2 text-[12px]` | Opens `CommandPalette`; contains `Search` icon (`14px`) + `Ctrl K` `<kbd>` (`10px`) |
| `SyncStatusBadge` | Trailing group | `h-7 px-2 rounded-md border text-[10px]` | Offline/Sync/Conflict status button |
| Business switcher `<select>` | Trailing group | `h-7 max-w-[148px] rounded-[0.625rem] border bg-[#f7f7f7] px-2.5 text-[12px] font-medium` | Native select; `aria-label="Active business"` |
| Storefront `<Link>` | Trailing group | `grid h-7 w-7 rounded-full border bg-white`; `Home` icon `14×14px` | `28×28px` circular icon button with `title="Visit Storefront"` |
| `Quick Sale` `<button>` | Trailing, `sm+` | `taste-btn-primary hidden min-h-[28px] px-2.5 py-1 text-[12px] font-medium sm:inline-flex` | Primary CTA; `Plus` icon `14×14px` |

---

## 5. Mobile Bottom Nav (`src/components/layouts/admin-bottom-nav.tsx`)

| Element | Placement | Dimensions & Styling | Current Look / Behavior |
| --- | --- | --- | --- |
| `<nav>` | Fixed bottom, `< md` only | `fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] z-[100] mx-auto max-w-md md:hidden` | Floating pill bar respecting safe-area inset |
| Inner grid `div` | Inside `<nav>` | `grid grid-cols-5 items-center gap-1 rounded-full border border-black/[0.08] bg-white/88 p-1.5 backdrop-blur-[12px]` | 5 equal columns: `Home`, `Items`, `Sale`, `Restock`, `Stock In` |
| Tab `<Link>` items | Inside 5-col grid | `flex flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1.5 text-center` | **Issue:** triggers `handleNavigate` on BOTH `onPointerDown` and `onClick` (accidental taps while scrolling) |

---

## 6. Key Current Layout/UX Gaps to Address Next

1. **Blank auth gate** in `src/app/dashboard/layout.tsx` (`min-h-screen bg-[#ffffff]`) — should show a lightweight shell skeleton instead.
2. **`h-screen` instead of `h-dvh`** in `src/app/dashboard/layout.tsx` — mobile toolbar/keyboard can clip bottom actions.
3. **Missing `scroll-pt-12`** on `<main>` under the `h-12` sticky header.
4. **Missing `min-w-0`** on the sidebar brand `<Link>` wrapping `truncate`.
5. **Physical `border-r`** in `sidebar.tsx` instead of logical `border-e`.
6. **`onPointerDown` navigation** in `admin-bottom-nav.tsx` + `Restock`/`Stock In` taking top-level bottom tab slots instead of `Orders`/`More`.
7. **Hit-area size**: several header icon/utility buttons (`h-7 w-7` = `28×28px`) are compact for mobile touch (`< 44×44px`).
8. **Page-level deep audit**: To expand Sections 6+ with every individual element inside the largest pages (`inventory/page.tsx` 1045L, `page.tsx` 848L, `sale/page.tsx` 657L, `product-sheet.tsx` 1084L), tell me which page you want itemized next.
