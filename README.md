#  PulsoTicket — Plataforma Dinámica de Venta de Entradas para Eventos Culturales

**Asignatura:** Interfaz de Usuario — Examen Final: Evolución, Dinamismo y Validación con Usuarios (Caso N° 5)  
**Estudiante:** Denis Mansilla  
**Carrera:** Tecnicatura Superior en Desarrollo de Software (CENT N° 35)  
**Año:** 2026  

---

##  1. Enlaces de Entrega

* **Proyecto en Figma (Lienzo, Sistema de Diseño Actualizado y Modales):** [Ver archivo en Figma](https://www.figma.com/design/tYRYfYinXc5Cvmzl6OJjka/Parcial-N%C2%B02---Interfaz-dde-Usuairo---pulsoticket?node-id=9-13157&t=kPvtSlMTHi0HW9kD-1)
* **Prototipo Interactivo en Figma:** [Ver archivo en Figma](https://www.figma.com/proto/tYRYfYinXc5Cvmzl6OJjka/Parcial-N%C2%B02---Interfaz-dde-Usuairo---pulsoticket?node-id=9-13157&t=K9hAISlBolhk7P4D-1&scaling=min-zoom&content-scaling=fixed&page-id=0%3A1&starting-point-node-id=9%3A13157)
* **Repositorio de GitHub:** [Ver en GitHub](https://github.com/deXsin/pulsoticket-parcial-ui)
* **Sitio Web Desplegado (GitHub Pages):** [Ver en GitHub Pages](https://dexsin.github.io/pulsoticket-parcial-ui/)

---

##  2. Arquitectura de Carpetas y Archivos (Evolución Examen Final)

El proyecto evolucionó de una maqueta estática a una **aplicación web dinámica del lado del cliente**, manteniendo **HTML5 semántico**, **CSS3 modular con Flexbox (`display: flex`)**, variables `:root`, unidades relativas (`rem`), **datos reales consumidos desde JSON (`./data/eventos.json`)**, **dinamismo completo con JavaScript (`./js/`)**, nuevo logotipo vectorial propio y persistencia de órdenes en `sessionStorage` y `localStorage`:

* `./index.html` — **Pantalla 01:** Inicio, cartelera de eventos renderizada desde JSON, buscador en tiempo real, filtros combinados y modal global **"Mis Entradas Digitales y Ayuda" (01B)**.
* `./data/eventos.json` — **Base de datos JSON:** Catálogo estructurado con 6 espectáculos culturales reales, recintos, reglas de acceso y sectores con precios y cupos disponibles.
* `./js/` — **Módulos JavaScript del lado del cliente:**
  * `./js/store.js` — Motor central de carga JSON (`fetch`), cálculo de tarifas (subtotal + 10% de cargo por servicio), persistencia en `sessionStorage`/`localStorage`, temporizador real de reserva (`10:00` → `00:00` con modal de expiración) y centro de usuario **"Mis Entradas / Ayuda"**.
  * `./js/index.js` — Renderizado dinámico de Hero Banner y tarjetas, buscador instantáneo por texto y filtros por categoría, ubicación y fecha.
  * `./js/detalle.js` — Carga dinámica de la ficha de cualquier evento seleccionado (`?id=...`).
  * `./js/sectores.js` — Mapa interactivo del recinto, selector de cantidades (`+`/`-`), visualización de cupo disponible por sector y cálculo de subtotal en vivo.
  * `./js/comprador.js` — Formulario con inputs editables y validación reactiva al escribir (estados en foco, error en rojo `#EF4444` y validado en verde `#10B981`).
  * `./js/pago.js` — Pestañas interactivas de medios de pago (Tarjeta, Mercado Pago, Transferencia), validación de tarjeta en vivo, selector de cuotas y emisión de orden.
  * `./js/confirmacion.js` — Comprobante dinámico de la orden confirmada (`#PT-2026-XXXX`).
  * `./js/ticket.js` — Pase digital con código QR, selector interactivo entre entradas emitidas (`Entrada 1 de N`) e impresión/descarga PDF (`window.print()`).
* `./html/` — **Vistas del flujo de compra:** `detalle.html`, `sectores.html`, `comprador.html`, `pago.html`, `confirmacion.html` y `ticket.html`.
* `./css/` — **Hojas de estilo modulares:** `style.css`, `index.css`, `detalle.css`, `sectores.css`, `comprador.css`, `pago.css`, `confirmacion.css` y `ticket.css`.
* `./Assets/` — Recursos gráficos optimizados, nuevo logotipo vectorial (`icon-logo.svg`) y `favicon.svg`.

---

##  3. Síntesis y Justificación de las Heurísticas de Jakob Nielsen

En el diseño de interfaz y experiencia de usuario de **PulsoTicket** se aplicaron de forma explícita las siguientes heurísticas de usabilidad de Jakob Nielsen:

### Heurística #1: Visibilidad del estado del sistema
El sistema mantiene informado al usuario en todo momento acerca de lo que está ocurriendo mediante retroalimentación visual inmediata y clara:
1. **Barra de progreso del Checkout (Stepper):** Presente en los pasos de compra (`1 Selección` → `2 Comprador` → `3 Pago` → `4 Entrada Digital`), diferenciando claramente las etapas ya completadas en color verde esmeralda (`#10B981` con ícono `✓`) de la etapa activa en color violeta (`#7C3AED`).
2. **Temporizador visual de reserva (`.timer-banner`):** En las pantallas de Datos del Comprador y Resumen de Pago se muestra un banner superior en color ámbar (`#F59E0B`) con el indicador `RESERVA ACTIVA`, notificando el tiempo restante para confirmar las ubicaciones antes de que se liberen.
3. **Estados de disponibilidad en cartelera y mapa:** Se diferencia visualmente entre eventos y sectores disponibles (`DISPONIBLE` en verde), sectores seleccionados por el usuario (`SELECCIONADO` con borde violeta y contador activo) y sectores sin cupo (`AGOTADO` / `SECTOR AGOTADO` en rojo oscuro y con interacción deshabilitada).

### Heurística #3: Control y libertad del usuario
El flujo de navegación fue construido como un circuito cerrado donde el usuario puede avanzar, retroceder, modificar su selección o cancelar la operación sin quedar atrapado en ningún punto:
1. **Navegación de retorno en cada paso:** Todas las pantallas incluyen controles explícitos para volver a la vista anterior (`← Volver a la Cartelera`, `← Volver al detalle`, `← Volver a Selección de Zonas`, `← Modificar datos del comprador`), además de enlaces directos en los pasos completados del Stepper y accesos rápidos (`Cambiar sector o cantidad` y `Editar datos del titular`) en la pantalla de pago.
2. **Deshacer selección de entradas (`sectores.html`):** El usuario puede revertir la elección de sus 2 entradas en Platea Preferencial utilizando el botón `-`, el botón secundario `"Limpiar selección"` o haciendo clic nuevamente sobre el sector en el mapa del recinto para volver al estado vacío (`sectores-vacio.html`).
3. **Salida de emergencia con confirmación (`pago.html`):** El botón `"Cancelar compra y liberar reserva"` despliega un cuadro de diálogo modal que previene cancelaciones accidentales y ofrece dos caminos claros: `"Seguir con mi compra"` (cerrando el modal sin perder el progreso) o `"Sí, cancelar reserva"` (liberando las entradas y regresando al inicio).

### Heurística #4: Consistencia y estándares
Se definió un sistema visual unificado en modo oscuro de alto contraste (`#0B0F19` como fondo principal y `#161F33` para superficies de tarjetas) que respeta las convenciones de plataformas modernas de ticketing:
1. **Diferenciación estricta entre Botones de Acción (CTA) y Badges Informativos:** Los botones interactivos mantienen relleno sólido (`#7C3AED`) o bordes de control con `border-radius: 0.8rem` y `cursor: pointer`, mientras que las etiquetas meramente informativas (`● RECITAL EN VIVO`, `APTO MAYORES DE 14 AÑOS`, `PAGO APROBADO`, `✓ Pase Digital Activo y Verificado`) utilizan forma de píldora (`border-radius: 99.9rem`), fondos traslúcidos y `cursor: default` para evitar que el usuario las confunda con botones cliqueables.
2. **Semántica consistente del color y la tipografía:** El color violeta (`#7C3AED`) se reserva para acciones primarias; el verde (`#10B981`) para confirmaciones y campos validados; el ámbar (`#F59E0B`) para avisos temporales; y el rojo (`#EF4444`) para errores y acciones destructivas. Asimismo, se utiliza la fuente monoespaciada *JetBrains Mono* de forma consistente en todos los precios, contadores, códigos de operación y metadatos técnicos del ticket.

### Heurísticas #5 y #9: Prevención de errores y ayuda para reconocer, diagnosticar y recuperarse de errores
El diseño anticipa posibles equivocaciones del usuario y guía su corrección sin frustración:
1. **Bloqueo preventivo ante selección vacía (`sectores-vacio.html`):** Cuando el usuario aún no ha elegido ubicaciones (`Subtotal $0 ARS`), el botón de avance permanece deshabilitado bajo la leyenda `"Selecciona al menos 1 entrada para continuar"`, impidiendo pasar al formulario sin entradas en el carrito.
2. **Validación clara en el formulario del titular (`comprador-error.html` → `comprador.html`):** Cuando se detecta un formato de correo electrónico incompleto (`usuario_correo_incompleto@`), el campo cambia su borde a rojo (`#EF4444`), mantiene deshabilitado el botón de continuar y explica exactamente el problema y cómo solucionarlo: `"⚠ Ingresa un correo electrónico válido (ej. nombre@dominio.com) para recibir tu código QR"`. Al hacer clic para corregirlo (`denis.mansilla@gmail.com`), el campo pasa a estado validado en verde (`#10B981`) y habilita el avance hacia el pago.

### Heurística #8: Diseño estético y minimalista
Cada pantalla muestra únicamente la información relevante para la decisión que el usuario debe tomar en ese momento:
1. **Reducción de carga cognitiva en el pago y comprobante:** Se eliminaron recuadros redundantes en los avisos de seguridad SSL y se organizaron los datos de la orden (`#PT-2026-8842`) en bloques escaneables de dos columnas.
2. **Diseño funcional del Pase Digital (`ticket.html`):** El ticket final prioriza los datos críticos para el momento de ingresar al anfiteatro (Fecha y hora de apertura de puertas, Puerta B, Sector Platea Preferencial, Fila 08 y Asiento 14) y presenta el código QR sobre un panel blanco limpio de alto contraste para garantizar una lectura inmediata en el molinete de acceso.

