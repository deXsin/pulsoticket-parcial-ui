/**
 * PulsoTicket — Pantalla 05 (pago.html):
 * Medios de Pago Interactivos, Validación Reactiva de Tarjeta/Cuotas y Confirmación de Orden
 */
document.addEventListener('DOMContentLoaded', async () => {
    let catalogo = null;
    try {
        catalogo = await window.PulsoStore.loadCatalogo();
    } catch (err) {
        console.error('Error cargando JSON en pago:', err);
        return;
    }

    const eventos = catalogo.eventos || [];
    const cargoPorcentaje = catalogo.cargoServicioPorcentaje || 0.10;
    const params = new URLSearchParams(window.location.search);
    const idParam = params.get('id');

    let checkout = window.PulsoStore.getCheckout();
    const targetId = idParam || checkout.eventoId || 'duki-ameri-2026';
    const evento = eventos.find((e) => e.id === targetId) || eventos[0];
    if (!evento) return;

    // Si no había entradas en sesión, inicializar 2 entradas por defecto
    let cantidades = checkout.cantidades || {};
    let summary = window.PulsoStore.calculateSelectionSummary(evento, cantidades, cargoPorcentaje);
    if (summary.totalEntradas === 0) {
        const defaultSec = evento.sectores.find((s) => s.disponible) || evento.sectores[0];
        if (defaultSec) {
            cantidades = { [defaultSec.id]: 2 };
            checkout = window.PulsoStore.saveCheckout({
                eventoId: evento.id,
                cantidades: cantidades
            });
            summary = window.PulsoStore.calculateSelectionSummary(evento, cantidades, cargoPorcentaje);
        }
    }

    // Datos del comprador (con fallback limpio si accedió directo por URL)
    const comprador = {
        nombre: (checkout.comprador && checkout.comprador.nombre) || 'Denis Mansilla',
        dni: (checkout.comprador && checkout.comprador.dni) || '42.850.123',
        email: (checkout.comprador && checkout.comprador.email) || 'denis.mansilla@gmail.com',
        telefono: (checkout.comprador && checkout.comprador.telefono) || '+54 9 2964 55-1234'
    };

    // Temporizador activo
    window.PulsoStore.initReservationTimer(summary, evento);

    // Actualizar enlaces del stepper y modal de cancelación
    document.querySelectorAll('a[href="./sectores.html"]').forEach((a) => {
        a.href = `./sectores.html?id=${encodeURIComponent(evento.id)}`;
    });
    document.querySelectorAll('a[href="./comprador.html"]').forEach((a) => {
        a.href = `./comprador.html?id=${encodeURIComponent(evento.id)}`;
    });

    const sectorResumen = summary.items.map((i) => i.sector.nombre).join(' + ');
    const ubicacionDetalle = summary.items.map((i) => i.asientosTexto).join(' · ');

    const modalDesc = document.querySelector('.modal-description');
    if (modalDesc) {
        modalDesc.textContent = `Si cancelas ahora, se liberarán tus ${summary.totalEntradas} ${summary.totalEntradas === 1 ? 'entrada' : 'entradas'} en ${sectorResumen} para ${evento.titulo} y regresarás a la cartelera principal.`;
    }
    const modalCancelConfirmBtn = document.querySelector('.modal-actions-row .btn-danger-filled');
    if (modalCancelConfirmBtn) {
        modalCancelConfirmBtn.addEventListener('click', () => {
            window.PulsoStore.saveCheckout({ cantidades: {} });
        });
    }

    // Renderizar Columna Derecha: Resumen de tu compra
    const reviewCard = document.querySelector('.final-review-card');
    if (reviewCard) {
        const breakdownRows = summary.items
            .map(
                (i) => `
                <div class="review-breakdown-row">
                    <span class="review-breakdown-label">Subtotal (${i.cantidad}x ${i.sector.nombre})</span>
                    <span class="review-breakdown-val">${window.PulsoStore.formatARS(i.importe)}</span>
                </div>
            `
            )
            .join('');

        reviewCard.innerHTML = `
            <h2 class="payment-card-title">Resumen de tu compra</h2>

            <div class="review-event-header">
                <figure class="review-event-thumb">
                    <img src="${window.PulsoStore.resolvePath(evento.imagenCard)}" alt="${evento.titulo}" />
                </figure>
                <div class="review-event-details">
                    <span class="review-category-pill">${evento.categoriaEtiqueta} EN VIVO</span>
                    <h3 class="review-event-title">${evento.titulo}</h3>
                    <p class="review-event-meta">${evento.fechaDetalle} · ${evento.horaShow}</p>
                    <p class="review-event-meta">${evento.recinto}</p>
                </div>
            </div>

            <div class="review-info-block">
                <div class="review-block-top">
                    <span class="review-block-title">${sectorResumen} · ${summary.totalEntradas} ${summary.totalEntradas === 1 ? 'Entrada' : 'Entradas'}</span>
                    <a href="./sectores.html?id=${encodeURIComponent(evento.id)}" class="review-edit-link">Cambiar sector o cantidad</a>
                </div>
                <span class="review-block-mono">${ubicacionDetalle}</span>
            </div>

            <div class="review-info-block">
                <div class="review-block-top">
                    <span class="review-block-title">${comprador.nombre} · DNI ${comprador.dni}</span>
                    <a href="./comprador.html?id=${encodeURIComponent(evento.id)}" class="review-edit-link">Editar datos del titular</a>
                </div>
                <span class="review-block-sub">Envío QR a: ${comprador.email}</span>
            </div>

            <hr class="card-divider" />

            <div class="review-breakdown">
                ${breakdownRows}
                <div class="review-breakdown-row">
                    <span class="review-breakdown-label">Cargo por servicio digital (${Math.round(cargoPorcentaje * 100)}%)</span>
                    <span class="review-breakdown-val">${window.PulsoStore.formatARS(summary.cargoServicio)}</span>
                </div>
            </div>

            <hr class="card-divider" />

            <div class="review-total-row">
                <span class="review-total-label">Total a pagar</span>
                <span class="review-total-amount" id="review-total-display">${window.PulsoStore.formatARS(summary.total)} ARS</span>
            </div>

            <p class="form-status-msg form-status-muted" id="payment-status-msg">
                Verifica o completa los datos del medio de pago seleccionado.
            </p>

            <div class="payment-actions-stack">
                <button type="button" id="btn-confirm-payment" class="btn btn-primary btn-large">
                    Confirmar y Pagar ${window.PulsoStore.formatARS(summary.total)} ARS →
                </button>
                <a href="./comprador.html?id=${encodeURIComponent(evento.id)}" class="btn btn-secondary btn-regular">← Modificar datos del comprador</a>
                <label for="cancel-modal-state" class="btn btn-danger-outline btn-regular">Cancelar compra y liberar reserva</label>
            </div>

            <p class="payment-terms-note">
                Al confirmar aceptas los términos y condiciones de compra y las normas de ingreso del evento.
            </p>
        `;
    }

    // Renderizar Columna Izquierda: Medios de Pago y Formulario Reactivo
    const methodCard = document.querySelector('.payment-method-card');
    if (!methodCard) return;

    let activeMethod = 'tarjeta'; // 'tarjeta' | 'mercadopago' | 'transferencia'

    const cuota1 = summary.total;
    const cuota3 = Math.round(summary.total / 3);
    const cuota6 = Math.round((summary.total * 1.12) / 6);

    methodCard.innerHTML = `
        <h2 class="payment-card-title">Elige tu medio de pago</h2>

        <ul class="payment-tabs" aria-label="Opciones de medio de pago">
            <li class="payment-tab payment-tab-active" data-method="tarjeta" role="button" tabindex="0">
                <div class="payment-tab-left">
                    <figure class="payment-tab-icon">
                        <img src="../Assets/icon-credit-card.svg" alt="Tarjeta de Crédito o Débito" />
                    </figure>
                    <span class="payment-tab-label">Tarjeta de Crédito / Débito</span>
                </div>
                <span class="payment-tab-check">✓</span>
            </li>
            <li class="payment-tab" data-method="mercadopago" role="button" tabindex="0">
                <div class="payment-tab-left">
                    <span class="payment-tab-label payment-tab-label-muted">Mercado Pago / Dinero en cuenta</span>
                </div>
                <span class="payment-tab-check" hidden>✓</span>
            </li>
            <li class="payment-tab" data-method="transferencia" role="button" tabindex="0">
                <div class="payment-tab-left">
                    <span class="payment-tab-label payment-tab-label-muted">Transferencia Inmediata (CBU / Alias)</span>
                </div>
                <span class="payment-tab-check" hidden>✓</span>
            </li>
        </ul>

        <!-- PANEL 1: TARJETA DE CRÉDITO / DÉBITO -->
        <div id="panel-tarjeta" class="payment-method-panel">
            <div class="accepted-brands-row">
                <span class="accepted-brands-note">Acreditación inmediata · Validación en vivo</span>
                <span class="accepted-brands-names">VISA / Mastercard / Amex</span>
            </div>

            <div class="card-fields-stack">
                <!-- Número de tarjeta -->
                <div class="payment-field" data-pfield="numero">
                    <div class="field-label-row">
                        <label for="card-number" class="payment-field-label">Número de tarjeta</label>
                        <span class="field-state-badge" data-pbadge="numero">16 dígitos</span>
                    </div>
                    <div class="payment-field-box field-box-default" data-pbox="numero">
                        <input
                            type="text"
                            id="card-number"
                            class="field-input"
                            inputmode="numeric"
                            maxlength="19"
                            placeholder="Ej: 4509 5400 1234 8842"
                            value=""
                        />
                        <div class="payment-field-right">
                            <span class="visa-badge" id="card-brand-badge">VISA</span>
                            <figure class="payment-check-icon" data-picon="numero" hidden>
                                <img src="../Assets/icon-check-circle.svg" alt="Estado" />
                            </figure>
                        </div>
                    </div>
                    <p class="field-help field-help-muted" data-phelp="numero">Ingresa los 16 números del frente de tu tarjeta.</p>
                </div>

                <!-- Titular de la tarjeta -->
                <div class="payment-field" data-pfield="titular">
                    <div class="field-label-row">
                        <label for="card-holder" class="payment-field-label">Titular de la tarjeta</label>
                        <span class="field-state-badge" data-pbadge="titular">Obligatorio</span>
                    </div>
                    <div class="payment-field-box field-box-default" data-pbox="titular">
                        <input
                            type="text"
                            id="card-holder"
                            class="field-input"
                            placeholder="Ej: ${comprador.nombre.toUpperCase()}"
                            value="${comprador.nombre.toUpperCase()}"
                        />
                        <figure class="payment-check-icon" data-picon="titular" hidden>
                            <img src="../Assets/icon-check-circle.svg" alt="Estado" />
                        </figure>
                    </div>
                    <p class="field-help field-help-muted" data-phelp="titular">Tal como aparece impreso en el plástico.</p>
                </div>

                <!-- Vencimiento y CVV -->
                <div class="payment-field-row">
                    <div class="payment-field payment-field-half" data-pfield="vencimiento">
                        <div class="field-label-row">
                            <label for="card-exp" class="payment-field-label">Vencimiento</label>
                            <span class="field-state-badge" data-pbadge="vencimiento">MM/AA</span>
                        </div>
                        <div class="payment-field-box field-box-default" data-pbox="vencimiento">
                            <input
                                type="text"
                                id="card-exp"
                                class="field-input"
                                inputmode="numeric"
                                maxlength="5"
                                placeholder="08/29"
                                value=""
                            />
                            <figure class="payment-check-icon" data-picon="vencimiento" hidden>
                                <img src="../Assets/icon-check-circle.svg" alt="Estado" />
                            </figure>
                        </div>
                        <p class="field-help field-help-muted" data-phelp="vencimiento">Mes y año (ej. 08/29).</p>
                    </div>

                    <div class="payment-field payment-field-half" data-pfield="cvv">
                        <div class="field-label-row">
                            <label for="card-cvv" class="payment-field-label">Código CVV</label>
                            <span class="field-state-badge" data-pbadge="cvv">3 o 4 dígitos</span>
                        </div>
                        <div class="payment-field-box field-box-default" data-pbox="cvv">
                            <input
                                type="password"
                                id="card-cvv"
                                class="field-input"
                                inputmode="numeric"
                                maxlength="4"
                                placeholder="123"
                                value=""
                            />
                            <figure class="payment-check-icon" data-picon="cvv" hidden>
                                <img src="../Assets/icon-check-circle.svg" alt="Estado" />
                            </figure>
                        </div>
                        <p class="field-help field-help-muted" data-phelp="cvv">Código de seguridad del dorso.</p>
                    </div>
                </div>

                <!-- Selector dinámico de cuotas -->
                <div class="payment-field">
                    <div class="field-label-row">
                        <label for="card-cuotas" class="payment-field-label">Plan de Cuotas</label>
                        <span class="field-state-badge field-state-badge-success">✓ Calculado</span>
                    </div>
                    <div class="payment-field-box payment-select-box field-box-success">
                        <select id="card-cuotas" class="field-select">
                            <option value="1">1 cuota de ${window.PulsoStore.formatARS(cuota1)} ARS (Sin interés)</option>
                            <option value="3">3 cuotas de ${window.PulsoStore.formatARS(cuota3)} ARS (Sin interés)</option>
                            <option value="6">6 cuotas fijas de ${window.PulsoStore.formatARS(cuota6)} ARS (Total ${window.PulsoStore.formatARS(cuota6 * 6)})</option>
                        </select>
                    </div>
                </div>
            </div>
        </div>

        <!-- PANEL 2: MERCADO PAGO -->
        <div id="panel-mercadopago" class="payment-method-panel" hidden>
            <div class="alt-payment-box">
                <h3 class="alt-payment-title">Pago rápido con cuenta Mercado Pago</h3>
                <p class="alt-payment-desc">Ingresa el correo electrónico vinculado a tu cuenta de Mercado Pago para autorizar el débito inmediato de <strong>${window.PulsoStore.formatARS(summary.total)} ARS</strong>.</p>
                <div class="payment-field" data-pfield="mpCuenta">
                    <div class="field-label-row">
                        <label for="mp-account" class="payment-field-label">Correo electrónico de Mercado Pago</label>
                        <span class="field-state-badge" data-pbadge="mpCuenta">Obligatorio</span>
                    </div>
                    <div class="payment-field-box field-box-default" data-pbox="mpCuenta">
                        <input type="email" id="mp-account" class="field-input" placeholder="Ej: usuario@mercadopago.com" value="${comprador.email}" />
                        <figure class="payment-check-icon" data-picon="mpCuenta" hidden>
                            <img src="../Assets/icon-check-circle.svg" alt="Estado" />
                        </figure>
                    </div>
                    <p class="field-help field-help-muted" data-phelp="mpCuenta">La acreditación es instantánea y genera tu QR al momento.</p>
                </div>
            </div>
        </div>

        <!-- PANEL 3: TRANSFERENCIA INMEDIATA -->
        <div id="panel-transferencia" class="payment-method-panel" hidden>
            <div class="alt-payment-box">
                <h3 class="alt-payment-title">Transferencia Bancaria o Billetera Virtual (Coelsa)</h3>
                <p class="alt-payment-desc">Transfiere exactamente <strong>${window.PulsoStore.formatARS(summary.total)} ARS</strong> al Alias Oficial <code>PULSOTICKET.CULTURA.MP</code> e ingresa los últimos 6 dígitos del comprobante:</p>
                <div class="payment-field" data-pfield="comprobante">
                    <div class="field-label-row">
                        <label for="transfer-code" class="payment-field-label">Número de Comprobante / Referencia (6 dígitos)</label>
                        <span class="field-state-badge" data-pbadge="comprobante">Obligatorio</span>
                    </div>
                    <div class="payment-field-box field-box-default" data-pbox="comprobante">
                        <input type="text" id="transfer-code" class="field-input" inputmode="numeric" maxlength="10" placeholder="Ej: 884219" value="" />
                        <figure class="payment-check-icon" data-picon="comprobante" hidden>
                            <img src="../Assets/icon-check-circle.svg" alt="Estado" />
                        </figure>
                    </div>
                    <p class="field-help field-help-muted" data-phelp="comprobante">Ingresa al menos 6 dígitos numéricos del comprobante de transferencia.</p>
                </div>
            </div>
        </div>

        <!-- Aviso SSL limpio -->
        <div class="ssl-security-box">
            <figure class="ssl-icon">
                <img src="../Assets/icon-shield-green.svg" alt="Seguridad SSL" />
            </figure>
            <div class="ssl-text-col">
                <p class="ssl-title">Transacción encriptada bajo normas de seguridad SSL</p>
                <p class="ssl-subtitle">Tus datos financieros se validan en tiempo real y no se almacenan en PulsoTicket.</p>
            </div>
        </div>
    `;

    // Referencias de inputs de pago
    const cardInputs = {
        numero: document.getElementById('card-number'),
        titular: document.getElementById('card-holder'),
        vencimiento: document.getElementById('card-exp'),
        cvv: document.getElementById('card-cvv'),
        cuotas: document.getElementById('card-cuotas'),
        mpCuenta: document.getElementById('mp-account'),
        comprobante: document.getElementById('transfer-code')
    };

    const touched = {
        numero: false,
        titular: true,
        vencimiento: false,
        cvv: false,
        mpCuenta: true,
        comprobante: false
    };

    // Formateo automático de número de tarjeta (XXXX XXXX XXXX XXXX) y detección de marca
    cardInputs.numero.addEventListener('input', (e) => {
        const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
        const groups = digits.match(/.{1,4}/g) || [];
        e.target.value = groups.join(' ');

        const brandBadge = document.getElementById('card-brand-badge');
        if (brandBadge) {
            if (digits.startsWith('5')) brandBadge.textContent = 'MASTERCARD';
            else if (digits.startsWith('3')) brandBadge.textContent = 'AMEX';
            else brandBadge.textContent = 'VISA';
        }
    });

    // Formateo automático de vencimiento MM/AA
    cardInputs.vencimiento.addEventListener('input', (e) => {
        const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
        if (digits.length >= 3) {
            e.target.value = `${digits.slice(0, 2)}/${digits.slice(2)}`;
        } else {
            e.target.value = digits;
        }
    });

    // Validadores reactivos de pago
    const pValidators = {
        numero(val) {
            const digits = val.replace(/\D/g, '');
            if (!digits) return { valid: false, empty: true, msg: 'Ingresa los 16 números del frente de tu tarjeta.' };
            if (!/^\d+$/.test(digits) || digits.length !== 16) {
                return {
                    valid: false,
                    badge: `Faltan ${Math.max(0, 16 - digits.length)} dígitos`,
                    msg: '⚠ El número de tarjeta debe tener exactamente 16 dígitos numéricos.'
                };
            }
            return { valid: true, badge: '✓ Tarjeta válida', msg: '✓ Número de tarjeta verificado.' };
        },
        titular(val) {
            const clean = val.trim().replace(/\s+/g, ' ');
            if (!clean) return { valid: false, empty: true, msg: 'Tal como aparece impreso en el plástico.' };
            if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'-]+$/.test(clean) || clean.split(' ').length < 2 || clean.length < 5) {
                return {
                    valid: false,
                    badge: 'Nombre incompleto',
                    msg: '⚠ Ingresa nombre y apellido del titular (solo letras, mínimo 2 palabras).'
                };
            }
            return { valid: true, badge: '✓ Correcto', msg: '✓ Titular verificado.' };
        },
        vencimiento(val) {
            const clean = val.trim();
            if (!clean) return { valid: false, empty: true, msg: 'Mes y año (ej. 08/29).' };
            const match = clean.match(/^(\d{2})\/(\d{2})$/);
            if (!match) {
                return { valid: false, badge: 'Formato MM/AA', msg: '⚠ Usa el formato MM/AA (ej. 08/29).' };
            }
            const mm = Number(match[1]);
            const yy = Number(match[2]);
            if (mm < 1 || mm > 12) {
                return { valid: false, badge: 'Mes inválido', msg: '⚠ El mes debe estar entre 01 y 12.' };
            }
            if (yy < 26 || (yy === 26 && mm < 11)) {
                return { valid: false, badge: 'Tarjeta vencida', msg: '⚠ La fecha ingresada corresponde a una tarjeta vencida.' };
            }
            return { valid: true, badge: '✓ Vigente', msg: '✓ Fecha de vencimiento vigente.' };
        },
        cvv(val) {
            const clean = val.trim();
            if (!clean) return { valid: false, empty: true, msg: 'Código de seguridad del dorso.' };
            if (!/^\d{3,4}$/.test(clean)) {
                return { valid: false, badge: 'CVV inválido', msg: '⚠ El código de seguridad debe tener 3 o 4 dígitos numéricos.' };
            }
            return { valid: true, badge: '✓ Correcto', msg: '✓ Código de seguridad válido.' };
        },
        mpCuenta(val) {
            const clean = val.trim();
            if (!clean) return { valid: false, empty: true, msg: 'Ingresa tu e-mail de Mercado Pago.' };
            if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(clean)) {
                return { valid: false, badge: 'Correo inválido', msg: '⚠ Ingresa un correo electrónico válido vinculado a Mercado Pago.' };
            }
            return { valid: true, badge: '✓ Cuenta verificada', msg: '✓ Cuenta lista para pago instantáneo.' };
        },
        comprobante(val) {
            const clean = val.trim();
            if (!clean) return { valid: false, empty: true, msg: 'Ingresa al menos 6 dígitos numéricos del comprobante.' };
            if (!/^\d{6,10}$/.test(clean)) {
                return { valid: false, badge: 'Mín. 6 dígitos', msg: '⚠ El número de comprobante debe contener entre 6 y 10 dígitos numéricos.' };
            }
            return { valid: true, badge: '✓ Verificado', msg: '✓ Referencia de transferencia validada.' };
        }
    };

    function renderPaymentField(key, isFocused = false) {
        const input = cardInputs[key];
        if (!input) return false;
        const box = methodCard.querySelector(`[data-pbox="${key}"]`);
        const iconFig = methodCard.querySelector(`[data-picon="${key}"]`);
        const iconImg = iconFig ? iconFig.querySelector('img') : null;
        const helpEl = methodCard.querySelector(`[data-phelp="${key}"]`);
        const badgeEl = methodCard.querySelector(`[data-pbadge="${key}"]`);
        const labelEl = methodCard.querySelector(`[data-pfield="${key}"] .payment-field-label`);

        const res = pValidators[key](input.value);

        if (!touched[key] && res.empty) {
            box.className = isFocused ? 'payment-field-box field-box-focus' : 'payment-field-box field-box-default';
            if (iconFig) iconFig.hidden = true;
            if (helpEl) {
                helpEl.className = 'field-help field-help-muted';
                helpEl.textContent = res.msg;
            }
            if (badgeEl) {
                badgeEl.className = 'field-state-badge';
                badgeEl.textContent = isFocused ? 'Escribiendo...' : 'Obligatorio';
            }
            if (labelEl) labelEl.className = 'payment-field-label';
            return false;
        }

        if (res.valid) {
            box.className = 'payment-field-box field-box-success';
            if (iconFig && iconImg) {
                iconFig.hidden = false;
                iconImg.src = '../Assets/icon-check-circle.svg';
            }
            if (helpEl) {
                helpEl.className = 'field-help field-help-success';
                helpEl.textContent = res.msg;
            }
            if (badgeEl) {
                badgeEl.className = 'field-state-badge field-state-badge-success';
                badgeEl.textContent = res.badge;
            }
            if (labelEl) labelEl.className = 'payment-field-label field-label-success';
            return true;
        } else {
            box.className = 'payment-field-box field-box-error';
            if (iconFig && iconImg) {
                iconFig.hidden = false;
                iconImg.src = '../Assets/icon-alert-circle.svg';
            }
            if (helpEl) {
                helpEl.className = 'field-help field-help-error';
                helpEl.textContent = res.empty ? '⚠ Completa este dato para procesar el pago.' : res.msg;
            }
            if (badgeEl) {
                badgeEl.className = 'field-state-badge field-state-badge-error';
                badgeEl.textContent = res.empty ? 'Requerido' : res.badge;
            }
            if (labelEl) labelEl.className = 'payment-field-label field-label-error';
            return false;
        }
    }

    function evaluatePaymentForm(focusedKey = null) {
        let isValid = false;
        if (activeMethod === 'tarjeta') {
            const s1 = renderPaymentField('numero', focusedKey === 'numero');
            const s2 = renderPaymentField('titular', focusedKey === 'titular');
            const s3 = renderPaymentField('vencimiento', focusedKey === 'vencimiento');
            const s4 = renderPaymentField('cvv', focusedKey === 'cvv');
            isValid = s1 && s2 && s3 && s4;
        } else if (activeMethod === 'mercadopago') {
            isValid = renderPaymentField('mpCuenta', focusedKey === 'mpCuenta');
        } else if (activeMethod === 'transferencia') {
            isValid = renderPaymentField('comprobante', focusedKey === 'comprobante');
        }

        const statusEl = document.getElementById('payment-status-msg');
        const payBtn = document.getElementById('btn-confirm-payment');
        const cuotasVal = cardInputs.cuotas ? cardInputs.cuotas.value : '1';
        const finalTotal = activeMethod === 'tarjeta' && cuotasVal === '6' ? cuota6 * 6 : summary.total;

        const totalDisplay = document.getElementById('review-total-display');
        if (totalDisplay) {
            totalDisplay.textContent = `${window.PulsoStore.formatARS(finalTotal)} ARS`;
        }

        if (payBtn) {
            payBtn.textContent = `Confirmar y Pagar ${window.PulsoStore.formatARS(finalTotal)} ARS →`;
            if (isValid) {
                payBtn.className = 'btn btn-primary btn-large';
                payBtn.removeAttribute('aria-disabled');
            } else {
                payBtn.className = 'btn btn-disabled btn-large';
                payBtn.setAttribute('aria-disabled', 'true');
            }
        }

        if (statusEl) {
            if (isValid) {
                statusEl.className = 'form-status-msg form-status-success';
                statusEl.textContent = '✓ Medio de pago verificado. Listo para emitir tus entradas digitales.';
            } else {
                statusEl.className = 'form-status-msg form-status-muted';
                statusEl.textContent = 'Completa correctamente los campos del medio de pago para habilitar la confirmación.';
            }
        }

        return isValid;
    }

    // Conectar eventos reactivos en los campos
    ['numero', 'titular', 'vencimiento', 'cvv', 'mpCuenta', 'comprobante'].forEach((key) => {
        const input = cardInputs[key];
        if (!input) return;
        input.addEventListener('focus', () => evaluatePaymentForm(key));
        input.addEventListener('input', () => {
            touched[key] = true;
            evaluatePaymentForm(key);
        });
        input.addEventListener('blur', () => {
            if (input.value.trim().length > 0) touched[key] = true;
            evaluatePaymentForm(null);
        });
    });

    if (cardInputs.cuotas) {
        cardInputs.cuotas.addEventListener('change', () => evaluatePaymentForm(null));
    }

    // Cambio de pestañas de medio de pago
    const tabs = methodCard.querySelectorAll('.payment-tab[data-method]');
    tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            activeMethod = tab.getAttribute('data-method');
            tabs.forEach((t) => {
                const isActive = t.getAttribute('data-method') === activeMethod;
                t.classList.toggle('payment-tab-active', isActive);
                const label = t.querySelector('.payment-tab-label');
                if (label) label.classList.toggle('payment-tab-label-muted', !isActive);
                const check = t.querySelector('.payment-tab-check');
                if (check) check.hidden = !isActive;
            });

            document.getElementById('panel-tarjeta').hidden = activeMethod !== 'tarjeta';
            document.getElementById('panel-mercadopago').hidden = activeMethod !== 'mercadopago';
            document.getElementById('panel-transferencia').hidden = activeMethod !== 'transferencia';
            evaluatePaymentForm(null);
        });
    });

    // Confirmación final de pago y creación de la Orden en localStorage
    const payBtn = document.getElementById('btn-confirm-payment');
    if (payBtn) {
        payBtn.addEventListener('click', () => {
            if (activeMethod === 'tarjeta') {
                ['numero', 'titular', 'vencimiento', 'cvv'].forEach((k) => (touched[k] = true));
            } else if (activeMethod === 'mercadopago') {
                touched.mpCuenta = true;
            } else {
                touched.comprobante = true;
            }

            if (!evaluatePaymentForm(null)) {
                const statusEl = document.getElementById('payment-status-msg');
                if (statusEl) {
                    statusEl.className = 'form-status-msg form-status-error';
                    statusEl.textContent = '⚠ Por favor corrige los campos marcados en rojo antes de confirmar el pago.';
                }
                return;
            }

            const cuotasVal = cardInputs.cuotas ? cardInputs.cuotas.value : '1';
            const finalTotal = activeMethod === 'tarjeta' && cuotasVal === '6' ? cuota6 * 6 : summary.total;
            const digits = cardInputs.numero.value.replace(/\D/g, '');
            const last4 = digits.slice(-4) || '8842';
            const brand = document.getElementById('card-brand-badge')?.textContent || 'Visa';

            let medioPagoResumen = `${brand} terminada en ${last4}`;
            let medioPagoDetalle = `Pago en ${cuotasVal} ${cuotasVal === '1' ? 'cuota' : 'cuotas'} · ${window.PulsoStore.formatARS(finalTotal)} ARS`;

            if (activeMethod === 'mercadopago') {
                medioPagoResumen = 'Mercado Pago (Dinero en cuenta)';
                medioPagoDetalle = `Cuenta: ${cardInputs.mpCuenta.value.trim()} · ${window.PulsoStore.formatARS(finalTotal)} ARS`;
            } else if (activeMethod === 'transferencia') {
                medioPagoResumen = 'Transferencia Inmediata';
                medioPagoDetalle = `Comprobante #${cardInputs.comprobante.value.trim()} · ${window.PulsoStore.formatARS(finalTotal)} ARS`;
            }

            const randNum = Math.floor(1000 + Math.random() * 9000);
            const orderCode = `#PT-2026-${randNum}`;
            const qrIdBase = `${evento.codigoPrefijo || 'PT-TICK'}-${String(randNum).slice(0, 4)}`;

            // Construir lista individual de entradas (para navegar Pase 1 de N, Pase 2 de N en ticket.html)
            const pases = [];
            summary.items.forEach((item) => {
                item.asientos.forEach((asientoNum, idx) => {
                    pases.push({
                        numeroPase: pases.length + 1,
                        sectorNombre: item.sector.nombre,
                        fila: item.fila,
                        asiento: asientoNum,
                        puerta: item.sector.puerta || evento.puertaAcceso,
                        idTicket: `${qrIdBase}-${pases.length + 1}`,
                        qrId: `${qrIdBase}-${pases.length + 1}`
                    });
                });
            });

            const newOrder = {
                codigo: orderCode,
                fechaCompraISO: new Date().toISOString(),
                eventoId: evento.id,
                eventoTitulo: evento.titulo,
                eventoTituloDetalle: evento.tituloDetalle,
                eventoFecha: `${evento.fechaDetalle} · ${evento.horaShow}`,
                eventoHoraPuertas: evento.horaPuertas,
                eventoRecinto: evento.recinto,
                eventoDireccion: evento.direccion,
                eventoPuerta: evento.puertaAcceso,
                eventoImagen: evento.imagenCard,
                cantidadTotal: summary.totalEntradas,
                sectorResumen: sectorResumen,
                ubicacionDetalle: ubicacionDetalle,
                titularNombre: comprador.nombre,
                titularDni: comprador.dni,
                titularEmail: comprador.email,
                medioPagoLabel: medioPagoResumen,
                medioPagoSub: medioPagoDetalle,
                medioPagoResumen: medioPagoResumen,
                medioPagoDetalle: medioPagoDetalle,
                subtotal: summary.subtotal,
                cargoServicio: summary.cargoServicio,
                total: finalTotal,
                pases: pases
            };

            window.PulsoStore.saveOrder(newOrder);
            window.location.href = `./confirmacion.html?orden=${encodeURIComponent(orderCode)}`;
        });
    }

    evaluatePaymentForm(null);
});
