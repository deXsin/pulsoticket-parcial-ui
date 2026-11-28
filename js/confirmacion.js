/**
 * PulsoTicket — Pantalla 06 (confirmacion.html):
 * Comprobante Dinámico de Pago Aprobado y Resumen de Orden Emitida
 */
document.addEventListener('DOMContentLoaded', async () => {
    let order = window.PulsoStore.getLastOrder();

    // Si se abre confirmacion.html directamente sin orden previa, construir desde el estado actual
    if (!order) {
        try {
            const catalogo = await window.PulsoStore.loadCatalogo();
            const checkout = window.PulsoStore.getCheckout();
            const evento = (catalogo.eventos || []).find((e) => e.id === checkout.eventoId) || catalogo.eventos[0];
            const summary = window.PulsoStore.calculateSelectionSummary(
                evento,
                checkout.cantidades || { 'platea-preferencial': 2 },
                catalogo.cargoServicioPorcentaje || 0.10
            );
            const buyer = checkout.comprador || {};
            order = {
                codigo: '#PT-2026-8842',
                eventoId: evento.id,
                eventoTitulo: evento.titulo,
                eventoTituloDetalle: evento.tituloDetalle,
                eventoImagen: evento.imagenCard,
                eventoFecha: `${evento.fechaDetalle} · ${evento.horaShow}`,
                eventoHoraPuertas: evento.horaPuertas,
                eventoRecinto: evento.recinto,
                eventoDireccion: evento.direccion,
                eventoPuerta: evento.puertaAcceso,
                cantidadTotal: summary.totalEntradas || 2,
                sectorResumen:
                    summary.items.length > 0
                        ? summary.items.map((i) => `${i.sector.nombre} · ${i.cantidad} Entradas`).join(' | ')
                        : 'Platea Preferencial · 2 Entradas',
                ubicacionDetalle:
                    summary.items.length > 0
                        ? summary.items.map((i) => i.asientosTexto).join(' · ')
                        : 'Fila 08 · Asientos 14 y 15',
                titularNombre: buyer.nombre || 'Denis Mansilla',
                titularDni: buyer.dni || '42.850.123',
                titularEmail: buyer.email || 'denis.mansilla@gmail.com',
                medioPagoLabel: 'Visa terminada en 8842',
                medioPagoSub: `Pago en 1 cuota · ${window.PulsoStore.formatARS(summary.total || 77000)} ARS`,
                total: summary.total || 77000
            };
        } catch (e) {
            return;
        }
    }

    document.title = `PulsoTicket - Compra Confirmada ${order.codigo}`;

    const emailEl = document.querySelector('.confirm-email-text');
    const thumbImg = document.querySelector('.order-event-thumb img');
    const eventTitleEl = document.querySelector('.order-event-title');
    const eventInfoEl = document.querySelector('.order-event-info');
    const codeValueEl = document.querySelector('.receipt-code-value');
    const detailItems = document.querySelectorAll('.receipt-details-flex .receipt-detail-item');
    const totalAmountEl = document.querySelector('.receipt-total-amount');
    const ticketBtn = document.querySelector('.btn-confirm-main');

    if (emailEl) emailEl.textContent = order.titularEmail;
    if (thumbImg) {
        thumbImg.src = window.PulsoStore.resolvePath(order.eventoImagen);
        thumbImg.alt = order.eventoTitulo;
    }
    if (eventTitleEl) eventTitleEl.textContent = order.eventoTitulo;
    if (eventInfoEl) eventInfoEl.textContent = `${order.eventoFecha} · ${order.eventoRecinto}`;
    if (codeValueEl) codeValueEl.textContent = order.codigo;

    if (detailItems.length >= 4) {
        // 1. Ubicación y cantidad
        const uVal = detailItems[0].querySelector('.receipt-value');
        const uSub = detailItems[0].querySelector('.receipt-subvalue');
        if (uVal) uVal.textContent = order.sectorResumen;
        if (uSub) uSub.textContent = order.ubicacionDetalle;

        // 2. Datos del titular
        const tVal = detailItems[1].querySelector('.receipt-value');
        const tSub = detailItems[1].querySelector('.receipt-subvalue');
        if (tVal) tVal.textContent = order.titularNombre;
        if (tSub) tSub.textContent = `DNI ${order.titularDni}`;

        // 3. Medio de pago
        const mVal = detailItems[2].querySelector('.receipt-value');
        const mSub = detailItems[2].querySelector('.receipt-subvalue');
        if (mVal) mVal.textContent = order.medioPagoLabel;
        if (mSub) mSub.textContent = order.medioPagoSub;

        // 4. Recinto
        const rVal = detailItems[3].querySelector('.receipt-value');
        const rSub = detailItems[3].querySelector('.receipt-subvalue');
        if (rVal) rVal.textContent = order.eventoRecinto;
        if (rSub) rSub.textContent = `${order.eventoDireccion} · ${order.eventoPuerta}`;
    }

    if (totalAmountEl) {
        totalAmountEl.textContent = `${window.PulsoStore.formatARS(order.total)} ARS`;
    }

    if (ticketBtn) {
        ticketBtn.href = `./ticket.html?orden=${encodeURIComponent(order.codigo)}`;
    }
});
