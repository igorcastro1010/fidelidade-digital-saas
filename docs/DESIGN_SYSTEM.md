# Design System — Seloo

Identidade original inspirada em clareza editorial e acabamento de aplicativos financeiros modernos.

## Diretrizes
- **Mobile-first:** alvos de toque mínimos de 40–44px, barra inferior no celular e barra lateral no desktop.
- **Tema claro e escuro:** variáveis CSS semânticas em `src/app/globals.css` controladas por `next-themes`.
- **Paleta:** fundo neutro limpo (`#F8F8F7` claro / `#0B0B0D` escuro), superfícies elevadas com bordas sutis, cor de destaque âmbar/verde-esmeralda sóbria (sem gradientes neon).
- **Tipografia:** `Geist` (sans) com `tabular-nums` para contadores, datas, valores BRL e métricas; `Geist Mono` para códigos de resgate/QR.
- **Iconografia:** exclusivamente `lucide-react` (sem emojis como ícones de interface).
- **Microinterações:** animações leves com `motion` ao registrar selos e celebrar desbloqueio de recompensa, respeitando `prefers-reduced-motion`.

## Breakpoints validados
`320px`, `360px`, `375px`, `390px`, `430px`, `768px`, `1024px`, `1440px`.
