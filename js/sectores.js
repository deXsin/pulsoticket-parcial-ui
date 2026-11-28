/**
 * PulsoTicket — Pantalla 03 (sectores.html / sectores-vacio.html):
 * Mapa Interactivo del Recinto y Calculadora Dinámica de Tarifas y Entradas
 */
document.addEventListener('DOMContentLoaded', async () => {
    let catalogo = null;
    try {
        catalogo = await window.PulsoStore.loadCatalogo();
    } catch (err) {
        console.error('Error cargando JSON en sectores:', err);
        return;
    }

    const eventos = catalogo.eventos || [];
    const maxEntradas = catalogo.maxEntradasPorCompra || 6;
    const cargoPorcentaje = catalogo.cargoServicioPorcentaje || 0.10;

    const params = new URLSearchParams(window.location.search);
    const idParam = params.get('id');
    const isVacioPage = window.location.pathname.includes('sectores-vacio.html') || params.get('vacio') === '1';

    let checkout = window.PulsoStore.getCheckout();
    const targetId = idParam || checkout.eventoId || 'duki-ameri-2026';
    const evento = eventos.find((e) => e.id === targetId) || eventos[0];
    if (!evento) return;

    // Si cambió de evento o entró explícitamente a la vista vacía, ajustar cantidades
    if (checkout.eventoId !== evento.id) {
        checkout = window.PulsoStore.saveCheckout({
            eventoId: evento.id,
            cantidades: {},
            reservaInicioMs: Date.now()
        });
    } else if (isVacioPage) {
        checkout = window.PulsoStore.saveCheckout({
            eventoId: evento.id,
            cantidades: {}
        });
    }

    // Asegurar que las claves de cantidades correspondan a sectores reales del evento
    const cantidades = Object.assign({}, checkout.cantidades || {});
    const validIds = new Set(evento.sectores.map((s) => s.id));
    Object.keys(cantidades).forEach((k) => {
        if (!validIds.has(k)) delete cantidades[k];
    });

    // Referencias del DOM
    const backLink = document.querySelector('.breadcrumb-link');
    const stepEyebrow = document.querySelector('.step-eyebrow');
    const venueTitle = document.querySelector('.venue-map-title');
    const stagePlan = document.querySelector('.venue-stage-plan');
    const sectorRowsList = document.querySelector('.sector-rows-list');
    const summaryCard = document.querySelector('.summary-card');

    if (backLink) {
        backLink.href = `./detalle.html?id=${encodeURIComponent(evento.id)}`;
    }
    if (stepEyebrow) {
        stepEyebrow.textContent = evento.eyebrowSectores;
    }
    if (venueTitle) {
        venueTitle.textContent = evento.recinto;
    }

    function getTotalUnits() {
        return Object.values(cantidades).reduce((acc, n) => acc + (Number(n) || 0), 0);
    }

    function updateSectorQty(sectorId, delta, toggleIfMap = false) {
        const sector = evento.sectores.find((s) => s.id === sectorId);
        if (!sector || !sector.disponible) return;

        const currentQty = Number(cantidades[sectorId] || 0);
        const totalUnits = getTotalUnits();

        let nextQty = currentQty;
        if (toggleIfMap) {
            // Al hacer clic en el bloque del mapa: si está en 0 suma 1 (o 2 si no hay nada), si ya tiene entradas suma 1 o cicla a 0
            if (currentQty === 0 && totalUnits < maxEntradas) {
                nextQty = 1;
            } else if (currentQty > 0 && totalUnits < maxEntradas && currentQty < 4) {
                nextQty = currentQty + 1;
            } else {
                nextQty = 0;
            }
        } else {
            nextQty = currentQty + delta;
        }

        if (nextQty < 0) nextQty = 0;
        if (delta > 0 && totalUnits >= maxEntradas && !toggleIfMap) {
            return;
        }
        if (nextQty > sector.cupo) {
            nextQty = sector.cupo;
        }

        if (nextQty === 0) {
            delete cantidades[sectorId];
        } else {
            cantidades[sectorId] = nextQty;
        }

        window.PulsoStore.saveCheckout({
            eventoId: evento.id,
            cantidades: Object.assign({}, cantidades),
            reservaInicioMs: Date.now()
        });

        renderAll();
    }

    function clearAllSelections() {
        Object.keys(cantidades).forEach((k) => delete cantidades[k]);
        window.PulsoStore.saveCheckout({
            eventoId: evento.id,
            cantidades: {}
        });
        renderAll();
    }

    function renderVenueMap() {
        if (!stagePlan) return;

        const zonesHtml = evento.sectores
            .map((sec) => {
                const qty = Number(cantidades[sec.id] || 0);
                if (!sec.disponible) {
                    return `
                        <div class="zone-block zone-palco-soldout" aria-disabled="true">
                            <span class="zone-text-soldout">${sec.nombreMapa}</span>
                        </div>
                    `;
                }

                const isCyan = sec.color === 'cyan';
                const baseClass = isCyan ? 'zone-campo' : 'zone-platea';
                const selectedClass = qty > 0 ? 'zone-platea-selected' : '';
                const textClass = isCyan ? 'zone-text-dark' : 'zone-text-light';
                const countBadge =
                    qty > 0
                        ? `<span class="${textClass} zone-selected-count">✓ ${qty} ${qty === 1 ? 'ENTRADA' : 'ENTRADAS'}</span>`
                        : '';

                return `
                    <button type="button" class="zone-block ${baseClass} ${selectedClass} zone-interactive-btn" data-map-sector="${sec.id}" aria-label="Seleccionar en mapa ${sec.nombre}">
                        <span class="${textClass}">${sec.nombre.toUpperCase()}</span>
                        ${countBadge}
                    </button>
                `;
            })
            .join('');

        stagePlan.innerHTML = `
            <div class="stage-box">
                <span class="stage-label">ESCENARIO PRINCIPAL</span>
            </div>
            ${zonesHtml}
        `;

        stagePlan.querySelectorAll('[data-map-sector]').forEach((btn) => {
            btn.addEventListener('click', () => {
                updateSectorQty(btn.getAttribute('data-map-sector'), 1, true);
            });
        });
    }

    function renderSectorRows() {
        if (!sectorRowsList) return;
        const totalUnits = getTotalUnits();

        sectorRowsList.innerHTML = evento.sectores
            .map((sec) => {
                const qty = Number(cantidades[sec.id] || 0);
                const barClass = `sector-bar-${sec.color || 'violet'}`;

                if (!sec.disponible) {
                    return `
                        <article class="sector-row sector-row-soldout">
                            <span class="sector-bar ${barClass}"></span>
                            <div class="sector-info">
                                <h3 class="sector-row-title">${sec.nombre}</h3>
                                <span class="sector-row-type">${sec.tipo}</span>
                                <span class="sector-row-price">${window.PulsoStore.formatARS(sec.precio)} c/u</span>
                            </div>
                            <span class="status-pill status-pill-soldout">SECTOR AGOTADO</span>
                        </article>
                    `;
                }

                const isSelected = qty > 0;
                const rowClass = isSelected
                    ? 'sector-row-selected'
                    : sec.color === 'cyan'
                    ? 'sector-row-campo'
                    : 'sector-row-platea';
                const pillClass = isSelected ? 'status-pill-selected' : 'status-pill-available';
                const pillText = isSelected ? 'Seleccionado' : 'Disponible';
                const minusMuted = qty === 0 ? 'qty-btn-muted' : '';
                const plusMuted = totalUnits >= maxEntradas ? 'qty-btn-muted' : '';

                return `
                    <article class="sector-row ${rowClass}">
                        <span class="sector-bar ${barClass}"></span>
                        <div class="sector-info sector-info-link" data-row-sector="${sec.id}">
                            <h3 class="sector-row-title">${sec.nombre}</h3>
                            <span class="sector-row-type">${sec.tipo} · ${sec.cupo} disponibles</span>
                            <span class="sector-row-price">${window.PulsoStore.formatARS(sec.precio)} c/u</span>
                        </div>
                        <span class="status-pill ${pillClass}">${pillText}</span>
                        <div class="qty-control" aria-label="Cantidad ${sec.nombre}">
                            <button type="button" class="qty-btn ${minusMuted}" data-action="minus" data-sector="${sec.id}" ${qty === 0 ? 'disabled aria-disabled="true"' : ''} aria-label="Quitar entrada de ${sec.nombre}">−</button>
                            <span class="qty-value">${qty}</span>
                            <button type="button" class="qty-btn ${plusMuted}" data-action="plus" data-sector="${sec.id}" ${totalUnits >= maxEntradas ? 'disabled aria-disabled="true"' : ''} aria-label="Agregar entrada de ${sec.nombre}">+</button>
                        </div>
                    </article>
                `;
            })
            .join('');

        sectorRowsList.querySelectorAll('.qty-btn[data-action]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const secId = btn.getAttribute('data-sector');
                const action = btn.getAttribute('data-action');
                updateSectorQty(secId, action === 'plus' ? 1 : -1, false);
            });
        });

        sectorRowsList.querySelectorAll('[data-row-sector]').forEach((infoEl) => {
            infoEl.addEventListener('click', () => {
                const secId = infoEl.getAttribute('data-row-sector');
                const current = Number(cantidades[secId] || 0);
                if (current === 0) updateSectorQty(secId, 1, false);
            });
        });
    }

    function renderSummary() {
        if (!summaryCard) return;
        const summary = window.PulsoStore.calculateSelectionSummary(evento, cantidades, cargoPorcentaje);

        let middleBlockHtml = '';
        if (summary.totalEntradas === 0) {
            middleBlockHtml = `
                <div class="summary-empty-state">
                    <figure class="summary-empty-icon">
                        <img src="../Assets/icon-ticket.svg" alt="Icono de entrada" />
                    </figure>
                    <p class="summary-empty-title">Aún no has seleccionado ubicaciones</p>
                    <p class="summary-empty-text">Elige al menos una entrada del listado o del mapa del recinto para continuar con tu reserva.</p>
                </div>
            `;
        } else {
            const itemsLines = summary.items
                .map(
                    (item) => `
                    <div class="summary-sector-item">
                        <p class="summary-sector-name">${item.sector.nombre} (${item.sector.tipo})</p>
                        <p class="summary-sector-calc">${item.cantidad} ${item.cantidad === 1 ? 'entrada' : 'entradas'} x ${window.PulsoStore.formatARS(item.sector.precio)} ARS = <strong>${window.PulsoStore.formatARS(item.importe)}</strong></p>
                    </div>
                `
                )
                .join('');

            middleBlockHtml = `
                <div class="summary-selected-box">
                    <span class="status-pill status-pill-selected">${summary.totalEntradas} ${summary.totalEntradas === 1 ? 'ENTRADA SELECCIONADA' : 'ENTRADAS SELECCIONADAS'}</span>
                    ${itemsLines}
                </div>
            `;
        }

        const actionButtonsHtml =
            summary.totalEntradas === 0
                ? `
                    <span class="btn btn-disabled btn-large" aria-disabled="true">Selecciona al menos 1 entrada para continuar</span>
                    <span class="btn btn-secondary btn-regular" aria-disabled="true">Limpiar selección</span>
                `
                : `
                    <a href="./comprador.html?id=${encodeURIComponent(evento.id)}" class="btn btn-primary btn-large">Continuar a Datos del Comprador →</a>
                    <button type="button" class="btn btn-secondary btn-regular btn-clear-selection">Limpiar selección</button>
                `;

        summaryCard.innerHTML = `
            <h2 class="summary-title">Resumen de tu Selección</h2>

            <div class="summary-event-info">
                <h3 class="summary-event-name">${evento.titulo}</h3>
                <p class="summary-event-meta">${evento.fechaDetalle} · ${evento.horaShow}</p>
                <p class="summary-event-meta">${evento.recinto}</p>
            </div>

            <hr class="card-divider" />

            ${middleBlockHtml}

            <hr class="card-divider" />

            <div class="summary-total-row">
                <span class="summary-total-label">Subtotal</span>
                <span class="summary-total-amount">${window.PulsoStore.formatARS(summary.subtotal)} ARS</span>
            </div>

            <p class="summary-service-note">
                El cargo por servicio digital (${Math.round(cargoPorcentaje * 100)}%) se calcula y detalla en el próximo paso, antes de confirmar tu pago.
            </p>

            ${actionButtonsHtml}

            <div class="summary-safe-badge">
                <figure class="safe-icon">
                    <img src="../Assets/icon-shield-check.svg" alt="Compra segura" />
                </figure>
                <span class="safe-text">Tus entradas, siempre en formato digital.</span>
            </div>
        `;

        const clearBtn = summaryCard.querySelector('.btn-clear-selection');
        if (clearBtn) {
            clearBtn.addEventListener('click', clearAllSelections);
        }

        const continueBuyerBtn = summaryCard.querySelector('a[href^="./comprador.html"]');
        if (continueBuyerBtn) {
            continueBuyerBtn.addEventListener('click', () => {
                // El temporizador de 10:00 minutos comienza exactamente al confirmar los sectores y pasar a Comprador
                window.PulsoStore.saveCheckout({
                    reservaInicioMs: Date.now()
                });
            });
        }
    }

    function renderAll() {
        renderVenueMap();
        renderSectorRows();
        renderSummary();
    }

    renderAll();
});
