/**
 * PulsoTicket — Pantalla 02 (detalle.html): Carga Dinámica del Detalle de Espectáculo desde JSON
 */
document.addEventListener('DOMContentLoaded', async () => {
    let catalogo = null;
    try {
        catalogo = await window.PulsoStore.loadCatalogo();
    } catch (err) {
        console.error('Error cargando JSON en detalle:', err);
        return;
    }

    const eventos = catalogo.eventos || [];
    const params = new URLSearchParams(window.location.search);
    const idParam = params.get('id');
    const checkout = window.PulsoStore.getCheckout();

    const targetId = idParam || checkout.eventoId || 'duki-ameri-2026';
    const evento = eventos.find((e) => e.id === targetId) || eventos[0];
    if (!evento) return;

    // Persistir el evento activo en la sesión
    window.PulsoStore.resetSelectionForEvent(evento.id, true);

    // Actualizar título del documento y breadcrumb
    document.title = `PulsoTicket - ${evento.titulo}`;
    const catNombres = {
        recital: 'Recitales',
        teatro: 'Teatro',
        conferencia: 'Conferencias'
    };
    const breadcrumbEl = document.querySelector('.breadcrumb-link');
    if (breadcrumbEl) {
        breadcrumbEl.textContent = `← Volver a la Cartelera / ${catNombres[evento.categoria] || 'Eventos'} / ${evento.titulo}`;
    }

    // Banner e introducción
    const bannerImg = document.querySelector('.detail-banner img');
    if (bannerImg) {
        bannerImg.src = window.PulsoStore.resolvePath(evento.imagenHero || evento.imagenCard);
        bannerImg.alt = evento.tituloDetalle;
    }

    const tagPrimary = document.querySelector('.detail-tag-primary');
    const tagDark = document.querySelector('.detail-tag-dark');
    if (tagPrimary) tagPrimary.textContent = evento.badgeDetalle;
    if (tagDark) tagDark.textContent = evento.edadMinima;

    const titleEl = document.querySelector('.detail-title');
    const descEl = document.querySelector('.detail-description');
    if (titleEl) titleEl.textContent = evento.tituloDetalle;
    if (descEl) descEl.textContent = evento.sinopsis;

    // Metadatos: Fecha, Horarios y Recinto
    const metaItems = document.querySelectorAll('.detail-info-card .detail-meta-item');
    if (metaItems.length >= 3) {
        const fechaVal = metaItems[0].querySelector('.detail-meta-value');
        if (fechaVal) fechaVal.textContent = evento.fechaDetalle;

        const horaVal = metaItems[1].querySelector('.detail-meta-value');
        if (horaVal) horaVal.textContent = `Puertas ${evento.horaPuertas} · Show ${evento.horaShow}`;

        const recintoLabel = metaItems[2].querySelector('.detail-meta-label');
        const recintoVal = metaItems[2].querySelector('.detail-meta-value');
        if (recintoLabel) recintoLabel.textContent = `Recinto · ${evento.zonaNombre}`;
        if (recintoVal) recintoVal.textContent = `${evento.recinto} - ${evento.direccion}`;
    }

    // Reglas de ingreso y seguridad
    const securityList = document.querySelector('.security-list');
    if (securityList && Array.isArray(evento.reglasIngreso)) {
        securityList.innerHTML = evento.reglasIngreso
            .map((regla) => `<li class="security-item">• ${regla}</li>`)
            .join('');
    }

    // Columna derecha: Precios por sector
    const sectorPriceList = document.querySelector('.sector-price-list');
    if (sectorPriceList && Array.isArray(evento.sectores)) {
        sectorPriceList.innerHTML = evento.sectores
            .map((sec) => {
                const dotClass = `sector-dot-${sec.color || 'violet'}`;
                if (!sec.disponible) {
                    return `
                        <li class="sector-price-item">
                            <div class="sector-label-row">
                                <span class="sector-dot ${dotClass}"></span>
                                <span class="sector-name">${sec.nombre}</span>
                            </div>
                            <div class="sector-amount-row">
                                <span class="sector-price sector-price-muted">${window.PulsoStore.formatARS(sec.precio)}</span>
                                <span class="sector-badge-soldout">Agotado</span>
                            </div>
                        </li>
                    `;
                }
                return `
                    <li class="sector-price-item">
                        <div class="sector-label-row">
                            <span class="sector-dot ${dotClass}"></span>
                            <span class="sector-name">${sec.nombre}</span>
                        </div>
                        <div class="sector-amount-row">
                            <span class="sector-price">${window.PulsoStore.formatARS(sec.precio)}</span>
                            <span class="sector-unit">por entrada</span>
                        </div>
                    </li>
                `;
            })
            .join('');
    }

    // Botón CTA hacia selección de sectores
    const ctaBtn = document.querySelector('.detail-sidebar-card .btn-large');
    const liveStatus = document.querySelector('.sidebar-live-status');
    if (ctaBtn) {
        if (evento.estado === 'agotado') {
            ctaBtn.className = 'btn btn-disabled btn-large';
            ctaBtn.removeAttribute('href');
            ctaBtn.setAttribute('aria-disabled', 'true');
            ctaBtn.textContent = 'Localidades Agotadas';
            if (liveStatus) liveStatus.textContent = '● Cupo completo para esta función';
        } else {
            ctaBtn.className = 'btn btn-primary btn-large';
            ctaBtn.href = `./sectores.html?id=${encodeURIComponent(evento.id)}`;
            ctaBtn.textContent = 'Seleccionar Sector y Entradas →';
        }
    }
});
