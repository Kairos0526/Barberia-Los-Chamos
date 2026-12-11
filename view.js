/* VISTA (MVC) - Barbería Los Chamos (Mesetas, Meta) */
class BarberiaView {
  constructor() {
    this.animPausada = false;
    this.elementoActivo = 'sillón';
    this._iniciarEscena3D();
  }

  renderLogoPapa(logoUrl) {
    const slot = document.getElementById('logo-papa-slot');
    if (!slot) return;
    const src = (logoUrl && logoUrl.trim()) ? logoUrl.trim() : './icon-192.png';
    slot.innerHTML = `<img src="${this._esc(src)}" alt="Logo Barbería Los Chamos">`;
  }

  formatoCOP(valor) {
    return '$ ' + Number(valor || 0).toLocaleString('es-CO') + ' COP';
  }

  formatearFechaEspanol(fechaISO) {
    if (!fechaISO || !/^\d{4}-\d{2}-\d{2}$/.test(fechaISO)) return fechaISO || '';
    const meses = [
      'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
      'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
    ];
    const [anio, mesStr, diaStr] = fechaISO.split('-');
    return `${Number(diaStr)} de ${meses[Number(mesStr) - 1] || ''} de ${anio}`;
  }

  formatearFechaCorta(fechaISO) {
    if (!fechaISO || !/^\d{4}-\d{2}-\d{2}$/.test(fechaISO)) return fechaISO || '';
    const meses = [
      'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
      'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
    ];
    const [, mesStr, diaStr] = fechaISO.split('-');
    return `${Number(diaStr)} de ${meses[Number(mesStr) - 1] || ''}`;
  }

  etiquetaDinamicaFecha(fechaISO, hoyISO) {
    if (!fechaISO) return '';
    if (fechaISO === hoyISO) {
      const [, m, d] = fechaISO.split('-');
      return `Hoy (${Number(d)}/${Number(m)})`;
    }
    const hoyDate = new Date(hoyISO + 'T12:00:00');
    const mananaDate = new Date(hoyDate);
    mananaDate.setDate(mananaDate.getDate() + 1);
    const mananaISO = `${mananaDate.getFullYear()}-${String(mananaDate.getMonth() + 1).padStart(2, '0')}-${String(mananaDate.getDate()).padStart(2, '0')}`;
    const [, m, d] = fechaISO.split('-');
    if (fechaISO === mananaISO) {
      return `Mañana (${Number(d)}/${Number(m)})`;
    }
    return `${Number(d)}/${Number(m)}`;
  }

  etiquetaSubpanelDiaAdmin(fechaISO, hoyISO) {
    if (!fechaISO || !/^\d{4}-\d{2}-\d{2}$/.test(fechaISO)) {
      return fechaISO || 'Fecha sin especificar';
    }
    const diasSemana = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const dt = new Date(fechaISO + 'T12:00:00');
    const nombreDia = diasSemana[dt.getDay()] || '';
    const fechaCorta = this.formatearFechaCorta(fechaISO);

    if (fechaISO === hoyISO) {
      return `Hoy · ${nombreDia} ${fechaCorta}`;
    }
    if (hoyISO && /^\d{4}-\d{2}-\d{2}$/.test(hoyISO)) {
      const hoyDate = new Date(hoyISO + 'T12:00:00');
      const mananaDate = new Date(hoyDate);
      mananaDate.setDate(mananaDate.getDate() + 1);
      const mananaISO = `${mananaDate.getFullYear()}-${String(mananaDate.getMonth() + 1).padStart(2, '0')}-${String(mananaDate.getDate()).padStart(2, '0')}`;
      if (fechaISO === mananaISO) {
        return `Mañana · ${nombreDia} ${fechaCorta}`;
      }
    }
    return `${nombreDia} ${fechaCorta}`;
  }

  cambiarPestaña(vista) {
    const esAdmin = vista === 'admin';
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.setAttribute('aria-selected', !esAdmin && btn.dataset.vista === vista ? 'true' : 'false');
    });
    const btnAdmin = document.getElementById('btn-ir-admin');
    if (btnAdmin) btnAdmin.classList.toggle('activo', esAdmin);

    document.getElementById('vista-reservar').hidden = vista !== 'reservar';
    document.getElementById('vista-citas').hidden = vista !== 'citas';
    document.getElementById('vista-admin').hidden = vista !== 'admin';
  }

  notificar(mensaje) {
    const el = document.getElementById('notificacion');
    el.textContent = mensaje;
    el.classList.add('visible');
    clearTimeout(this._relojNotif);
    this._relojNotif = setTimeout(() => el.classList.remove('visible'), 3600);
  }

  abrirGuiaInstalar() {
    const m = document.getElementById('modal-guia-instalar');
    if (m) m.hidden = false;
  }

  cerrarGuiaInstalar() {
    const m = document.getElementById('modal-guia-instalar');
    if (m) m.hidden = true;
  }

  abrirOpcionesInstalar() {
    const m = document.getElementById('modal-opciones-instalar');
    if (m) m.hidden = false;
  }

  cerrarOpcionesInstalar() {
    const m = document.getElementById('modal-opciones-instalar');
    if (m) m.hidden = true;
  }

  renderAvisos(estado) {
    const cont = document.getElementById('banner-avisos');
    const items = [];
    if (estado.cerradoHoy) {
      items.push({ clase: 'alerta-roja', texto: 'Hoy no trabajamos · Agenda cerrada por el día de hoy.' });
    }
    if (estado.descuento && estado.descuento.activo && estado.descuento.porcentaje > 0) {
      const idsDesc = estado.descuento.serviciosIds || [];
      const nombresDesc = (estado.servicios || [])
        .filter(s => idsDesc.includes(s.id))
        .map(s => s.nombre);

      if (nombresDesc.length > 0) {
        const detalleCortes = nombresDesc.length === (estado.servicios || []).length
          ? 'en todos los servicios'
          : `en: ${nombresDesc.join(', ')}`;
        items.push({
          clase: 'alerta-roja',
          texto: `${estado.descuento.titulo}: ${estado.descuento.porcentaje}% de descuento ${detalleCortes}.`
        });
      }
    }
    (estado.avisos || []).forEach(av => {
      items.push({ clase: '', texto: av.texto });
    });
    cont.innerHTML = items.map(it => `<div class="aviso-item ${it.clase}">${this._esc(it.texto)}</div>`).join('');
  }

  renderTurnoExpressHoy(express) {
    const cont = document.getElementById('caja-turno-express');
    if (!cont) return;
    if (!express) {
      cont.hidden = true;
      cont.innerHTML = '';
      return;
    }
    cont.hidden = false;
    cont.innerHTML = `
      <button type="button" id="btn-reservar-express" class="btn-express-turno">
        <div>
          <span class="express-badge"><span class="express-dot"></span> TURNO LIBRE HOY</span>
          <span class="express-titulo">¡Hoy a las ${this._esc(express.hora)} está libre con ${this._esc(express.barbero.nombre)}!</span>
          <span class="express-sub">Toca aquí para apartar este horario automáticamente</span>
        </div>
        <span class="express-cta">Apartar ya</span>
      </button>
    `;
  }

  renderDestinosWhatsApp(destinos) {
    const sel = document.getElementById('sel-destino');
    sel.innerHTML = destinos.map((d, idx) =>
      `<option value="${idx}">${this._esc(d.etiqueta)}</option>`
    ).join('');
  }

  renderServicios(servicios, seleccionadoId, model) {
    const cont = document.getElementById('lista-servicios');
    const desc = model.estado.descuento;
    cont.innerHTML = servicios.map(s => {
      const finalPrecio = model.obtenerPrecioFinal(s.precio, s.id);
      const tieneDesc = finalPrecio < s.precio;
      const activa = s.id === seleccionadoId ? 'activa' : '';
      return `
        <button type="button" class="opcion-card ${activa}" data-servicio="${this._esc(s.id)}">
          <span class="opcion-titulo">
            <span>${this._esc(s.nombre)}</span>
            ${tieneDesc ? `<span class="badge-promo-mini">-${Number(desc.porcentaje)}%</span>` : ''}
          </span>
          <span class="opcion-meta">Duración aprox. ${this._esc(s.duracion)} · +5 min margen</span>
          <span class="precio-tag">
            ${tieneDesc ? `<span class="precio-tachado">${this._esc(this.formatoCOP(s.precio))}</span>` : ''}
            ${this._esc(this.formatoCOP(finalPrecio))}
          </span>
        </button>
      `;
    }).join('');
  }

  renderCalendarioInteractivo(anio, mesZero, fechaSeleccionadaISO, hoyISO, barberoId, model) {
    const meses = [
      'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
      'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
    ];
    const titulo = document.getElementById('cal-mes-titulo');
    const pill = document.getElementById('fecha-legible');
    const grid = document.getElementById('cal-dias-grid');

    if (titulo) titulo.textContent = `${meses[mesZero]} ${anio}`;
    if (pill) {
      const texto = this.formatearFechaCorta(fechaSeleccionadaISO);
      pill.textContent = fechaSeleccionadaISO === hoyISO ? `Hoy, ${texto}` : texto;
    }
    if (!grid) return;

    const primerDiaSemana = new Date(anio, mesZero, 1).getDay();
    const offsetLunes = (primerDiaSemana + 6) % 7;
    const diasEnMes = new Date(anio, mesZero + 1, 0).getDate();

    const celdas = [];
    for (let i = 0; i < offsetLunes; i++) {
      celdas.push(`<span class="cal-vacio"></span>`);
    }

    const pad = n => String(n).padStart(2, '0');
    for (let dia = 1; dia <= diasEnMes; dia++) {
      const iso = `${anio}-${pad(mesZero + 1)}-${pad(dia)}`;
      const esPasado = iso < hoyISO;
      const noLaborable = model.esDiaNoLaborable(iso, hoyISO, barberoId);
      const esHoy = iso === hoyISO;
      const esSel = iso === fechaSeleccionadaISO;

      const clases = ['cal-dia-btn'];
      if (esHoy) clases.push('hoy');
      if (esSel && !noLaborable && !esPasado) clases.push('seleccionado');
      if (noLaborable) clases.push('no-laborable');
      else if (esPasado) clases.push('pasado');

      const deshabilitado = esPasado || noLaborable;
      const titleAttr = model.esMartesDescanso(iso)
        ? 'Descanso fijo todos los martes'
        : (noLaborable ? 'No disponible en esta fecha' : (esPasado ? 'Fecha pasada' : this.formatearFechaEspanol(iso)));

      celdas.push(`
        <button type="button" class="${clases.join(' ')}" data-cal-fecha="${iso}"
                title="${this._esc(titleAttr)}" ${deshabilitado ? 'disabled' : ''}>
          ${dia}
        </button>
      `);
    }

    grid.innerHTML = celdas.join('');
  }

  renderCalendarioAdminLote(anio, mesZero, hoyISO, alcance, fechasPreseleccionadasSet, model) {
    const meses = [
      'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
      'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
    ];
    const titulo = document.getElementById('admin-cal-mes-titulo');
    const grid = document.getElementById('admin-cal-dias-grid');
    const btnLote = document.getElementById('btn-bloquear-lote');

    if (titulo) titulo.textContent = `${meses[mesZero]} ${anio}`;
    if (btnLote) {
      btnLote.textContent = `Bloquear días seleccionados (${fechasPreseleccionadasSet.size})`;
    }
    if (!grid) return;

    const primerDiaSemana = new Date(anio, mesZero, 1).getDay();
    const offsetLunes = (primerDiaSemana + 6) % 7;
    const diasEnMes = new Date(anio, mesZero + 1, 0).getDate();

    const celdas = [];
    for (let i = 0; i < offsetLunes; i++) {
      celdas.push(`<span class="cal-vacio"></span>`);
    }

    const pad = n => String(n).padStart(2, '0');
    const bloqueadosGeneral = model.estado.diasBloqueados || [];

    for (let dia = 1; dia <= diasEnMes; dia++) {
      const iso = `${anio}-${pad(mesZero + 1)}-${pad(dia)}`;
      const esPasado = iso < hoyISO;
      const yaBloqueado = bloqueadosGeneral.includes(iso) || model.esMartesDescanso(iso);
      const preseleccionado = fechasPreseleccionadasSet.has(iso);

      const clases = ['cal-dia-btn'];
      if (iso === hoyISO) clases.push('hoy');
      if (yaBloqueado) clases.push('no-laborable');
      else if (preseleccionado) clases.push('preseleccionado');
      else if (esPasado) clases.push('pasado');

      const deshabilitado = esPasado || yaBloqueado;
      celdas.push(`
        <button type="button" class="${clases.join(' ')}" data-admin-cal-fecha="${iso}"
                ${deshabilitado ? 'disabled' : ''}>
          ${dia}
        </button>
      `);
    }

    grid.innerHTML = celdas.join('');
  }

  renderHorarios(franjas, fechaISO, hoyISO, barberoId, horaSeleccionada, model) {
    const cont = document.getElementById('franjas-horarias');
    const noDisponible = model.esBarberoNoDisponibleEnFecha(barberoId, fechaISO, hoyISO);

    if (noDisponible) {
      cont.innerHTML = `<p class="paso-sub">No hay turnos disponibles para este día (martes descanso o día cerrado).</p>`;
      return;
    }

    cont.innerHTML = Object.entries(franjas).map(([nombreFranja, horas]) => {
      const btns = horas.map(h => {
        const ocupada = model.estaHoraOcupada(fechaISO, barberoId, h);
        const subtexto = ocupada ? 'Apartada' : 'El Chamo libre';
        const sel = !ocupada && h === horaSeleccionada ? 'seleccionada' : '';
        return `
          <button type="button" class="hora-btn ${sel} ${ocupada ? 'ocupada' : ''}"
                  data-hora="${h}" ${ocupada ? 'disabled' : ''}>
            <span class="hora-titulo">${h}</span>
            <span class="hora-sub">${this._esc(subtexto)}</span>
          </button>
        `;
      }).join('');
      return `
        <div class="franja-grupo">
          <h3>${this._esc(nombreFranja)}</h3>
          <div class="horas-grid">${btns}</div>
        </div>
      `;
    }).join('');
  }

  renderResumen(servicio, barbero, fechaISO, hora, precioFinal) {
    const el = document.getElementById('resumen-seleccion');
    if (!servicio || !fechaISO || !hora) {
      el.textContent = 'Selecciona servicio, fecha y hora para ver el resumen.';
      return;
    }
    const nombreBarbero = barbero ? barbero.nombre : 'Barbero El Chamo';
    el.innerHTML = `<strong>${this._esc(servicio.nombre)}</strong> (${this._esc(servicio.duracion)}) con <strong>${this._esc(nombreBarbero)}</strong> · <strong>${this._esc(this.formatearFechaCorta(fechaISO))}</strong> a las <strong>${this._esc(hora)}</strong> · Total: <strong class="precio-tag">${this._esc(this.formatoCOP(precioFinal))}</strong>`;
  }

  _tarjetaCitaHTML(c, esAdmin) {
    const cancelada = c.estado === 'Cancelada';
    return `
      <div class="cita-card">
        <div>
          <div><strong>${this._esc(c.clienteNombre)}</strong> · ${this._esc(c.servicioNombre)}</div>
          <div class="opcion-meta">${this._esc(c.barberoNombre || 'Barbero El Chamo')} · ${this._esc(this.formatearFechaCorta(c.fecha))} · ${this._esc(c.hora)} · ${this._esc(this.formatoCOP(c.precioFinal))}</div>
          <div class="opcion-meta">Pago: ${this._esc(c.metodoPago)} · Código: ${this._esc(c.id)}</div>
        </div>
        <div class="acciones-mini">
          <span class="pill-estado ${cancelada ? 'cancelada' : ''}">${this._esc(c.estado)}</span>
          <button type="button" class="btn-chip" data-ver-cita="${this._esc(c.id)}">Comprobante</button>
          ${esAdmin && !cancelada ? `<button type="button" class="btn-primario" data-admin-cancelar="${this._esc(c.id)}">Cancelar</button>` : ''}
        </div>
      </div>
    `;
  }

  _ordenarCitasPorHora(lista) {
    return [...(lista || [])].sort((a, b) => {
      const ha = String(a.hora || '');
      const hb = String(b.hora || '');
      if (ha !== hb) return ha.localeCompare(hb);
      return String(a.id || '').localeCompare(String(b.id || ''));
    });
  }

  renderListaCitas(citas, destinoId, esAdmin = false, hoyISO = '') {
    const cont = document.getElementById(destinoId);
    if (!citas.length) {
      cont.innerHTML = `<p class="paso-sub">${esAdmin ? 'No hay citas registradas.' : 'No tienes citas en esta sesión o busca por tu código arriba.'}</p>`;
      return;
    }

    if (!esAdmin) {
      cont.innerHTML = citas.map(c => this._tarjetaCitaHTML(c, false)).join('');
      return;
    }

    const estados = ['Pendiente', 'Confirmada', 'Cancelada'];
    const titulosEstado = {
      Pendiente: 'Pendientes',
      Confirmada: 'Confirmadas',
      Cancelada: 'Canceladas'
    };

    const bloques = estados.map(est => {
      const delEstado = citas.filter(c => c.estado === est);
      let htmlContenidoEstado = '';

      if (est === 'Confirmada') {
        const confirmadasOrdenadas = [...delEstado].sort((a, b) => {
          const fa = String(a.fecha || '');
          const fb = String(b.fecha || '');
          if (fa !== fb) return fa.localeCompare(fb);
          const ha = String(a.hora || '');
          const hb = String(b.hora || '');
          return ha.localeCompare(hb);
        });
        htmlContenidoEstado = confirmadasOrdenadas.length
          ? confirmadasOrdenadas.map(c => this._tarjetaCitaHTML(c, true)).join('')
          : '<p class="paso-sub">Sin citas en confirmadas.</p>';
      } else {
        const porFecha = {};
        delEstado.forEach(c => {
          const keyFecha = c.fecha || 'sin-fecha';
          if (!porFecha[keyFecha]) porFecha[keyFecha] = [];
          porFecha[keyFecha].push(c);
        });
        const fechasOrdenadas = Object.keys(porFecha).sort();

        htmlContenidoEstado = fechasOrdenadas.length
          ? fechasOrdenadas.map(f => {
              const citasDiaOrdenadas = this._ordenarCitasPorHora(porFecha[f]);
              const etiquetaDia = f === 'sin-fecha' ? 'Fecha sin especificar' : this.etiquetaSubpanelDiaAdmin(f, hoyISO);
              const numDia = /^\d{4}-\d{2}-\d{2}$/.test(f) ? Number(f.split('-')[2]) : '•';
              return `
                <details class="admin-dia-details" name="admin-dias-${est.toLowerCase()}">
                  <summary class="admin-dia-summary">
                    <span class="admin-dia-izq">
                      <span class="admin-dia-pill-num">${numDia}</span>
                      <span class="admin-dia-nombre">${this._esc(etiquetaDia)}</span>
                    </span>
                    <span class="admin-dia-der">
                      <span class="admin-dia-count">${citasDiaOrdenadas.length} ${citasDiaOrdenadas.length === 1 ? 'cita' : 'citas'}</span>
                      <span class="admin-chevron" aria-hidden="true">▾</span>
                    </span>
                  </summary>
                  <div class="admin-dia-body">
                    ${citasDiaOrdenadas.map(c => this._tarjetaCitaHTML(c, true)).join('')}
                  </div>
                </details>
              `;
            }).join('')
          : `<p class="paso-sub">Sin citas en ${titulosEstado[est].toLowerCase()}.</p>`;
      }

      const abrirCategoriaPorDefecto = est === 'Pendiente' && delEstado.length > 0 ? ' open' : '';
      return `
        <details class="admin-estado-details"${abrirCategoriaPorDefecto}>
          <summary class="admin-estado-summary">
            <span class="admin-estado-izq">
              <h4 class="admin-estado-titulo">${titulosEstado[est]}</h4>
            </span>
            <span class="admin-estado-der">
              <span class="admin-estado-badge">${delEstado.length}</span>
              <span class="admin-chevron" aria-hidden="true">▾</span>
            </span>
          </summary>
          <div class="admin-estado-body">
            ${htmlContenidoEstado}
          </div>
        </details>
      `;
    });

    cont.innerHTML = bloques.join('');
  }

  renderPanelAdmin(estado, hoyISO, adminCalAnio, adminCalMes, alcanceBloqueo, fechasPreseleccionadasSet, model) {
    document.getElementById('chk-cerrado-hoy').checked = Boolean(estado.cerradoHoy);
    document.getElementById('chk-descuento-activo').checked = Boolean(estado.descuento.activo);
    document.getElementById('inp-desc-titulo').value = estado.descuento.titulo || '';
    document.getElementById('inp-desc-pct').value = estado.descuento.porcentaje || 0;

    const selAlcance = document.getElementById('sel-alcance-bloqueo');
    if (selAlcance) {
      selAlcance.innerHTML = `<option value="todos">Barbero El Chamo / Toda la barbería</option>`;
      selAlcance.value = 'todos';
    }

    this.renderCalendarioAdminLote(adminCalAnio, adminCalMes, hoyISO, 'todos', fechasPreseleccionadasSet, model);

    document.getElementById('toggles-barberos').innerHTML = estado.barberos.map(b => `
      <div class="toggle-barbero-card">
        <span><strong>${this._esc(b.nombre)}</strong></span>
        <label class="switch-row">
          <input type="checkbox" data-toggle-barbero="${this._esc(b.id)}" ${b.activoHoy ? 'checked' : ''}>
          <span>Trabaja hoy</span>
        </label>
      </div>
    `).join('');

    const contBloq = document.getElementById('lista-dias-bloqueados');
    const chips = [];

    (estado.diasBloqueados || []).forEach(iso => {
      chips.push(`
        <span class="chip-dia-bloqueado">
          <span>Bloqueado · ${this._esc(this.formatearFechaEspanol(iso))}</span>
          <button type="button" data-desbloquear-dia="${this._esc(iso)}" data-desbloquear-alcance="todos" title="Habilitar día">✕</button>
        </span>
      `);
    });

    contBloq.innerHTML = chips.length
      ? chips.join('')
      : `<p class="paso-sub">Martes es descanso fijo automático. No hay días extra bloqueados.</p>`;

    document.getElementById('lista-servicios-admin').innerHTML = (estado.servicios || []).map(s => `
      <div class="servicio-admin-row" data-serv-row="${this._esc(s.id)}">
        <div class="servicio-admin-inputs">
          <input type="text" data-serv-nombre value="${this._esc(s.nombre)}" aria-label="Nombre del servicio">
          <input type="number" min="0" step="1000" data-serv-precio value="${Number(s.precio)}" aria-label="Precio COP">
          <input type="text" data-serv-duracion value="${this._esc(s.duracion)}" aria-label="Duración">
        </div>
        <div class="acciones-mini">
          <button type="button" class="btn-chip" data-guardar-servicio="${this._esc(s.id)}">Guardar cambios</button>
          <button type="button" class="btn-chip btn-peligro" data-eliminar-servicio="${this._esc(s.id)}">Quitar</button>
        </div>
      </div>
    `).join('');

    const idsDesc = new Set(estado.descuento.serviciosIds || []);
    document.getElementById('lista-desc-servicios').innerHTML = (estado.servicios || []).map(s => {
      const marcado = idsDesc.has(s.id);
      return `
        <label class="chip-servicio-check ${marcado ? 'seleccionado' : ''}">
          <input type="checkbox" data-desc-servicio="${this._esc(s.id)}" ${marcado ? 'checked' : ''}>
          <span>${this._esc(s.nombre)}</span>
        </label>
      `;
    }).join('');

    document.getElementById('lista-avisos-admin').innerHTML = (estado.avisos || []).map(av => `
      <li class="aviso-admin-item">
        <span>${this._esc(av.texto)}</span>
        <button type="button" class="btn-chip" data-borrar-aviso="${this._esc(av.id)}">Quitar</button>
      </li>
    `).join('');
  }

  _puedeConfirmarAsistenciaAhora(cita) {
    if (!cita || cita.estado === 'Cancelada' || cita.estado === 'Confirmada' || cita.confirmadaCliente) {
      return { habilitado: false, motivo: '' };
    }
    const partesFecha = String(cita.fecha || '').split('-').map(Number);
    const partesHora = String(cita.hora || '').split(':').map(Number);
    if (partesFecha.length !== 3 || partesHora.length < 2) {
      return { habilitado: false, motivo: 'Disponible 10 min antes de tu cita.' };
    }
    const [y, m, d] = partesFecha;
    const [hh, mm] = partesHora;
    if ([y, m, d, hh, mm].some(Number.isNaN)) {
      return { habilitado: false, motivo: 'Disponible 10 min antes de tu cita.' };
    }
    const inicioMs = new Date(y, m - 1, d, hh, mm, 0).getTime();
    const ventanaMs = ((typeof CONFIG_BARBERIA !== 'undefined' && CONFIG_BARBERIA.ventanaConfirmacionMin) || 10) * 60 * 1000;
    const msRestantes = inicioMs - Date.now();
    if (msRestantes <= ventanaMs && msRestantes > 0) {
      return { habilitado: true, motivo: 'Ya puedes confirmar tu asistencia.' };
    }
    if (msRestantes <= 0) {
      return { habilitado: false, motivo: 'La ventana de confirmación ya venció.' };
    }
    return { habilitado: false, motivo: 'Se habilita 10 min antes de tu cita.' };
  }

  abrirComprobante(cita) {
    if (!cita) return;
    const estadoConf = this._puedeConfirmarAsistenciaAhora(cita);
    document.getElementById('contenido-comprobante').innerHTML = `
      <div><strong>Código:</strong> ${this._esc(cita.id)}</div>
      <div><strong>Cliente:</strong> ${this._esc(cita.clienteNombre)} (${this._esc(cita.clienteTelefono)})</div>
      <div><strong>Servicio:</strong> ${this._esc(cita.servicioNombre)} (${this._esc(cita.servicioDuracion || '')}) · ${this._esc(this.formatoCOP(cita.precioFinal))}</div>
      <div><strong>Barbero:</strong> ${this._esc(cita.barberoNombre || 'Barbero El Chamo')}</div>
      <div><strong>Fecha y hora:</strong> ${this._esc(this.formatearFechaEspanol(cita.fecha))} · ${this._esc(cita.hora)}</div>
      <div><strong>Método de pago:</strong> ${this._esc(cita.metodoPago)}</div>
      <div><strong>Estado:</strong> ${this._esc(cita.estado)}</div>
      <div class="paso-sub">${estadoConf.motivo ? this._esc(estadoConf.motivo) + ' · ' : ''}Barbería Los Chamos · Mesetas, Meta.</div>
    `;
    const btnConf = document.getElementById('btn-confirmar-asistencia-modal');
    if (btnConf) {
      btnConf.disabled = !estadoConf.habilitado;
      btnConf.title = estadoConf.motivo || '';
    }
    document.getElementById('btn-cancelar-cita-modal').disabled = cita.estado === 'Cancelada';
    document.getElementById('modal-comprobante').hidden = false;
  }

  cerrarComprobante() {
    document.getElementById('modal-comprobante').hidden = true;
  }

  _esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  _iniciarEscena3D() {
    const canvas = document.getElementById('escena-barberia');
    const btnPausa = document.getElementById('btn-pausar');
    const infoEl = document.getElementById('escena-info');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');

    const objetos = [
      { id: 'barber pole', baseX: -225, baseY: 4, baseZ: 34, nota: 'Barber pole holográfico 3D · Rojo, blanco y azul en giro' },
      { id: 'sillón', baseX: -88, baseY: 12, baseZ: 10, nota: 'Sillón holográfico 3D · Butaca negra con acentos rojos' },
      { id: 'clipper', baseX: 46, baseY: -8, baseZ: 48, nota: 'Clipper holográfico 3D · Cabezal robusto y línea de corte' },
      { id: 'tijeras', baseX: 168, baseY: 10, baseZ: -14, nota: 'Tijeras holográficas 3D · Hojas oscuras con filo brillante' },
      { id: 'peine', baseX: 258, baseY: -4, baseZ: 34, nota: 'Peine holográfico 3D · Estructura sólida negro y rojo' }
    ];

    let rotY = 0;
    let rotX = 0.16;
    let arrastrando = false;
    let ultimoX = 0;
    let ultimoY = 0;
    let pulso = 0;
    let ultimoTs = null;

    const proyectar = (x, y, z) => {
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      let rx = x * cosY - z * sinY;
      let rz = x * sinY + z * cosY;

      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const ry = y * cosX - rz * sinX;
      rz = y * sinX + rz * cosX;

      const fov = 420;
      const escala = fov / (fov + rz + 165);
      return {
        x: canvas.width * 0.5 + rx * escala,
        y: canvas.height * 0.55 + ry * escala,
        escala,
        z: rz
      };
    };

    canvas.addEventListener('pointerdown', e => {
      arrastrando = true;
      ultimoX = e.clientX;
      ultimoY = e.clientY;
    });

    window.addEventListener('pointermove', e => {
      if (!arrastrando) return;
      const dx = e.clientX - ultimoX;
      const dy = e.clientY - ultimoY;
      ultimoX = e.clientX;
      ultimoY = e.clientY;
      rotY += dx * 0.008;
      rotX = Math.max(-0.35, Math.min(0.45, rotX + dy * 0.005));
    });

    window.addEventListener('pointerup', () => {
      arrastrando = false;
    });

    canvas.addEventListener('click', e => {
      const rect = canvas.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const sy = ((e.clientY - rect.top) / rect.height) * canvas.height;
      let elegido = null;
      let menorDist = 58;
      objetos.forEach(o => {
        const p = proyectar(o.baseX, o.baseY, o.baseZ);
        const dist = Math.hypot(sx - p.x, sy - p.y);
        if (dist < menorDist) {
          menorDist = dist;
          elegido = o;
        }
      });
      if (elegido) {
        this.elementoActivo = elegido.id;
        pulso = 1;
        infoEl.textContent = elegido.nota;
      } else {
        pulso = 0.6;
      }
    });

    if (btnPausa) {
      btnPausa.addEventListener('click', () => {
        this.animPausada = !this.animPausada;
        btnPausa.textContent = this.animPausada ? 'Reanudar' : 'Pausar';
      });
    }

    const dibujarAnilloBase = (ctx, p, t, rx, colorHex = '#60a5fa', offsetY = 52) => {
      ctx.save();
      ctx.translate(p.x, p.y + offsetY * p.escala);
      ctx.scale(p.escala, p.escala);

      const coneGrad = ctx.createLinearGradient(0, 0, 0, -48);
      coneGrad.addColorStop(0, 'rgba(96, 165, 250, 0.16)');
      coneGrad.addColorStop(1, 'rgba(96, 165, 250, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.82, 0);
      ctx.lineTo(rx * 0.82, 0);
      ctx.lineTo(rx * 0.55, -48);
      ctx.lineTo(-rx * 0.55, -48);
      ctx.closePath();
      ctx.fill();

      const ringScale = 1 + Math.sin(t * 2.4) * 0.05;
      ctx.strokeStyle = colorHex;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * ringScale, rx * 0.28 * ringScale, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#e11d48';
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 0.62, rx * 0.18, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    };

    const dibujarBarberPole3D = (ctx, p, t, activo) => {
      dibujarAnilloBase(ctx, p, t, 28, '#60a5fa', 60);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(p.escala, p.escala);
      if (activo) {
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 22;
      }

      const capGrad = ctx.createLinearGradient(-21, 0, 21, 0);
      capGrad.addColorStop(0, '#0f172a');
      capGrad.addColorStop(0.5, '#334155');
      capGrad.addColorStop(1, '#090d16');
      ctx.fillStyle = capGrad;
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.roundRect(-20, -61, 40, 10, 5);
      ctx.roundRect(-20, 50, 40, 10, 5);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.rect(-16, -51, 32, 101);
      ctx.clip();

      const periodo = 36;
      const off = ((t * 14) % periodo + periodo) % periodo;
      const colores = ['#e11d48', '#f8fafc', '#2563eb'];
      for (let y = -96; y <= 96; y += 12) {
        const idx = (((Math.round(y / 12)) % 3) + 3) % 3;
        ctx.fillStyle = colores[idx];
        ctx.beginPath();
        ctx.moveTo(-26, y + off);
        ctx.lineTo(26, y - 9 + off);
        ctx.lineTo(26, y + 3 + off);
        ctx.lineTo(-26, y + 12 + off);
        ctx.closePath();
        ctx.fill();
      }

      const cylShade = ctx.createLinearGradient(-16, 0, 16, 0);
      cylShade.addColorStop(0, 'rgba(2, 6, 23, 0.56)');
      cylShade.addColorStop(0.32, 'rgba(255, 255, 255, 0.22)');
      cylShade.addColorStop(0.68, 'rgba(15, 23, 42, 0.14)');
      cylShade.addColorStop(1, 'rgba(2, 6, 23, 0.64)');
      ctx.fillStyle = cylShade;
      ctx.fillRect(-16, -51, 32, 101);
      ctx.restore();

      ctx.strokeStyle = 'rgba(125, 211, 252, 0.78)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-16, -51, 32, 101);

      ctx.restore();
    };

    const dibujarSillon3D = (ctx, p, t, activo) => {
      dibujarAnilloBase(ctx, p, t, 36, '#e11d48', 46);
      ctx.save();
      const flotarY = Math.sin(t * 1.1) * 2.4;
      const balanceX = Math.cos(t * 0.65) * 1.2;
      ctx.translate(p.x + balanceX, p.y + flotarY);
      ctx.scale(p.escala, p.escala);
      if (activo) {
        ctx.shadowColor = '#e11d48';
        ctx.shadowBlur = 22;
      }

      ctx.fillStyle = '#090d16';
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(2, 37, 30, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-5, 15, 10, 21);

      ctx.fillStyle = '#07090f';
      ctx.beginPath();
      ctx.roundRect(-17, -42, 39, 27, 7);
      ctx.fill();

      const backGrad = ctx.createLinearGradient(-22, -44, 16, -16);
      backGrad.addColorStop(0, '#2d3748');
      backGrad.addColorStop(0.6, '#121826');
      backGrad.addColorStop(1, '#080b12');
      ctx.fillStyle = backGrad;
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-22, -43, 38, 26, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#07090f';
      ctx.beginPath();
      ctx.roundRect(-21, -13, 52, 29, 8);
      ctx.fill();

      const seatGrad = ctx.createLinearGradient(-28, -16, 22, 13);
      seatGrad.addColorStop(0, '#273043');
      seatGrad.addColorStop(0.5, '#111622');
      seatGrad.addColorStop(1, '#07090e');
      ctx.fillStyle = seatGrad;
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-28, -15, 50, 27, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.roundRect(-24, -4, 42, 6, 3);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#60a5fa';
      ctx.beginPath();
      ctx.roundRect(-31, -21, 8, 21, 4);
      ctx.roundRect(17, -21, 8, 21, 4);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    };

    const dibujarClipper3D = (ctx, p, t, activo) => {
      dibujarAnilloBase(ctx, p, t, 25, '#60a5fa', 46);
      ctx.save();
      const vib = Math.sin(t * 22) * (activo ? 2.4 : 0.75);
      const derivaY = Math.sin(t * 1.15) * 2.6;
      ctx.translate(p.x + vib, p.y + derivaY);
      ctx.rotate(-0.14 + Math.sin(t * 0.85) * 0.06);
      ctx.scale(p.escala, p.escala);
      if (activo) {
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 22;
      }

      ctx.fillStyle = '#06080d';
      ctx.beginPath();
      ctx.roundRect(-11, -17, 32, 49, 7);
      ctx.fill();

      const bodyGrad = ctx.createLinearGradient(-18, -20, 14, 30);
      bodyGrad.addColorStop(0, '#334155');
      bodyGrad.addColorStop(0.5, '#0f172a');
      bodyGrad.addColorStop(1, '#06080d');
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-18, -20, 30, 49, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.roundRect(-14, -3, 22, 6, 3);
      ctx.fill();

      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-17, -30, 28, 10, 3);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    };

    const dibujarTijeras3D = (ctx, p, t, activo) => {
      dibujarAnilloBase(ctx, p, t, 27, '#60a5fa', 44);
      ctx.save();
      const derivaY = Math.cos(t * 1.1) * 2.5;
      ctx.translate(p.x, p.y + derivaY);
      ctx.rotate(0.22 + Math.sin(t * 0.9) * 0.1);
      ctx.scale(p.escala, p.escala);
      if (activo) {
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 20;
      }

      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 5.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-17, 13);
      ctx.lineTo(20, -10);
      ctx.stroke();

      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-19, -11);
      ctx.lineTo(19, 11);
      ctx.stroke();

      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-19, -11);
      ctx.lineTo(19, 11);
      ctx.stroke();

      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(-24, -13, 6.8, 0, Math.PI * 2);
      ctx.arc(-24, 13, 6.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    };

    const dibujarPeine3D = (ctx, p, t, activo) => {
      dibujarAnilloBase(ctx, p, t, 30, '#e11d48', 46);
      ctx.save();
      const derivaX = Math.sin(t * 1.05) * 2.2;
      const derivaY = Math.cos(t * 0.85) * 2.2;
      ctx.translate(p.x + derivaX, p.y + derivaY);
      ctx.rotate(-0.14 + Math.sin(t * 0.75) * 0.05);
      ctx.scale(p.escala, p.escala);
      if (activo) {
        ctx.shadowColor = '#e11d48';
        ctx.shadowBlur = 20;
      }

      ctx.fillStyle = '#07090e';
      ctx.beginPath();
      ctx.roundRect(-26, -5, 55, 11, 4);
      ctx.fill();

      const spineGrad = ctx.createLinearGradient(-28, -9, 27, 2);
      spineGrad.addColorStop(0, '#334155');
      spineGrad.addColorStop(0.5, '#111622');
      spineGrad.addColorStop(1, '#07090e');
      ctx.fillStyle = spineGrad;
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-28, -9, 54, 10, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e11d48';
      ctx.fillRect(-24, -2, 46, 3);

      for (let x = -25; x <= 23; x += 4.4) {
        ctx.fillStyle = '#090d16';
        ctx.fillRect(x + 1, 2, 2.3, 12);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(x, 1, 2.2, 12);
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(x, 12, 2.2, 1.5);
      }

      ctx.restore();
    };

    const dibujar = ts => {
      try {
        if (ultimoTs === null) ultimoTs = ts;
        const dt = Math.min(0.05, (ts - ultimoTs) / 1000);
        ultimoTs = ts;

        if (!this.animPausada) {
          if (!arrastrando) rotY += dt * 0.42;
        }
        pulso = Math.max(0, pulso - dt * 1.8);

        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        const bg = ctx.createRadialGradient(w * 0.5, h * 0.3, 24, w * 0.5, h * 0.58, w * 0.78);
        bg.addColorStop(0, '#172554');
        bg.addColorStop(0.52, '#090e1c');
        bg.addColorStop(1, '#050609');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        const t = ts * 0.002;
        const proyectados = objetos.map(o => ({
          obj: o,
          proj: proyectar(o.baseX, o.baseY + Math.sin(t * 0.9 + o.baseX * 0.015) * 2.2, o.baseZ)
        }));

        proyectados.sort((a, b) => b.proj.z - a.proj.z);

        proyectados.forEach(({ obj, proj }) => {
          const esActivo = this.elementoActivo === obj.id && pulso > 0.05;
          if (obj.id === 'barber pole') dibujarBarberPole3D(ctx, proj, t, esActivo);
          else if (obj.id === 'sillón') dibujarSillon3D(ctx, proj, t, esActivo);
          else if (obj.id === 'clipper') dibujarClipper3D(ctx, proj, t, esActivo);
          else if (obj.id === 'tijeras') dibujarTijeras3D(ctx, proj, t, esActivo);
          else if (obj.id === 'peine') dibujarPeine3D(ctx, proj, t, esActivo);
        });
      } catch (_) {}
      requestAnimationFrame(dibujar);
    };
    requestAnimationFrame(dibujar);
  }
}
