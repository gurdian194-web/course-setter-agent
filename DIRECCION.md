# Dirección: Northline Markets Academy — "The narrowing"

## Concepto
Un setter no vende: **filtra con honestidad**. De muchas conversaciones quedan pocas llamadas buenas. La interfaz es un **embudo que se angosta**, sobre un panel oceánico profundo (Miami de noche), en una página clara y fría. Cero promesas de ganancias: el "riesgo primero" es parte de la identidad visual (una franja de aviso siempre presente, tranquila, nunca escondida).

## Estilo con nombre
Fintech claro + datos como diseño, con un panel protagonista oscuro. Distinto de Collections (todo oscuro menta), Voice (grafito lima) y Vouch (claro neutro dorado).

- Lienzo `#F2F5FA`, tarjetas blancas, tinta `#0B1830`, secundario `#55657D`.
- Panel océano: `#0A1633 → #0F2452`, brillo aqua `#2EE6D6` y azul eléctrico `#4F6BFF`.
- Bandas: hot `#F43F5E`, warm `#F59E0B`, cold `#4C8DF6`.
- Fuentes: **Space Grotesk** 500–600 (titulares y cifras) + **Plus Jakarta Sans** (UI). Sin mayúsculas monoespaciadas.
- Radio 12px, píldoras (EN / ES como píldoras), botones 42px con hover/press.

## Partitura
| Sección | Recurso | Por qué |
|---|---|---|
| Hero del panel | **El embudo** (momento firma): 5 etapas centradas que se angostan (Leads → Qualified → Booked → Showed → Closed), cada una crece desde el centro en cascada, con contadores y % de conversión entre etapas; puntos de luz caen por el embudo | Es el trabajo del setter hecho forma |
| Lateral del hero | Medidor de no-show (arco) | El dato que un closer mira primero |
| Bandas y fuentes | Barras apiladas que se llenan; fuentes como filas con barra | Lectura rápida |
| Leads | Filas con avatar, píldora de idioma, banda y anillo de puntaje | Escaneo |
| Closer calendar | Tarjetas de cita con estado y botones de resultado grandes | Acción directa |
| Drawer del lead | Anillo de puntaje, ficha de calificación, transcripción con burbujas y marca de guardrail | Confianza y cumplimiento |
| Sitio público | Titular grande, proceso en 3 pasos, aviso de riesgo visible, chat flotante rediseñado | La academia se ve seria, no "gurú" |
| Base | Contadores, toasts, skeletons, bottom sheet móvil, `prefers-reduced-motion` | Caro y liviano |

## Referencias
- **Linear** (Nivel Linear): solo acabado.
- **Mercury / Ramp**: fintech clara con un panel protagonista oscuro.
- **Stripe**: números que cuentan y gráficos que se construyen.

## Reglas
Mismas rutas (`/api/dashboard`, `/api/outbox`, `/api/leads/:id`, `/api/appointments/:id/status`, `/api/jobs/run`, `/api/demo/reset`, `/api/webhooks/inbound`, `/api/chat/start`, `/api/chat/message`). `site.js` y `support.js` solo cambian la clase de las burbujas.
