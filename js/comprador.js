/**
 * PulsoTicket — Pantalla 04 (comprador.html / comprador-error.html):
 * Formulario con Inputs Reales, Validación Reactiva en Tiempo Real y Resumen Dinámico
 */
document.addEventListener('DOMContentLoaded', async () => {
    let catalogo = null;
    try {
        catalogo = await window.PulsoStore.loadCatalogo();
    } catch (err) {
        console.error('Error cargando JSON en comprador:', err);
        return;
    }

    const eventos = catalogo.eventos || [];
    const cargoPorcentaje = catalogo.cargoServicioPorcentaje || 0.10;
    const params = new URLSearchParams(window.location.search);
    const idParam = params.get('id');
    const isErrorDemoPage = window.location.pathname.includes('comprador-error.html');

    let checkout = window.PulsoStore.getCheckout();
    const targetId = idParam || checkout.eventoId || 'duki-ameri-2026';
    const evento = eventos.find((e) => e.id === targetId) || eventos[0];
    if (!evento) return;

    // Si no había entradas seleccionadas (acceso directo por URL), asignar 2 en el primer sector disponible
    let cantidades = checkout.cantidades || {};
    const summaryCheck = window.PulsoStore.calculateSelectionSummary(evento, cantidades, cargoPorcentaje);
    if (summaryCheck.totalEntradas === 0) {
        const defaultSec = evento.sectores.find((s) => s.disponible) || evento.sectores[0];
        if (defaultSec) {
            cantidades = { [defaultSec.id]: 2 };
            checkout = window.PulsoStore.saveCheckout({
                eventoId: evento.id,
                cantidades: cantidades
            });
        }
    }

    const summary = window.PulsoStore.calculateSelectionSummary(evento, cantidades, cargoPorcentaje);

    // Iniciar temporizador en vivo
    window.PulsoStore.initReservationTimer(summary, evento);

    // Actualizar enlaces de retorno a Selección de Sectores
    document.querySelectorAll('a[href="./sectores.html"]').forEach((a) => {
        a.href = `./sectores.html?id=${encodeURIComponent(evento.id)}`;
    });

    // Renderizar columna derecha: Resumen de tu reserva
    const reservationCard = document.querySelector('.reservation-card');
    if (reservationCard) {
        const sectorNames = summary.items.map((i) => i.sector.nombre.toUpperCase()).join(' + ');
        const pillText = `${summary.totalEntradas} ${summary.totalEntradas === 1 ? 'ENTRADA' : 'ENTRADAS'} · ${sectorNames}`;

        const breakdownRowsHtml = summary.items
            .map(
                (i) => `
                <div class="breakdown-row">
                    <span class="breakdown-label">${i.cantidad}x ${i.sector.nombre}</span>
                    <span class="breakdown-value">${window.PulsoStore.formatARS(i.importe)}</span>
                </div>
            `
            )
            .join('');

        reservationCard.innerHTML = `
            <h2 class="buyer-card-title">Tu reserva</h2>

            <div class="reserved-event-row">
                <figure class="reserved-event-thumb">
                    <img src="${window.PulsoStore.resolvePath(evento.imagenCard)}" alt="${evento.titulo}" />
                </figure>
                <div class="reserved-event-info">
                    <h3 class="reserved-event-title">${evento.titulo}</h3>
                    <p class="reserved-event-meta">${evento.fechaDetalle} · ${evento.horaShow}</p>
                    <p class="reserved-event-meta">${evento.recinto}</p>
                </div>
            </div>

            <span class="reservation-pill">${pillText}</span>

            <hr class="card-divider" />

            <div class="breakdown-list">
                ${breakdownRowsHtml}
                <div class="breakdown-row">
                    <span class="breakdown-label">Cargo por servicio digital (${Math.round(cargoPorcentaje * 100)}%)</span>
                    <span class="breakdown-value">${window.PulsoStore.formatARS(summary.cargoServicio)}</span>
                </div>
            </div>

            <p class="breakdown-note">
                Incluye emisión digital, envío y validación de acceso. Cargo por servicio: ${Math.round(cargoPorcentaje * 100)}%.
            </p>

            <hr class="card-divider" />

            <div class="reservation-total-row">
                <span class="reservation-total-label">Total</span>
                <span class="reservation-total-amount">${window.PulsoStore.formatARS(summary.total)} ARS</span>
            </div>

            <div class="privacy-notice">
                <figure class="privacy-icon">
                    <img src="../Assets/icon-lock.svg" alt="Privacidad protegida" />
                </figure>
                <p class="privacy-text">
                    Tu información se usa únicamente para gestionar esta compra y enviar tus entradas.
                </p>
            </div>
        `;
    }

    // Construir formulario interactivo con inputs reales y validación reactiva
    const formCard = document.querySelector('.buyer-form-card');
    if (!formCard) return;

    const savedBuyer = checkout.comprador || {};
    const initialValues = {
        nombre: savedBuyer.nombre || (isErrorDemoPage ? 'Denis Mansilla' : ''),
        dni: savedBuyer.dni || (isErrorDemoPage ? '42.850.123' : ''),
        email: isErrorDemoPage ? 'usuario_correo_incompleto@' : savedBuyer.email || '',
        telefono: savedBuyer.telefono || ''
    };

    formCard.innerHTML = `
        <div class="buyer-form-intro">
            <h2 class="buyer-card-title">Datos del Titular para el Envío Digital</h2>
            <p class="buyer-card-desc">
                El nombre debe coincidir con tu documento. Escribe tus datos para validarlos en tiempo real.
            </p>
        </div>

        <form id="buyer-live-form" class="buyer-fields-group" novalidate>
            <!-- Campo 1: Nombre y Apellido -->
            <div class="form-field" data-field="nombre">
                <div class="field-label-row">
                    <label for="input-nombre" class="field-label">Nombre y Apellido</label>
                    <span class="field-state-badge" data-badge="nombre">Obligatorio</span>
                </div>
                <div class="field-box field-box-default" data-box="nombre">
                    <input
                        type="text"
                        id="input-nombre"
                        name="nombre"
                        class="field-input"
                        placeholder="Ej: Denis Mansilla"
                        autocomplete="name"
                        value="${initialValues.nombre}"
                    />
                    <figure class="field-icon" data-icon="nombre" hidden>
                        <img src="../Assets/icon-check-circle.svg" alt="Estado del campo" />
                    </figure>
                </div>
                <p class="field-help field-help-muted" data-help="nombre">
                    Ingresa nombre y apellido tal como figuran en tu DNI.
                </p>
            </div>

            <!-- Campo 2: DNI / Documento -->
            <div class="form-field" data-field="dni">
                <div class="field-label-row">
                    <label for="input-dni" class="field-label">DNI / Documento</label>
                    <span class="field-state-badge" data-badge="dni">Obligatorio</span>
                </div>
                <div class="field-box field-box-default" data-box="dni">
                    <input
                        type="text"
                        id="input-dni"
                        name="dni"
                        class="field-input"
                        inputmode="numeric"
                        maxlength="11"
                        placeholder="Ej: 42.850.123"
                        value="${initialValues.dni}"
                    />
                    <figure class="field-icon" data-icon="dni" hidden>
                        <img src="../Assets/icon-check-circle.svg" alt="Estado del campo" />
                    </figure>
                </div>
                <p class="field-help field-help-muted" data-help="dni">
                    Se solicitará junto al código QR en el ingreso al recinto.
                </p>
            </div>

            <!-- Campo 3: Correo Electrónico -->
            <div class="form-field" data-field="email">
                <div class="field-label-row">
                    <label for="input-email" class="field-label">Correo Electrónico</label>
                    <span class="field-state-badge" data-badge="email">Obligatorio</span>
                </div>
                <div class="field-box field-box-default" data-box="email">
                    <input
                        type="email"
                        id="input-email"
                        name="email"
                        class="field-input"
                        placeholder="Ej: nombre@dominio.com"
                        autocomplete="email"
                        value="${initialValues.email}"
                    />
                    <figure class="field-icon" data-icon="email" hidden>
                        <img src="../Assets/icon-check-circle.svg" alt="Estado del campo" />
                    </figure>
                </div>
                <p class="field-help field-help-muted" data-help="email">
                    Enviaremos tus ${summary.totalEntradas} ${summary.totalEntradas === 1 ? 'entrada digital' : 'entradas digitales'} a este correo.
                </p>
            </div>

            <!-- Campo 4: Teléfono móvil -->
            <div class="form-field" data-field="telefono">
                <div class="field-label-row">
                    <label for="input-telefono" class="field-label">Teléfono móvil</label>
                    <span class="field-state-badge" data-badge="telefono">Obligatorio</span>
                </div>
                <div class="field-box field-box-default" data-box="telefono">
                    <input
                        type="tel"
                        id="input-telefono"
                        name="telefono"
                        class="field-input"
                        placeholder="Ej: +54 9 2964 55-1234"
                        autocomplete="tel"
                        value="${initialValues.telefono}"
                    />
                    <figure class="field-icon" data-icon="telefono" hidden>
                        <img src="../Assets/icon-check-circle.svg" alt="Estado del campo" />
                    </figure>
                </div>
                <p class="field-help field-help-muted" data-help="telefono">
                    Para notificaciones importantes sobre horarios o accesos del show.
                </p>
            </div>
        </form>

        <hr class="card-divider" />

        <p class="form-status-msg form-status-muted" id="buyer-form-status">
            Completa los 4 campos del titular para habilitar el pago.
        </p>

        <div class="buyer-form-actions">
            <a href="./sectores.html?id=${encodeURIComponent(evento.id)}" class="btn btn-secondary btn-action-half">← Volver a Selección de Zonas</a>
            <button type="button" id="btn-submit-buyer" class="btn btn-disabled btn-action-half" aria-disabled="true">Continuar a Resumen y Pago →</button>
        </div>
    `;

    // Reglas de validación por campo
    const validators = {
        nombre(val) {
            const clean = val.trim().replace(/\s+/g, ' ');
            if (!clean) {
                return { valid: false, empty: true, msg: 'Ingresa nombre y apellido tal como figuran en tu DNI.' };
            }
            if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'-]+$/.test(clean)) {
                return {
                    valid: false,
                    badge: 'Formato inválido',
                    msg: '⚠ El nombre solo debe contener letras y espacios (sin números ni símbolos).'
                };
            }
            const words = clean.split(' ').filter((w) => w.length >= 2);
            if (words.length < 2 || clean.length < 5) {
                return {
                    valid: false,
                    badge: 'Incompleto',
                    msg: '⚠ Ingresa tu nombre y apellido completos (mínimo 2 palabras).'
                };
            }
            return {
                valid: true,
                badge: '✓ Correcto',
                msg: '✓ Nombre y apellido verificados.'
            };
        },
        dni(val) {
            const clean = val.trim();
            if (!clean) {
                return { valid: false, empty: true, msg: 'Se solicitará junto al código QR en el ingreso al recinto.' };
            }
            if (!/^[\d.]+$/.test(clean)) {
                return {
                    valid: false,
                    badge: 'Solo números',
                    msg: '⚠ El DNI solo puede contener números y puntos (ej. 42.850.123).'
                };
            }
            const digits = clean.replace(/\D/g, '');
            if (digits.length < 7 || digits.length > 8) {
                return {
                    valid: false,
                    badge: 'DNI inválido',
                    msg: '⚠ Ingresa un DNI válido de 7 u 8 dígitos numéricos.'
                };
            }
            return {
                valid: true,
                badge: '✓ Correcto',
                msg: '✓ Número de documento válido.'
            };
        },
        email(val) {
            const clean = val.trim();
            if (!clean) {
                return {
                    valid: false,
                    empty: true,
                    msg: `Enviaremos tus ${summary.totalEntradas} ${summary.totalEntradas === 1 ? 'entrada digital' : 'entradas digitales'} a este correo.`
                };
            }
            const emailRegex = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
            if (!emailRegex.test(clean)) {
                return {
                    valid: false,
                    badge: 'Correo con error',
                    msg: '⚠ Ingresa un correo electrónico válido (ej. nombre@dominio.com) para recibir tu código QR'
                };
            }
            return {
                valid: true,
                badge: '✓ Correcto',
                msg: `✓ Enviaremos tus ${summary.totalEntradas} ${summary.totalEntradas === 1 ? 'entrada digital' : 'entradas digitales'} a ${clean}.`
            };
        },
        telefono(val) {
            const clean = val.trim();
            if (!clean) {
                return {
                    valid: false,
                    empty: true,
                    msg: 'Para notificaciones importantes sobre horarios o accesos del show.'
                };
            }
            if (!/^[+\d\s()-]+$/.test(clean)) {
                return {
                    valid: false,
                    badge: 'Formato inválido',
                    msg: '⚠ El teléfono solo puede incluir números, espacios, guiones o el signo +.'
                };
            }
            const digits = clean.replace(/\D/g, '');
            if (digits.length < 8 || digits.length > 15) {
                return {
                    valid: false,
                    badge: 'Incompleto',
                    msg: '⚠ Ingresa un teléfono móvil válido de al menos 8 dígitos (ej. +54 9 2964 55-1234).'
                };
            }
            return {
                valid: true,
                badge: '✓ Correcto',
                msg: '✓ Teléfono de contacto verificado.'
            };
        }
    };

    const touched = {
        nombre: Boolean(initialValues.nombre),
        dni: Boolean(initialValues.dni),
        email: Boolean(initialValues.email),
        telefono: Boolean(initialValues.telefono)
    };

    const inputs = {
        nombre: document.getElementById('input-nombre'),
        dni: document.getElementById('input-dni'),
        email: document.getElementById('input-email'),
        telefono: document.getElementById('input-telefono')
    };

    // Formateo automático de puntos en DNI al escribir
    inputs.dni.addEventListener('input', (e) => {
        const rawDigits = e.target.value.replace(/\D/g, '').slice(0, 8);
        if (rawDigits.length > 5) {
            const p1 = rawDigits.slice(0, rawDigits.length - 6);
            const p2 = rawDigits.slice(rawDigits.length - 6, rawDigits.length - 3);
            const p3 = rawDigits.slice(rawDigits.length - 3);
            e.target.value = `${p1}.${p2}.${p3}`;
        }
    });

    function renderFieldState(key, isFocused = false) {
        const input = inputs[key];
        const box = formCard.querySelector(`[data-box="${key}"]`);
        const iconFig = formCard.querySelector(`[data-icon="${key}"]`);
        const iconImg = iconFig ? iconFig.querySelector('img') : null;
        const helpEl = formCard.querySelector(`[data-help="${key}"]`);
        const badgeEl = formCard.querySelector(`[data-badge="${key}"]`);
        const labelEl = formCard.querySelector(`[data-field="${key}"] .field-label`);

        const result = validators[key](input.value);

        // Si aún no fue tocado y está vacío
        if (!touched[key] && result.empty) {
            box.className = isFocused ? 'field-box field-box-focus' : 'field-box field-box-default';
            if (iconFig) iconFig.hidden = true;
            if (helpEl) {
                helpEl.className = 'field-help field-help-muted';
                helpEl.textContent = result.msg;
            }
            if (badgeEl) {
                badgeEl.className = 'field-state-badge';
                badgeEl.textContent = isFocused ? 'Escribiendo...' : 'Obligatorio';
            }
            if (labelEl) labelEl.className = 'field-label';
            return false;
        }

        if (result.valid) {
            box.className = 'field-box field-box-success';
            if (iconFig && iconImg) {
                iconFig.hidden = false;
                iconImg.src = '../Assets/icon-check-circle.svg';
                iconImg.alt = 'Campo validado';
            }
            if (helpEl) {
                helpEl.className = 'field-help field-help-success';
                helpEl.textContent = result.msg;
            }
            if (badgeEl) {
                badgeEl.className = 'field-state-badge field-state-badge-success';
                badgeEl.textContent = result.badge || '✓ Correcto';
            }
            if (labelEl) labelEl.className = 'field-label field-label-success';
            return true;
        } else {
            box.className = 'field-box field-box-error';
            if (iconFig && iconImg) {
                iconFig.hidden = false;
                iconImg.src = '../Assets/icon-alert-circle.svg';
                iconImg.alt = 'Error en el campo';
            }
            if (helpEl) {
                helpEl.className = 'field-help field-help-error';
                helpEl.textContent = result.empty ? '⚠ Este campo es obligatorio para emitir tu entrada.' : result.msg;
            }
            if (badgeEl) {
                badgeEl.className = 'field-state-badge field-state-badge-error';
                badgeEl.textContent = result.empty ? 'Requerido' : result.badge || 'Error';
            }
            if (labelEl) labelEl.className = 'field-label field-label-error';
            return false;
        }
    }

    function evaluateForm(focusedKey = null) {
        const states = {};
        Object.keys(inputs).forEach((key) => {
            states[key] = renderFieldState(key, focusedKey === key);
        });

        const allValid = Object.values(states).every(Boolean);
        const statusMsg = document.getElementById('buyer-form-status');
        const submitBtn = document.getElementById('btn-submit-buyer');

        // Guardar progreso en sessionStorage
        window.PulsoStore.saveCheckout({
            comprador: {
                nombre: inputs.nombre.value.trim(),
                dni: inputs.dni.value.trim(),
                email: inputs.email.value.trim(),
                telefono: inputs.telefono.value.trim()
            }
        });

        if (allValid) {
            if (statusMsg) {
                statusMsg.className = 'form-status-msg form-status-success';
                statusMsg.textContent = '✓ Datos verificados correctamente. Ya puedes continuar al resumen y pago.';
            }
            if (submitBtn) {
                submitBtn.className = 'btn btn-primary btn-action-half';
                submitBtn.removeAttribute('aria-disabled');
            }
        } else {
            const anyTouchedError = Object.keys(inputs).some((k) => touched[k] && !states[k]);
            if (statusMsg) {
                if (anyTouchedError) {
                    statusMsg.className = 'form-status-msg form-status-error';
                    statusMsg.textContent = '⚠ Revisa los campos marcados en rojo para continuar al resumen y pago.';
                } else {
                    statusMsg.className = 'form-status-msg form-status-muted';
                    statusMsg.textContent = 'Completa los 4 campos del titular para habilitar el pago.';
                }
            }
            if (submitBtn) {
                submitBtn.className = 'btn btn-disabled btn-action-half';
                submitBtn.setAttribute('aria-disabled', 'true');
            }
        }

        return allValid;
    }

    // Eventos reactivos en tiempo real (input, focus, blur)
    Object.keys(inputs).forEach((key) => {
        const input = inputs[key];
        input.addEventListener('focus', () => {
            evaluateForm(key);
        });
        input.addEventListener('input', () => {
            touched[key] = true;
            evaluateForm(key);
        });
        input.addEventListener('blur', () => {
            if (input.value.trim().length > 0) {
                touched[key] = true;
            }
            evaluateForm(null);
        });
    });

    // Acción de envío hacia pago.html
    const submitBtn = document.getElementById('btn-submit-buyer');
    if (submitBtn) {
        submitBtn.addEventListener('click', () => {
            Object.keys(touched).forEach((k) => (touched[k] = true));
            const ok = evaluateForm(null);
            if (!ok) {
                const firstInvalid = Object.keys(inputs).find((k) => !validators[k](inputs[k].value).valid);
                if (firstInvalid) inputs[firstInvalid].focus();
                return;
            }
            window.location.href = `./pago.html?id=${encodeURIComponent(evento.id)}`;
        });
    }

    // Evaluación inicial al cargar la pantalla
    evaluateForm(null);
});
