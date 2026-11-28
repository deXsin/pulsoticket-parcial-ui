/**
 * PulsoTicket — Pantalla 07 (ticket.html):
 * Pase Digital QR Dinámico, Selector entre Entradas Emitidas e Impresión/PDF
 */
document.addEventListener('DOMContentLoaded', async () => {
    let order = window.PulsoStore.getLastOrder();

    if (!order) {
        try {
            const catalogo = await window.PulsoStore.loadCatalogo();
            const checkout = window.PulsoStore.getCheckout();
            const evento = (catalogo.eventos || []).find((e) => e.id === checkout.eventoId) || catalogo.eventos[0];
            order = {
                codigo: '#PT-2026-8842',
                eventoId: evento.id,
                eventoTitulo: evento.titulo,
                eventoTituloDetalle: evento.tituloDetalle,
                eventoFecha: `${evento.fechaDetalle} · ${evento.horaShow}`,
                eventoHoraPuertas: evento.horaPuertas,
                eventoRecinto: evento.recinto,
                eventoDireccion: evento.direccion,
                eventoPuerta: evento.puertaAcceso,
                titularNombre: (checkout.comprador && checkout.comprador.nombre) || 'Denis Mansilla',
                titularDni: (checkout.comprador && checkout.comprador.dni) || '42.850.123',
                titularEmail: (checkout.comprador && checkout.comprador.email) || 'denis.mansilla@gmail.com',
                pases: [
                    {
                        idTicket: `${evento.codigoPrefijo}-0414`,
                        sectorNombre: 'Platea Preferencial',
                        fila: '08',
                        asiento: 14,
                        puerta: 'Puerta B - Sector Platea'
                    },
                    {
                        idTicket: `${evento.codigoPrefijo}-0415`,
                        sectorNombre: 'Platea Preferencial',
                        fila: '08',
                        asiento: 15,
                        puerta: 'Puerta B - Sector Platea'
                    }
                ]
            };
        } catch (e) {
            return;
        }
    }

    const pases =
        Array.isArray(order.pases) && order.pases.length > 0
            ? order.pases
            : [
                  {
                      idTicket: 'PT-DUKI-0412',
                      sectorNombre: 'Platea Preferencial',
                      fila: '08',
                      asiento: 14,
                      puerta: order.eventoPuerta || 'Puerta B'
                  }
              ];

    let activePassIndex = 0;

    const breadcrumbLink = document.querySelector('.breadcrumb-link');
    const ticketHeader = document.querySelector('.ticket-header');
    const eyebrowEl = document.querySelector('.ticket-eyebrow');
    const eventTitleEl = document.querySelector('.ticket-event-title');
    const dataItems = document.querySelectorAll('.ticket-data-grid .ticket-data-item');
    const seatTextEl = document.querySelector('.ticket-seat-text');
    const holderTextEl = document.querySelector('.ticket-holder-text');
    const orderRefEl = document.querySelector('.ticket-order-ref');
    const qrIdEl = document.querySelector('.ticket-qr-id');
    const sampleNoteEl = document.querySelector('.ticket-sample-note');
    const actionBtns = document.querySelectorAll('.ticket-actions-row .btn-ticket-action');

    if (breadcrumbLink) {
        breadcrumbLink.href = `./confirmacion.html?orden=${encodeURIComponent(order.codigo)}`;
    }

    // Si hay más de 1 entrada en la orden, insertar selector de pases para alternar en vivo
    let selectorBar = document.querySelector('.ticket-pass-switcher');
    if (pases.length > 1 && ticketHeader && !selectorBar) {
        selectorBar = document.createElement('div');
        selectorBar.className = 'ticket-pass-switcher';
        ticketHeader.insertAdjacentElement('afterend', selectorBar);
    }

    function renderPassSelector() {
        if (!selectorBar) return;
        selectorBar.innerHTML = pases
            .map(
                (p, idx) => `
                <button
                    type="button"
                    class="pass-switch-btn ${idx === activePassIndex ? 'pass-switch-btn-active' : ''}"
                    data-pass-idx="${idx}"
                >
                    Entrada ${idx + 1} de ${pases.length} · Asiento ${p.asiento}
                </button>
            `
            )
            .join('');

        selectorBar.querySelectorAll('[data-pass-idx]').forEach((btn) => {
            btn.addEventListener('click', () => {
                activePassIndex = Number(btn.getAttribute('data-pass-idx')) || 0;
                renderTicketPass();
                renderPassSelector();
            });
        });
    }

    function renderTicketPass() {
        const pase = pases[activePassIndex] || pases[0];
        document.title = `PulsoTicket - Entrada Digital ${pase.idTicket}`;

        if (eyebrowEl) {
            eyebrowEl.textContent = `PULSOTICKET • PASE DIGITAL OFICIAL (ENTRADA ${activePassIndex + 1} DE ${pases.length})`;
        }
        if (eventTitleEl) {
            eventTitleEl.textContent = order.eventoTituloDetalle || order.eventoTitulo;
        }

        if (dataItems.length >= 2) {
            const fVal = dataItems[0].querySelector('.ticket-data-value');
            const fSub = dataItems[0].querySelector('.ticket-data-sub');
            if (fVal) fVal.textContent = (order.eventoFecha || '').toUpperCase();
            if (fSub) fSub.textContent = `Apertura de puertas: ${order.eventoHoraPuertas || '19:00 hs'}`;

            const rVal = dataItems[1].querySelector('.ticket-data-value');
            const rAcc = dataItems[1].querySelector('.ticket-data-access');
            if (rVal) rVal.textContent = `${order.eventoRecinto} - ${order.eventoDireccion}`;
            if (rAcc) rAcc.textContent = (pase.puerta || order.eventoPuerta || 'PUERTA PRINCIPAL').toUpperCase();
        }

        if (seatTextEl) {
            seatTextEl.innerHTML = `SECTOR: ${pase.sectorNombre.toUpperCase()} &nbsp;|&nbsp; FILA: ${pase.fila} &nbsp;|&nbsp; ASIENTO: ${pase.asiento}`;
        }

        if (holderTextEl) {
            holderTextEl.textContent = `TITULAR: ${(order.titularNombre || '').toUpperCase()} • DNI: ${order.titularDni}`;
        }
        if (orderRefEl) {
            orderRefEl.textContent = `ORDEN ${order.codigo}`;
        }
        if (qrIdEl) {
            qrIdEl.textContent = `ID: ${pase.idTicket}`;
        }
        if (sampleNoteEl) {
            sampleNoteEl.textContent = `Pase ${activePassIndex + 1} de ${pases.length} activo · Copia enviada a ${order.titularEmail}`;
        }
    }

    // Conectar botones de descarga PDF e impresión con window.print()
    actionBtns.forEach((spanBtn) => {
        spanBtn.setAttribute('role', 'button');
        spanBtn.setAttribute('tabindex', '0');
        spanBtn.addEventListener('click', () => {
            window.print();
        });
        spanBtn.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                window.print();
            }
        });
    });

    renderPassSelector();
    renderTicketPass();
});
