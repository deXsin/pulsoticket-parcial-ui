/**
 * PulsoTicket — Pantalla 01 (index.html): Cartelera Dinámica, Buscador y Filtros Reales
 */
document.addEventListener('DOMContentLoaded', async () => {
    const heroSection = document.querySelector('.hero-banner');
    const searchForm = document.querySelector('.search-row');
    const searchInput = document.querySelector('.search-input');
    const selectUbicacion = document.querySelector('select[name="ubicacion"]');
    const selectFecha = document.querySelector('select[name="fecha"]');
    const categoryChips = document.querySelectorAll('.category-chips .filter-chip');
    const eventsContainer = document.querySelector('.events-flex');
    const resultsCountEl = document.querySelector('.results-count');
    const sectionTitleEl = document.querySelector('.section-title');

    let catalogo = null;
    try {
        catalogo = await window.PulsoStore.loadCatalogo();
    } catch (err) {
        console.error('Error al cargar el catálogo JSON:', err);
        return;
    }

    const eventos = catalogo.eventos || [];

    // Estado activo de los filtros
    const filterState = {
        q: '',
        ubicacion: 'todas',
        fecha: '2026-11',
        categoria: 'todas'
    };

    // Leer categoría inicial si viene por URL (?categoria=recital|teatro|conferencia)
    const urlParams = new URLSearchParams(window.location.search);
    const catParam = urlParams.get('categoria');
    if (catParam && ['recital', 'teatro', 'conferencia', 'todas'].includes(catParam)) {
        filterState.categoria = catParam;
    }

    // 1. Renderizar Hero Banner Destacado desde JSON
    const destacado = eventos.find((e) => e.destacado) || eventos[0];
    if (destacado && heroSection) {
        heroSection.innerHTML = `
            <figure class="hero-media">
                <img src="${window.PulsoStore.resolvePath(destacado.imagenHero)}" alt="${destacado.tituloDetalle}" />
            </figure>
            <div class="hero-overlay">
                <div class="hero-content">
                    <span class="hero-badge">${destacado.badgeHero}</span>
                    <h1 class="hero-title">${destacado.tituloDetalle}</h1>
                    <p class="hero-subtitle">${destacado.fechaHero}</p>
                    <div class="hero-actions">
                        <a href="./html/detalle.html?id=${encodeURIComponent(destacado.id)}" class="btn btn-primary btn-hero" data-event-id="${destacado.id}">Ver Detalles y Comprar →</a>
                        <span class="hero-price">Desde ${window.PulsoStore.formatARS(destacado.precioDesde)}</span>
                    </div>
                </div>
            </div>
        `;
    }

    // 2. Mapear chips de categoría
    const chipMap = [
        { label: 'todos', key: 'todas' },
        { label: 'recitales', key: 'recital' },
        { label: 'espectáculos teatrales', key: 'teatro' },
        { label: 'conferencias', key: 'conferencia' }
    ];

    categoryChips.forEach((chip) => {
        const text = chip.textContent.trim().toLowerCase();
        const found = chipMap.find((c) => text.includes(c.label));
        const catKey = found ? found.key : 'todas';
        chip.dataset.categoria = catKey;

        chip.addEventListener('click', (e) => {
            e.preventDefault();
            setCategoriaActiva(catKey);
        });
    });

    // Sincronizar también los enlaces del Header con el filtro de categoría en index.html
    document.querySelectorAll('.main-nav .nav-link[data-nav-categoria]').forEach((navLink) => {
        navLink.addEventListener('click', (e) => {
            e.preventDefault();
            const catKey = navLink.dataset.navCategoria || 'todas';
            setCategoriaActiva(catKey);
            const billboard = document.querySelector('.filters-panel');
            if (billboard) billboard.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });

    function setCategoriaActiva(catKey) {
        filterState.categoria = catKey;

        categoryChips.forEach((chip) => {
            chip.classList.toggle('filter-chip-active', chip.dataset.categoria === catKey);
        });

        document.querySelectorAll('.main-nav .nav-link[data-nav-categoria]').forEach((navLink) => {
            navLink.classList.toggle('nav-link-active', navLink.dataset.navCategoria === catKey);
        });

        renderCartelera();
    }

    // 3. Eventos de búsqueda en vivo y selectores desplegables
    if (searchForm) {
        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            renderCartelera();
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            filterState.q = e.target.value.trim().toLowerCase();
            renderCartelera();
        });
    }

    if (selectUbicacion) {
        selectUbicacion.addEventListener('change', (e) => {
            filterState.ubicacion = e.target.value;
            renderCartelera();
        });
    }

    if (selectFecha) {
        selectFecha.addEventListener('change', (e) => {
            filterState.fecha = e.target.value;
            renderCartelera();
        });
    }

    function resetAllFilters() {
        filterState.q = '';
        filterState.ubicacion = 'todas';
        filterState.fecha = '2026-11';
        if (searchInput) searchInput.value = '';
        if (selectUbicacion) selectUbicacion.value = 'todas';
        if (selectFecha) selectFecha.value = '2026-11';
        setCategoriaActiva('todas');
    }

    // 4. Función principal de filtrado y renderizado de tarjetas desde el JSON
    function renderCartelera() {
        if (!eventsContainer) return;

        const filtrados = eventos.filter((ev) => {
            // Filtro por categoría
            if (filterState.categoria !== 'todas' && ev.categoria !== filterState.categoria) {
                return false;
            }
            // Filtro por ubicación / zona
            if (filterState.ubicacion !== 'todas' && ev.zona !== filterState.ubicacion) {
                return false;
            }
            // Filtro por rango de fecha
            if (filterState.fecha && Array.isArray(ev.rangoFecha)) {
                if (!ev.rangoFecha.includes(filterState.fecha)) {
                    return false;
                }
            }
            // Filtro por búsqueda de texto libre
            if (filterState.q) {
                const haystack = `${ev.titulo} ${ev.artista} ${ev.recinto} ${ev.zonaNombre} ${ev.categoriaEtiqueta} ${ev.sinopsis}`.toLowerCase();
                if (!haystack.includes(filterState.q)) {
                    return false;
                }
            }
            return true;
        });

        // Actualizar título y contador de resultados
        const titulosCategoria = {
            todas: 'Próximos espectáculos',
            recital: 'Recitales en vivo',
            teatro: 'Espectáculos teatrales y comedia',
            conferencia: 'Conferencias y tecnología'
        };
        if (sectionTitleEl) {
            sectionTitleEl.textContent = titulosCategoria[filterState.categoria] || 'Próximos espectáculos';
        }
        if (resultsCountEl) {
            resultsCountEl.textContent =
                filtrados.length === 1 ? 'Mostrando 1 resultado' : `Mostrando ${filtrados.length} resultados`;
        }

        // Estado vacío cuando no hay coincidencias
        if (filtrados.length === 0) {
            eventsContainer.innerHTML = `
                <article class="empty-results-card">
                    <h3 class="empty-results-title">No encontramos espectáculos con esos filtros</h3>
                    <p class="empty-results-text">
                        Prueba buscando otro artista, cambiando la zona o restableciendo los filtros activos para ver toda la cartelera.
                    </p>
                    <button type="button" class="btn btn-primary btn-reset-filters">Limpiar filtros y ver todos</button>
                </article>
            `;
            const resetBtn = eventsContainer.querySelector('.btn-reset-filters');
            if (resetBtn) resetBtn.addEventListener('click', resetAllFilters);
            return;
        }

        // Renderizar tarjetas de eventos
        eventsContainer.innerHTML = filtrados
            .map((ev) => {
                const isSoldOut = ev.estado === 'agotado';
                const detailUrl = `./html/detalle.html?id=${encodeURIComponent(ev.id)}`;
                const imgSrc = window.PulsoStore.resolvePath(ev.imagenCard);

                if (isSoldOut) {
                    return `
                        <article class="event-card event-card-soldout">
                            <div class="card-media-wrap">
                                <figure class="card-figure">
                                    <img src="${imgSrc}" alt="${ev.titulo}" />
                                </figure>
                                <span class="card-category-tag">${ev.categoriaEtiqueta}</span>
                                <span class="card-status-tag">AGOTADO</span>
                            </div>
                            <div class="card-body">
                                <time class="card-date" datetime="${ev.fechaISO}">${ev.fechaCorta}</time>
                                <h3 class="card-title">${ev.titulo}</h3>
                                <div class="card-venue">
                                    <figure class="venue-icon">
                                        <img src="./Assets/icon-mappin.svg" alt="Ubicación" />
                                    </figure>
                                    <span class="venue-text">${ev.recintoConZona}</span>
                                </div>
                                <hr class="card-divider" />
                                <p class="card-price card-price-muted">Cupo completo</p>
                                <span class="btn btn-disabled btn-card" aria-disabled="true">Entradas Agotadas</span>
                            </div>
                        </article>
                    `;
                }

                return `
                    <article class="event-card">
                        <a href="${detailUrl}" class="card-link" data-event-id="${ev.id}">
                            <div class="card-media-wrap">
                                <figure class="card-figure">
                                    <img src="${imgSrc}" alt="${ev.titulo}" />
                                </figure>
                                <span class="card-category-tag">${ev.categoriaEtiqueta}</span>
                            </div>
                        </a>
                        <div class="card-body">
                            <a href="${detailUrl}" class="card-link" data-event-id="${ev.id}">
                                <time class="card-date" datetime="${ev.fechaISO}">${ev.fechaCorta}</time>
                                <h3 class="card-title">${ev.titulo}</h3>
                                <div class="card-venue">
                                    <figure class="venue-icon">
                                        <img src="./Assets/icon-mappin.svg" alt="Ubicación" />
                                    </figure>
                                    <span class="venue-text">${ev.recintoConZona}</span>
                                </div>
                                <hr class="card-divider" />
                                <p class="card-price">Desde ${window.PulsoStore.formatARS(ev.precioDesde)}</p>
                            </a>
                            <a href="${detailUrl}" class="btn btn-primary btn-card" data-event-id="${ev.id}">Comprar Entradas</a>
                        </div>
                    </article>
                `;
            })
            .join('');

        // Guardar el evento seleccionado al hacer clic en cualquier tarjeta
        eventsContainer.querySelectorAll('[data-event-id]').forEach((link) => {
            link.addEventListener('click', () => {
                const evId = link.getAttribute('data-event-id');
                window.PulsoStore.resetSelectionForEvent(evId, true);
            });
        });
    }

    // Inicializar estado de chips y renderizado inicial
    setCategoriaActiva(filterState.categoria);
});
