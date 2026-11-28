/**
 * PulsoTicket — Motor Central de Datos (JSON), Estado de Compra y Componentes Globales
 */
(function () {
    const CHECKOUT_KEY = 'pulsoticket_checkout_v1';
    const ORDERS_KEY = 'pulsoticket_orders_v1';

    // Detecta prefijo de ruta según si estamos en raíz (index.html) o en /html/
    const isSubfolder = window.location.pathname.includes('/html/');
    const BASE_PREFIX = isSubfolder ? '../' : './';

    function resolvePath(relPath) {
        if (!relPath) return '';
        const clean = relPath.replace(/^\.?\//, '');
        return BASE_PREFIX + clean;
    }

    function formatARS(num) {
        const n = Number(num) || 0;
        return '$' + n.toLocaleString('es-AR');
    }

    async function loadCatalogo() {
        const url = resolvePath('data/eventos.json');
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error('No se pudo cargar data/eventos.json');
        }
        return await response.json();
    }

    function getDefaultCheckout() {
        return {
            eventoId: 'duki-ameri-2026',
            cantidades: {
                'platea-preferencial': 2
            },
            reservaInicioMs: null,
            comprador: {
                nombre: '',
                dni: '',
                email: '',
                telefono: ''
            },
            pago: {
                metodo: 'tarjeta',
                numeroTarjeta: '',
                marcaTarjeta: 'VISA',
                titularTarjeta: '',
                vencimiento: '',
                cvv: '',
                cuotas: '1'
            }
        };
    }

    function getCheckout() {
        try {
            const raw = sessionStorage.getItem(CHECKOUT_KEY);
            if (!raw) return getDefaultCheckout();
            const parsed = JSON.parse(raw);
            return Object.assign(getDefaultCheckout(), parsed);
        } catch (e) {
            return getDefaultCheckout();
        }
    }

    function saveCheckout(partial) {
        const current = getCheckout();
        const updated = Object.assign({}, current, partial);
        try {
            sessionStorage.setItem(CHECKOUT_KEY, JSON.stringify(updated));
        } catch (e) {
            // Ignorar error de cuota
        }
        return updated;
    }

    function resetSelectionForEvent(eventoId, keepIfSame = true) {
        const current = getCheckout();
        if (keepIfSame && current.eventoId === eventoId && current.cantidades) {
            return current;
        }
        return saveCheckout({
            eventoId: eventoId,
            cantidades: {},
            reservaInicioMs: null
        });
    }

    function getOrders() {
        try {
            const raw = localStorage.getItem(ORDERS_KEY);
            if (!raw) return [];
            const list = JSON.parse(raw);
            return Array.isArray(list) ? list : [];
        } catch (e) {
            return [];
        }
    }

    function saveOrder(order) {
        const orders = getOrders();
        orders.unshift(order);
        try {
            localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
            sessionStorage.setItem('pulsoticket_last_order', JSON.stringify(order));
        } catch (e) {
            // Ignorar error
        }
        return order;
    }

    function getLastOrder() {
        const params = new URLSearchParams(window.location.search);
        const codigoParam = params.get('orden');
        const orders = getOrders();

        if (codigoParam) {
            const found = orders.find((o) => o.codigo === codigoParam);
            if (found) return found;
        }
        try {
            const sessionOrder = sessionStorage.getItem('pulsoticket_last_order');
            if (sessionOrder) return JSON.parse(sessionOrder);
        } catch (e) {
            // continuar
        }
        return orders[0] || null;
    }

    /**
     * Calcula el resumen financiero y de ubicaciones a partir del evento y las cantidades elegidas
     */
    function calculateSelectionSummary(evento, cantidadesMap, cargoPorcentaje = 0.10) {
        const items = [];
        let totalEntradas = 0;
        let subtotal = 0;

        if (evento && Array.isArray(evento.sectores)) {
            evento.sectores.forEach((sec) => {
                const qty = Number((cantidadesMap && cantidadesMap[sec.id]) || 0);
                if (qty > 0 && sec.disponible) {
                    const importe = qty * sec.precio;
                    totalEntradas += qty;
                    subtotal += importe;

                    const asientos = [];
                    for (let i = 0; i < qty; i++) {
                        asientos.push(sec.asientoBase + i);
                    }

                    items.push({
                        sector: sec,
                        cantidad: qty,
                        importe: importe,
                        fila: sec.fila,
                        asientos: asientos,
                        asientosTexto:
                            asientos.length === 1
                                ? `Fila ${sec.fila} · Asiento ${asientos[0]}`
                                : `Fila ${sec.fila} · Asientos ${asientos.join(' y ')}`
                    });
                }
            });
        }

        const cargoServicio = Math.round(subtotal * cargoPorcentaje);
        const total = subtotal + cargoServicio;

        return {
            items,
            totalEntradas,
            subtotal,
            cargoServicio,
            total
        };
    }

    /**
     * Inicializa el temporizador interactivo de reserva (.timer-banner)
     */
    function initReservationTimer(summary, evento) {
        const countdownEl = document.querySelector('.timer-countdown');
        const timerTextEl = document.querySelector('.timer-text');
        const timerBadgeEl = document.querySelector('.timer-badge');
        if (!countdownEl || !timerTextEl) return;

        const checkout = getCheckout();
        const durationSec = 600; // 10 minutos
        let startMs = checkout.reservaInicioMs;
        if (!startMs || Date.now() - startMs > durationSec * 1000) {
            startMs = Date.now();
            saveCheckout({ reservaInicioMs: startMs });
        }

        const sectorPrincipal =
            summary && summary.items.length > 0
                ? summary.items.map((i) => i.sector.nombre).join(' + ')
                : 'Platea Preferencial';
        const cantTexto =
            summary && summary.totalEntradas > 0
                ? `${summary.totalEntradas} ${summary.totalEntradas === 1 ? 'entrada' : 'entradas'}`
                : '2 entradas';

        let intervalId = null;

        function showExpiredModal() {
            let modal = document.querySelector('.global-tickets-modal');
            if (modal) modal.remove();

            const homeUrl = isSubfolder ? '../index.html' : './index.html';
            modal = document.createElement('div');
            modal.className = 'global-tickets-modal';
            modal.setAttribute('role', 'dialog');
            modal.setAttribute('aria-modal', 'true');
            modal.innerHTML = `
                <div class="global-modal-card">
                    <div class="global-modal-header">
                        <div>
                            <span class="global-modal-eyebrow" style="color: var(--state-warning);">TIEMPO DE RESERVA FINALIZADO</span>
                            <h2 class="global-modal-title">Tu tiempo de reserva ha expirado</h2>
                        </div>
                    </div>
                    <p style="font-size: 1.4rem; color: var(--text-muted); line-height: 1.6;">
                        Transcurrieron los <strong>10:00 minutos</strong> de reserva temporal para <strong>${cantTexto}</strong> en <strong>${sectorPrincipal}</strong>. Las ubicaciones fueron liberadas para otros compradores.
                    </p>
                    <div class="global-modal-footer">
                        <a href="${homeUrl}" class="btn btn-primary">Volver a la Cartelera Principal →</a>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }

        function renderTick() {
            const elapsed = Math.floor((Date.now() - startMs) / 1000);
            const remaining = durationSec - elapsed;
            if (remaining <= 0) {
                if (intervalId) clearInterval(intervalId);
                saveCheckout({ cantidades: {}, reservaInicioMs: null });
                timerTextEl.innerHTML = `El tiempo de reserva para tus <strong>${cantTexto}</strong> ha finalizado (<strong class="timer-countdown">00:00</strong>)`;
                if (timerBadgeEl) {
                    timerBadgeEl.textContent = 'RESERVA VENCIDA';
                }
                showExpiredModal();
                return;
            }
            const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
            const ss = String(remaining % 60).padStart(2, '0');
            timerTextEl.innerHTML = `Tus <strong>${cantTexto}</strong> en <strong>${sectorPrincipal}</strong> están reservadas por <strong class="timer-countdown">${mm}:${ss}</strong> minutos`;
            if (timerBadgeEl) {
                timerBadgeEl.textContent = remaining < 120 ? 'ÚLTIMOS MINUTOS' : 'RESERVA ACTIVA';
            }
        }

        renderTick();
        intervalId = setInterval(renderTick, 1000);
    }

    /**
     * Inicializa navegación global del Header y el modal "Mis Entradas / Ayuda"
     */
    function initGlobalHeader() {
        // 1. Mejorar wordmark manteniendo consistencia con el nuevo logo
        document.querySelectorAll('.brand-name').forEach((el) => {
            el.innerHTML = 'pulso<span class="brand-name-accent">ticket</span>';
        });

        // 2. Enlaces de categorías en la barra de navegación superior
        const navMap = {
            cartelera: 'todas',
            recitales: 'recital',
            teatro: 'teatro',
            conferencias: 'conferencia'
        };

        document.querySelectorAll('.main-nav .nav-list .nav-item').forEach((item) => {
            const linkOrSpan = item.querySelector('.nav-link');
            if (!linkOrSpan) return;
            const label = linkOrSpan.textContent.trim().toLowerCase();
            const catKey = navMap[label];
            if (!catKey) return;

            if (isSubfolder) {
                const a = document.createElement('a');
                a.className = linkOrSpan.className;
                a.textContent = linkOrSpan.textContent.trim();
                a.href = catKey === 'todas' ? '../index.html' : `../index.html?categoria=${catKey}#cartelera`;
                linkOrSpan.replaceWith(a);
            } else {
                const a = document.createElement('a');
                a.className = linkOrSpan.className;
                a.textContent = linkOrSpan.textContent.trim();
                a.href = '#cartelera';
                a.dataset.navCategoria = catKey;
                linkOrSpan.replaceWith(a);
            }
        });

        // 3. Botón "Mis Entradas / Ayuda" en el header
        const helpBtns = document.querySelectorAll('.main-nav .btn-secondary');
        helpBtns.forEach((btn) => {
            btn.setAttribute('role', 'button');
            btn.setAttribute('tabindex', '0');
            btn.style.cursor = 'pointer';
            btn.addEventListener('click', openMyTicketsModal);
            btn.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openMyTicketsModal();
                }
            });
        });

        // 4. Enlaces de Términos y Privacidad del footer
        document.querySelectorAll('.footer-link').forEach((link) => {
            const txt = link.textContent.trim().toLowerCase();
            if (txt.includes('términos') || txt.includes('privacidad') || txt.includes('soporte')) {
                link.style.cursor = 'pointer';
                link.addEventListener('click', (e) => {
                    if (link.getAttribute('href') && link.getAttribute('href').startsWith('mailto:')) return;
                    e.preventDefault();
                    openMyTicketsModal(txt.includes('términos') || txt.includes('privacidad') ? 'legal' : 'tickets');
                });
            }
        });
    }

    function openMyTicketsModal(initialTab = 'tickets') {
        let modal = document.querySelector('.global-tickets-modal');
        if (modal) modal.remove();

        const orders = getOrders();
        const ticketUrlBase = isSubfolder ? './ticket.html' : './html/ticket.html';

        const ordersHtml =
            orders.length === 0
                ? `<div class="my-tickets-empty">
                       <p class="my-tickets-empty-title">Aún no tienes entradas emitidas en este dispositivo</p>
                       <p class="my-tickets-empty-sub">Selecciona un espectáculo de la cartelera y completa tu compra para ver tus pases QR activos aquí.</p>
                   </div>`
                : orders
                      .map(
                          (o) => `
                   <article class="my-ticket-item">
                       <div class="my-ticket-info">
                           <span class="my-ticket-code">${o.codigo} · ${o.cantidadTotal} ${o.cantidadTotal === 1 ? 'ENTRADA' : 'ENTRADAS'}</span>
                           <h3 class="my-ticket-title">${o.eventoTitulo}</h3>
                           <p class="my-ticket-meta">${o.eventoFecha} · ${o.eventoRecinto}</p>
                           <p class="my-ticket-sector">${o.sectorResumen} (${o.ubicacionDetalle})</p>
                       </div>
                       <div class="my-ticket-actions">
                           <span class="my-ticket-price">${formatARS(o.total)} ARS</span>
                           <a href="${ticketUrlBase}?orden=${encodeURIComponent(o.codigo)}" class="btn btn-primary btn-sm-ticket">Ver QR →</a>
                       </div>
                   </article>`
                      )
                      .join('');

        modal = document.createElement('div');
        modal.className = 'global-tickets-modal';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.innerHTML = `
            <div class="global-modal-card">
                <div class="global-modal-header">
                    <div>
                        <span class="global-modal-eyebrow">CENTRO DE USUARIO PULSOTICKET</span>
                        <h2 class="global-modal-title">Mis Entradas Digitales y Ayuda</h2>
                    </div>
                    <button type="button" class="global-modal-close" aria-label="Cerrar ventana">✕</button>
                </div>

                <div class="global-modal-section">
                    <h3 class="global-modal-subtitle">Pases QR emitidos (${orders.length})</h3>
                    <div class="my-tickets-list">${ordersHtml}</div>
                </div>

                <hr class="card-divider" />

                <div class="global-modal-section">
                    <h3 class="global-modal-subtitle">Preguntas Frecuentes y Soporte</h3>
                    <ul class="help-faq-list">
                        <li><strong>¿Cómo ingreso al evento?</strong> Presenta el código QR desde tu celular junto con el DNI físico del titular en la puerta asignada.</li>
                        <li><strong>¿Puedo cancelar una reserva antes de pagar?</strong> Sí, durante los 10 minutos de reserva activa puedes liberar las ubicaciones sin cargo.</li>
                        <li><strong>Soporte directo y políticas:</strong> Atención 24/7 en <a href="mailto:ayuda@pulsoticket.com" class="help-mail-link">ayuda@pulsoticket.com</a> · Transacciones protegidas bajo estándar SSL.</li>
                    </ul>
                </div>

                <div class="global-modal-footer">
                    <button type="button" class="btn btn-secondary global-modal-close-btn">Cerrar</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        const close = () => modal.remove();
        modal.querySelector('.global-modal-close').addEventListener('click', close);
        modal.querySelector('.global-modal-close-btn').addEventListener('click', close);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) close();
        });
    }

    document.addEventListener('DOMContentLoaded', initGlobalHeader);

    window.PulsoStore = {
        loadCatalogo,
        resolvePath,
        formatARS,
        getCheckout,
        saveCheckout,
        resetSelectionForEvent,
        calculateSelectionSummary,
        initReservationTimer,
        getOrders,
        saveOrder,
        getLastOrder,
        openMyTicketsModal
    };
})();
