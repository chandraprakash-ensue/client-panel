# Voice Platform design system

Voice Platform is a desktop-first operations workspace. **The Voice Platform app shell (`/`, agents, call logs, etc.) is light-only for v1** — global dark theme tokens exist for other surfaces but are not applied on VP routes (`App` forces light on the document root). The Make demo starts as
the super admin; use **Profile → View tenant workspace** to inspect a tenant workspace.
These are preview roles, not security roles. Changes to accounts, plans, agents,
and calls are in memory and reset on reload; the selected role is remembered for
the browser tab.

| Token | Value | Use |
| --- | --- | --- |
| Canvas | `#f4f6f8` | Standard page background |
| Surface | `#ffffff` | Sidebar, tables, cards, dialogs |
| Edge | `#cbd5e1`, `#e0e6eb` | Input edges, panel dividers |
| Ink | `#1f2933` | Headings, body, primary actions |
| Secondary ink | `#526371` | Copy, metadata, table headings |
| Voice accent | `#e4f0ec` / `#214c41` | Selected navigation, positive emphasis |
| Danger | `#a32732` / `#efc4c4` | Destructive outlines and text |
| Type | Outfit | 14px standard copy; 12px compact badges; 32–38px page titles |

Use a single page introduction, then group related widgets in white 12px-radius
panels. Use navy filled buttons for primary actions, outlines for secondary
actions, and red outlines plus a confirmation for destructive actions. Status
badges always include a text label. Use named, keyboard-focusable controls at
least 44px tall, and trap and restore focus in modal drawers and dialogs.

Standard pages use a bounded content width, and studio pages use the available
height and width. At narrower widths, the sidebar becomes an overlay, tables
scroll within their panels, and the agent assistant opens from a floating
button as a drawer. Keep headings and controls outside the table scroll region.

Empty states explain what is missing and what can be done next. Validation and
playback errors appear inline; loading copy is reserved for work in progress
such as reading a CSV or preparing sample playback. Demo calls do not dial
numbers, playback uses a synthetic sample, and translation, agent tests, and AI
assistance explicitly show their disconnected states.
