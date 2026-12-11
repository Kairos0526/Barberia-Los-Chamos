/* CONTROLADOR (MVC) - Barbería Los Chamos (Mesetas, Meta) */
class BarberiaController {
  constructor(model, view) {
    this.model = model;
    this.view = view;
    this.servicioId = this.model.estado.servicios[0].id;
    this.barberoId = 'el-chamo';
    this.fechaISO = this._hoyISO();

    const hoyDate = new Date();
    this.calAnio = hoyDate.getFullYear();
    this.calMes = hoyDate.getMonth();

    this.adminCalAnio = hoyDate.getFullYear();
    this.adminCalMes = hoyDate.getMonth();
    this.alcanceBloqueoAdmin = 'todos';
    this.fechasPreseleccionadasAdmin = new Set();

    this.hora = null;
    this.citaActualModal = null;
    this.autenticadoAdmin = false;
    this.deferredInstallPrompt = null;
    this.automatizador = new AutomatizadorCitas(this.model, this);
  }

  async iniciar() {
    this._registrarServiceWorker();
    this._configurarInstalacionPWA();
    this._configurarDescargaAPK();
    this._monitorearConexion();

    this.view.renderLogoPapa(CONFIG_BARBERIA.logoPapaUrl);
    this._configurarBotonFlotanteWhatsApp();
    await this.model.iniciarPersistencia();

    const params = new URLSearchParams(location.search);
    const citaParam = params.get('cita');
    if (citaParam) {
      this.model.registrarCitaSesion(citaParam);
    }

    this.model.onCambioRemoto = async (nuevoEstado, citasPrevias, citaNueva, eventoTipo) => {
      const idsPrevios = new Set(citasPrevias.map(c => c.id));
      const nuevas = (nuevoEstado.citas || []).filter(c => c.estado !== 'Cancelada' && !idsPrevios.has(c.id));
      const alerta = citaNueva || nuevas[0] || null;

      if (alerta && this.fechaISO === alerta.fecha && this.hora === alerta.hora) {
        this.hora = null;
      }

      if (eventoTipo === 'creada' && citaNueva) {
        await this.automatizador.notificarAdminCitaCreada(citaNueva);
      } else if (eventoTipo === 'cancelada') {
        const recienCancelada = (nuevoEstado.citas || []).find(c => c.estado === 'Cancelada' && idsPrevios.has(c.id));
        if (recienCancelada) await this.automatizador.notificarAdminCitaCancelada(recienCancelada);
      }

      if (alerta) {
        this.view.notificar(`Turno apartado con Barbero El Chamo a las ${alerta.hora} del ${this.view.formatearFechaCorta(alerta.fecha)}.`);
      } else {
        this.view.notificar('Agenda actualizada en tiempo real.');
      }
      this.refrescarTodo();
    };

    this.view.renderDestinosWhatsApp(CONFIG_BARBERIA.destinosWhatsApp);
    this._enlazarEventos();
    this.refrescarTodo();
    this.automatizador.iniciar();
    await this.model.consultarRemotoSiAplica();

    if (citaParam) {
      const encontrada = this.model.estado.citas.find(c => c.id.toUpperCase() === citaParam.toUpperCase());
      if (encontrada) {
        this.citaActualModal = encontrada;
        this.view.abrirComprobante(encontrada);
      }
    }
  }

  async _solicitarPermisoNotificacionesSiAplica() {
    if ('Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch (_) {}
    }
  }

  _registrarServiceWorker() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  _esAppYaInstalada() {
    const porDisplay = window.matchMedia && (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches
    );
    const porRef = document.referrer && document.referrer.startsWith('android-app://');
    return Boolean(porDisplay || window.navigator.standalone === true || porRef);
  }

  _configurarInstalacionPWA() {
    const btnInstall = document.getElementById('btn-instalar-pwa');
    const modalOpciones = document.getElementById('modal-opciones-instalar');
    const btnCerrarOpciones = document.getElementById('btn-cerrar-opciones-instalar');
    const btnOpcionApk = document.getElementById('btn-opcion-apk');
    const btnOpcionAcceso = document.getElementById('btn-opcion-acceso-directo');

    if (!btnInstall) return;

    const ocultarSiInstalada = () => {
      if (this._esAppYaInstalada()) {
        btnInstall.hidden = true;
        this.view.cerrarOpcionesInstalar();
        this.view.cerrarGuiaInstalar();
        return true;
      }
      return false;
    };

    if (ocultarSiInstalada()) return;

    btnInstall.hidden = false;

    const apkUrl = (CONFIG_BARBERIA.apkUrl || '').trim();
    if (btnOpcionApk) {
      if (apkUrl) {
        btnOpcionApk.href = apkUrl;
        btnOpcionApk.setAttribute('download', 'Los.Chamos.apk');
        btnOpcionApk.setAttribute('rel', 'noopener noreferrer');
        btnOpcionApk.hidden = false;
        btnOpcionApk.addEventListener('click', () => {
          this.view.cerrarOpcionesInstalar();
          this.view.notificar('Descargando Los.Chamos.apk...');
        });
      } else {
        btnOpcionApk.hidden = true;
      }
    }

    window.addEventListener('beforeinstallprompt', e => {
      if (this._esAppYaInstalada()) return;
      e.preventDefault();
      this.deferredInstallPrompt = e;
      btnInstall.hidden = false;
    });

    btnInstall.addEventListener('click', () => {
      if (!apkUrl) {
        if (this.deferredInstallPrompt) {
          this.deferredInstallPrompt.prompt();
          this.deferredInstallPrompt.userChoice.finally(() => {
            this.deferredInstallPrompt = null;
          });
          return;
        }
        this.view.abrirGuiaInstalar();
        return;
      }
      this.view.abrirOpcionesInstalar();
    });

    if (btnCerrarOpciones) {
      btnCerrarOpciones.addEventListener('click', () => this.view.cerrarOpcionesInstalar());
    }
    if (modalOpciones) {
      modalOpciones.addEventListener('click', e => {
        if (e.target.id === 'modal-opciones-instalar') this.view.cerrarOpcionesInstalar();
      });
    }

    if (btnOpcionAcceso) {
      btnOpcionAcceso.addEventListener('click', async () => {
        this.view.cerrarOpcionesInstalar();
        if (this.deferredInstallPrompt) {
          this.deferredInstallPrompt.prompt();
          await this.deferredInstallPrompt.userChoice;
          this.deferredInstallPrompt = null;
          return;
        }
        this.view.abrirGuiaInstalar();
      });
    }

    window.addEventListener('appinstalled', () => {
      btnInstall.hidden = true;
      this.view.cerrarOpcionesInstalar();
      this.view.cerrarGuiaInstalar();
      this.view.notificar('Barbería Los Chamos instalada correctamente.');
    });
  }

  _configurarDescargaAPK() {}

  _monitorearConexion() {
    const actualizarEstadoRed = () => {
      const sinRed = !navigator.onLine;
      const bar = document.getElementById('banner-offline');
      if (bar) bar.hidden = !sinRed;

      const btnConfirmar = document.getElementById('btn-confirmar');
      if (btnConfirmar) btnConfirmar.disabled = sinRed;

      if (!sinRed) {
        this.model.consultarRemotoSiAplica();
      }
    };

    window.addEventListener('online', actualizarEstadoRed);
    window.addEventListener('offline', actualizarEstadoRed);
    actualizarEstadoRed();
  }

  _configurarBotonFlotanteWhatsApp() {
    const flotante = document.getElementById('btn-wa-flotante');
    if (!flotante) return;
    const texto = `Hola ${CONFIG_BARBERIA.nombreNegocio} (${CONFIG_BARBERIA.ubicacion} · ${CONFIG_BARBERIA.referenciaUbicacion}), tengo una consulta.`;
    flotante.href = `https://wa.me/${CONFIG_BARBERIA.whatsappConsultas}?text=${encodeURIComponent(texto)}`;
  }

  _hoyISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  _buscarSiguienteDiaLaborable(desdeISO, hoyISO) {
    let cursor = new Date(desdeISO + 'T12:00:00');
    for (let i = 0; i < 60; i++) {
      const y = cursor.getFullYear();
      const m = String(cursor.getMonth() + 1).padStart(2, '0');
      const d = String(cursor.getDate()).padStart(2, '0');
      const iso = `${y}-${m}-${d}`;
      if (!this.model.esDiaNoLaborable(iso, hoyISO, 'el-chamo')) return iso;
      cursor.setDate(cursor.getDate() + 1);
    }
    return desdeISO;
  }

  refrescarTodo() {
    const hoy = this._hoyISO();
    const estado = this.model.estado;
    this.barberoId = 'el-chamo';

    if (!estado.servicios.some(s => s.id === this.servicioId) && estado.servicios.length) {
      this.servicioId = estado.servicios[0].id;
    }

    if (this.model.esDiaNoLaborable(this.fechaISO, hoy, 'el-chamo')) {
      this.fechaISO = this._buscarSiguienteDiaLaborable(this.fechaISO, hoy);
      const [y, m] = this.fechaISO.split('-').map(Number);
      this.calAnio = y;
      this.calMes = m - 1;
      this.hora = null;
    }

    if (this.hora && this.model.estaHoraOcupada(this.fechaISO, 'el-chamo', this.hora)) {
      this.hora = null;
    }

    this.view.renderAvisos(estado);
    this.view.renderTurnoExpressHoy(this.model.obtenerTurnoExpressHoy(hoy));
    this.view.renderServicios(estado.servicios, this.servicioId, this.model);
    this.view.renderCalendarioInteractivo(this.calAnio, this.calMes, this.fechaISO, hoy, 'el-chamo', this.model);
    this.view.renderHorarios(
      CONFIG_BARBERIA.horariosPorFranja,
      this.fechaISO,
      hoy,
      'el-chamo',
      this.hora,
      this.model
    );

    const serv = estado.servicios.find(s => s.id === this.servicioId) || null;
    const barb = estado.barberos[0] || { nombre: 'Barbero El Chamo' };
    const precioFinal = serv ? this.model.obtenerPrecioFinal(serv.precio, serv.id) : 0;
    this.view.renderResumen(serv, barb, this.fechaISO, this.hora, precioFinal);
    this._actualizarEnlaceWhatsAppDirecto(serv, barb, precioFinal);

    this.view.renderListaCitas(this.model.obtenerMisCitasSesion(), 'lista-mis-citas', false, hoy);
    if (this.autenticadoAdmin) {
      this.view.renderPanelAdmin(
        estado,
        hoy,
        this.adminCalAnio,
        this.adminCalMes,
        this.alcanceBloqueoAdmin,
        this.fechasPreseleccionadasAdmin,
        this.model
      );
      this.view.renderListaCitas(estado.citas, 'lista-citas-admin', true, hoy);
    }
  }

  _actualizarEnlaceWhatsAppDirecto(serv, barb, precioFinal) {
    const idx = Number(document.getElementById('sel-destino').value) || 0;
    const dest = CONFIG_BARBERIA.destinosWhatsApp[idx] || CONFIG_BARBERIA.destinosWhatsApp[0];
    const nombre = document.getElementById('inp-nombre').value.trim() || 'Cliente';
    const tel = document.getElementById('inp-telefono').value.trim() || 'Sin número';
    const pago = document.getElementById('sel-pago').value;
    const nota = document.getElementById('inp-nota').value.trim();

    const msg = [
      `Hola ${CONFIG_BARBERIA.nombreNegocio} (${CONFIG_BARBERIA.ubicacion}), quiero agendar una cita:`,
      `• Servicio: ${serv ? serv.nombre : 'Por definir'} (${serv ? serv.duracion : ''}) · ${this.view.formatoCOP(precioFinal)}`,
      `• Barbero: ${barb ? barb.nombre : 'Barbero El Chamo'}`,
      `• Fecha y hora: ${this.view.formatearFechaEspanol(this.fechaISO)} a las ${this.hora || 'por definir'}`,
      `• Cliente: ${nombre} (${tel})`,
      `• Pago: ${pago} (Nequi ${CONFIG_BARBERIA.nequiNumeroDisplay})`,
      nota ? `• Nota: ${nota}` : ''
    ].filter(Boolean).join('\n');

    document.getElementById('btn-wa-directo').href = `https://wa.me/${dest.numero}?text=${encodeURIComponent(msg)}`;
  }

  _enlazarEventos() {
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.addEventListener('click', () => this.view.cambiarPestaña(btn.dataset.vista));
    });

    document.getElementById('btn-ir-admin').addEventListener('click', () => {
      this.view.cambiarPestaña('admin');
    });

    document.getElementById('btn-offline-admin').addEventListener('click', () => {
      this.view.cambiarPestaña('admin');
    });

    document.getElementById('btn-volver-tienda').addEventListener('click', () => {
      this.view.cambiarPestaña('reservar');
    });

    document.getElementById('btn-volver-inicio-admin').addEventListener('click', () => {
      this.view.cambiarPestaña('reservar');
    });

    document.getElementById('btn-copiar-nequi').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(CONFIG_BARBERIA.nequiNumeroDisplay); } catch (_) {}
      this.view.notificar(`Número Nequi ${CONFIG_BARBERIA.nequiNumeroDisplay} copiado.`);
    });

    document.getElementById('btn-cerrar-guia').addEventListener('click', () => this.view.cerrarGuiaInstalar());
    document.getElementById('btn-entendido-guia').addEventListener('click', () => this.view.cerrarGuiaInstalar());
    document.getElementById('modal-guia-instalar').addEventListener('click', e => {
      if (e.target.id === 'modal-guia-instalar') this.view.cerrarGuiaInstalar();
    });

    document.getElementById('caja-turno-express').addEventListener('click', e => {
      const btn = e.target.closest('#btn-reservar-express');
      if (!btn) return;
      const hoy = this._hoyISO();
      const express = this.model.obtenerTurnoExpressHoy(hoy);
      if (!express) {
        this.view.notificar('Ese turno acaba de ocuparse.');
        this.refrescarTodo();
        return;
      }
      this.fechaISO = express.fecha;
      const [y, m] = hoy.split('-').map(Number);
      this.calAnio = y;
      this.calMes = m - 1;
      this.hora = express.hora;
      this.refrescarTodo();

      const pasoForm = document.getElementById('paso-confirmacion');
      if (pasoForm) pasoForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
      this.view.notificar(`Turno de hoy a las ${express.hora} con Barbero El Chamo preseleccionado.`);
    });

    document.getElementById('lista-servicios').addEventListener('click', e => {
      const btn = e.target.closest('button[data-servicio]');
      if (!btn) return;
      this.servicioId = btn.dataset.servicio;
      this.refrescarTodo();
    });

    document.getElementById('btn-cal-prev').addEventListener('click', () => {
      this.calMes -= 1;
      if (this.calMes < 0) {
        this.calMes = 11;
        this.calAnio -= 1;
      }
      this.view.renderCalendarioInteractivo(this.calAnio, this.calMes, this.fechaISO, this._hoyISO(), 'el-chamo', this.model);
    });

    document.getElementById('btn-cal-next').addEventListener('click', () => {
      this.calMes += 1;
      if (this.calMes > 11) {
        this.calMes = 0;
        this.calAnio += 1;
      }
      this.view.renderCalendarioInteractivo(this.calAnio, this.calMes, this.fechaISO, this._hoyISO(), 'el-chamo', this.model);
    });

    document.getElementById('cal-dias-grid').addEventListener('click', e => {
      const btn = e.target.closest('button[data-cal-fecha]');
      if (!btn || btn.disabled) return;
      this.fechaISO = btn.dataset.calFecha;
      this.hora = null;
      this.refrescarTodo();
    });

    document.getElementById('franjas-horarias').addEventListener('click', e => {
      const btn = e.target.closest('button[data-hora]');
      if (!btn || btn.disabled) return;
      this.hora = btn.dataset.hora;
      this.refrescarTodo();
    });

    ['inp-nombre', 'inp-telefono', 'sel-pago', 'sel-destino', 'inp-nota'].forEach(id => {
      document.getElementById(id).addEventListener('input', () => {
        const serv = this.model.estado.servicios.find(s => s.id === this.servicioId) || null;
        const barb = this.model.estado.barberos[0] || { nombre: 'Barbero El Chamo' };
        const precioFinal = serv ? this.model.obtenerPrecioFinal(serv.precio, serv.id) : 0;
        this._actualizarEnlaceWhatsAppDirecto(serv, barb, precioFinal);
      });
    });

    document.getElementById('form-cita').addEventListener('submit', async e => {
      e.preventDefault();
      const errEstado = document.getElementById('estado-form');
      errEstado.hidden = true;

      if (!navigator.onLine) {
        errEstado.textContent = 'Necesitas conexión a internet para confirmar y apartar tu cita en tiempo real.';
        errEstado.hidden = false;
        return;
      }

      const nombre = document.getElementById('inp-nombre').value.trim();
      const telefono = document.getElementById('inp-telefono').value.trim();
      const pago = document.getElementById('sel-pago').value;
      const nota = document.getElementById('inp-nota').value.trim();
      const serv = this.model.estado.servicios.find(s => s.id === this.servicioId);
      const hoy = this._hoyISO();

      if (!nombre || nombre.length < 2) {
        errEstado.textContent = 'Ingresa tu nombre completo.';
        errEstado.hidden = false;
        return;
      }
      if (!telefono || telefono.replace(/\D/g, '').length < 7) {
        errEstado.textContent = 'Ingresa un celular colombiano válido.';
        errEstado.hidden = false;
        return;
      }
      if (!serv || !this.fechaISO || !this.hora) {
        errEstado.textContent = 'Selecciona servicio, fecha y hora.';
        errEstado.hidden = false;
        return;
      }
      if (this.model.esBarberoNoDisponibleEnFecha('el-chamo', this.fechaISO, hoy)) {
        errEstado.textContent = 'Barbero El Chamo no trabaja en esa fecha. Elige otro día.';
        errEstado.hidden = false;
        return;
      }
      if (this.model.estaHoraOcupada(this.fechaISO, 'el-chamo', this.hora)) {
        this.hora = null;
        this.refrescarTodo();
        this.view.notificar('Esa hora ya fue apartada. Elige otro horario.');
        return;
      }

      await this._solicitarPermisoNotificacionesSiAplica();

      const precioFinal = this.model.obtenerPrecioFinal(serv.precio, serv.id);
      let cita;
      try {
        cita = await this.model.crearCita({
          servicioId: serv.id,
          servicioNombre: serv.nombre,
          servicioDuracion: serv.duracion,
          fecha: this.fechaISO,
          hora: this.hora,
          clienteNombre: nombre,
          clienteTelefono: telefono,
          metodoPago: pago,
          nota,
          precioFinal
        });
      } catch (err) {
        if (err && err.message === 'HORA_OCUPADA') {
          this.hora = null;
          this.refrescarTodo();
          this.view.notificar('Ese horario se acaba de ocupar en otro dispositivo. Elige otra hora.');
          return;
        }
        throw err;
      }

      await this.automatizador.notificarAdminCitaCreada(cita);

      this.hora = null;
      this.citaActualModal = cita;
      this.refrescarTodo();
      this.view.abrirComprobante(cita);
      this.view.notificar(`Cita ${cita.id} registrada para las ${cita.hora}. Recibirás aviso 10 min antes.`);
    });

    document.getElementById('btn-buscar-codigo').addEventListener('click', () => {
      const code = document.getElementById('inp-buscar-codigo').value.trim().toUpperCase();
      if (!code) return;
      const c = this.model.estado.citas.find(x => x.id.toUpperCase() === code);
      if (!c) {
        this.view.notificar('No se encontró ninguna cita con ese código.');
        return;
      }
      this.model.registrarCitaSesion(c.id);
      this.citaActualModal = c;
      this.refrescarTodo();
      this.view.abrirComprobante(c);
    });

    document.getElementById('btn-cerrar-modal').addEventListener('click', () => this.view.cerrarComprobante());
    document.getElementById('modal-comprobante').addEventListener('click', e => {
      if (e.target.id === 'modal-comprobante') this.view.cerrarComprobante();
    });

    document.getElementById('btn-confirmar-asistencia-modal').addEventListener('click', async () => {
      if (!this.citaActualModal) return;
      const validacion = this.view._puedeConfirmarAsistenciaAhora(this.citaActualModal);
      if (!validacion.habilitado) {
        this.view.notificar(validacion.motivo || 'Solo se puede confirmar 10 minutos antes de la cita.');
        return;
      }
      const act = await this.model.confirmarAsistenciaCita(this.citaActualModal.id);
      this.citaActualModal = act;
      this.refrescarTodo();
      this.view.abrirComprobante(act);
      this.view.notificar('Asistencia confirmada.');
    });

    document.getElementById('btn-ics').addEventListener('click', () => {
      if (!this.citaActualModal) return;
      this._descargarICS(this.citaActualModal);
    });

    document.getElementById('btn-copiar-link').addEventListener('click', async () => {
      if (!this.citaActualModal) return;
      const url = `${location.origin}${location.pathname}?cita=${encodeURIComponent(this.citaActualModal.id)}`;
      try { await navigator.clipboard.writeText(url); } catch (_) {}
      this.view.notificar('Enlace de tu cita copiado.');
    });

    document.getElementById('btn-cancelar-cita-modal').addEventListener('click', async () => {
      if (!this.citaActualModal) return;
      if (!navigator.onLine && !this.autenticadoAdmin) {
        this.view.notificar('Necesitas conexión a internet para cancelar una cita.');
        return;
      }
      const act = await this.model.cancelarCita(this.citaActualModal.id, 'Cancelada por el usuario');
      await this.automatizador.notificarAdminCitaCancelada(act);
      this.citaActualModal = act;
      this.refrescarTodo();
      this.view.abrirComprobante(act);
      this.view.notificar('Cita cancelada y horario liberado.');
    });

    const manejarClickLista = e => {
      const btnVer = e.target.closest('button[data-ver-cita]');
      if (btnVer) {
        const c = this.model.estado.citas.find(x => x.id === btnVer.dataset.verCita);
        if (c) {
          this.citaActualModal = c;
          this.view.abrirComprobante(c);
        }
        return;
      }
      const btnCanc = e.target.closest('button[data-admin-cancelar]');
      if (btnCanc) {
        this.model.cancelarCita(btnCanc.dataset.adminCancelar, 'Cancelada por El Chamo').then(async act => {
          if (act) await this.automatizador.notificarAdminCitaCancelada(act);
          this.refrescarTodo();
          this.view.notificar('Cita cancelada desde el panel.');
        });
      }
    };

    document.getElementById('lista-mis-citas').addEventListener('click', manejarClickLista);
    document.getElementById('lista-citas-admin').addEventListener('click', manejarClickLista);

    document.getElementById('btn-entrar-panel').addEventListener('click', async () => {
      const pin = document.getElementById('inp-pin').value.trim();
      const errPin = document.getElementById('err-pin');
      if (pin !== CONFIG_BARBERIA.pinAdmin) {
        errPin.textContent = 'PIN incorrecto.';
        errPin.hidden = false;
        return;
      }
      errPin.hidden = true;
      this.autenticadoAdmin = true;

      await this._solicitarPermisoNotificacionesSiAplica();
      await this.model.activarRespaldoAdminEnEsteDispositivo();

      document.getElementById('bloqueo-pin').hidden = true;
      document.getElementById('panel-administracion').hidden = false;
      this.refrescarTodo();
      this.view.notificar('Bienvenido El Chamo · Respaldo local activado.');
    });

    document.getElementById('btn-salir-panel').addEventListener('click', () => {
      this.autenticadoAdmin = false;
      document.getElementById('inp-pin').value = '';
      document.getElementById('panel-administracion').hidden = true;
      document.getElementById('bloqueo-pin').hidden = false;
    });

    document.getElementById('chk-cerrado-hoy').addEventListener('change', async e => {
      await this.model.setCerradoHoy(e.target.checked);
      this.refrescarTodo();
      this.view.notificar(e.target.checked ? 'Agenda cerrada por hoy.' : 'Agenda reabierta.');
    });

    document.getElementById('toggles-barberos').addEventListener('change', async e => {
      const chk = e.target.closest('input[data-toggle-barbero]');
      if (!chk) return;
      await this.model.setBarberoActivoHoy(chk.dataset.toggleBarbero, chk.checked);
      this.refrescarTodo();
      this.view.notificar('Disponibilidad actualizada.');
    });

    document.getElementById('btn-admin-cal-prev').addEventListener('click', () => {
      this.adminCalMes -= 1;
      if (this.adminCalMes < 0) {
        this.adminCalMes = 11;
        this.adminCalAnio -= 1;
      }
      this.view.renderCalendarioAdminLote(
        this.adminCalAnio,
        this.adminCalMes,
        this._hoyISO(),
        'todos',
        this.fechasPreseleccionadasAdmin,
        this.model
      );
    });

    document.getElementById('btn-admin-cal-next').addEventListener('click', () => {
      this.adminCalMes += 1;
      if (this.adminCalMes > 11) {
        this.adminCalMes = 0;
        this.adminCalAnio += 1;
      }
      this.view.renderCalendarioAdminLote(
        this.adminCalAnio,
        this.adminCalMes,
        this._hoyISO(),
        'todos',
        this.fechasPreseleccionadasAdmin,
        this.model
      );
    });

    document.getElementById('admin-cal-dias-grid').addEventListener('click', e => {
      const btn = e.target.closest('button[data-admin-cal-fecha]');
      if (!btn || btn.disabled) return;
      const iso = btn.dataset.adminCalFecha;
      if (this.fechasPreseleccionadasAdmin.has(iso)) {
        this.fechasPreseleccionadasAdmin.delete(iso);
      } else {
        this.fechasPreseleccionadasAdmin.add(iso);
      }
      this.view.renderCalendarioAdminLote(
        this.adminCalAnio,
        this.adminCalMes,
        this._hoyISO(),
        'todos',
        this.fechasPreseleccionadasAdmin,
        this.model
      );
    });

    document.getElementById('btn-bloquear-lote').addEventListener('click', async () => {
      const lista = [...this.fechasPreseleccionadasAdmin];
      if (!lista.length) {
        this.view.notificar('Toca uno o varios días en el calendario antes de bloquear.');
        return;
      }
      await this.model.bloquearDiasLote(lista, 'todos');
      this.fechasPreseleccionadasAdmin.clear();
      this.refrescarTodo();
      this.view.notificar(`${lista.length} día(s) bloqueado(s) correctamente.`);
    });

    document.getElementById('btn-limpiar-lote').addEventListener('click', () => {
      this.fechasPreseleccionadasAdmin.clear();
      this.view.renderCalendarioAdminLote(
        this.adminCalAnio,
        this.adminCalMes,
        this._hoyISO(),
        'todos',
        this.fechasPreseleccionadasAdmin,
        this.model
      );
    });

    document.getElementById('lista-dias-bloqueados').addEventListener('click', async e => {
      const btn = e.target.closest('button[data-desbloquear-dia]');
      if (!btn) return;
      const fecha = btn.dataset.desbloquearDia;
      await this.model.desbloquearDia(fecha, 'todos');
      this.refrescarTodo();
      this.view.notificar('Día habilitado nuevamente en el calendario.');
    });

    document.getElementById('lista-servicios-admin').addEventListener('click', async e => {
      const btnGuardar = e.target.closest('button[data-guardar-servicio]');
      if (btnGuardar) {
        const id = btnGuardar.dataset.guardarServicio;
        const row = btnGuardar.closest('[data-serv-row]');
        const nombre = row.querySelector('[data-serv-nombre]').value;
        const precio = row.querySelector('[data-serv-precio]').value;
        const duracion = row.querySelector('[data-serv-duracion]').value;
        await this.model.actualizarServicio(id, nombre, precio, duracion);
        this.refrescarTodo();
        this.view.notificar('Servicio y precio actualizados.');
        return;
      }

      const btnEliminar = e.target.closest('button[data-eliminar-servicio]');
      if (btnEliminar) {
        const ok = await this.model.eliminarServicio(btnEliminar.dataset.eliminarServicio);
        if (!ok) {
          this.view.notificar('Debe quedar al menos un servicio activo.');
          return;
        }
        this.refrescarTodo();
        this.view.notificar('Servicio eliminado.');
      }
    });

    document.getElementById('btn-agregar-servicio').addEventListener('click', async () => {
      const inpNom = document.getElementById('inp-nuevo-serv-nombre');
      const inpPre = document.getElementById('inp-nuevo-serv-precio');
      const inpDur = document.getElementById('inp-nuevo-serv-duracion');
      if (!inpNom.value.trim()) {
        this.view.notificar('Escribe el nombre del nuevo servicio.');
        return;
      }
      await this.model.agregarServicio(inpNom.value, inpPre.value, inpDur.value);
      inpNom.value = '';
      inpPre.value = '';
      inpDur.value = '';
      this.refrescarTodo();
      this.view.notificar('Nuevo corte/servicio agregado.');
    });

    document.getElementById('lista-desc-servicios').addEventListener('change', e => {
      const chk = e.target.closest('input[data-desc-servicio]');
      if (!chk) return;
      const label = chk.closest('.chip-servicio-check');
      if (label) label.classList.toggle('seleccionado', chk.checked);
    });

    document.getElementById('btn-desc-todos-servicios').addEventListener('click', () => {
      document.querySelectorAll('#lista-desc-servicios input[data-desc-servicio]').forEach(chk => {
        chk.checked = true;
        const label = chk.closest('.chip-servicio-check');
        if (label) label.classList.add('seleccionado');
      });
    });

    document.getElementById('btn-guardar-descuento').addEventListener('click', async () => {
      const activo = document.getElementById('chk-descuento-activo').checked;
      const titulo = document.getElementById('inp-desc-titulo').value;
      const pct = document.getElementById('inp-desc-pct').value;
      const seleccionados = [...document.querySelectorAll('#lista-desc-servicios input[data-desc-servicio]:checked')]
        .map(chk => chk.dataset.descServicio);

      if (activo && !seleccionados.length) {
        this.view.notificar('Selecciona al menos un corte para aplicar el descuento.');
        return;
      }

      await this.model.guardarDescuento(activo, titulo, pct, seleccionados);
      this.refrescarTodo();
      this.view.notificar('Descuento actualizado.');
    });

    document.getElementById('btn-agregar-aviso').addEventListener('click', async () => {
      const inp = document.getElementById('inp-nuevo-aviso');
      if (!inp.value.trim()) return;
      await this.model.agregarAviso(inp.value);
      inp.value = '';
      this.refrescarTodo();
      this.view.notificar('Aviso publicado.');
    });

    document.getElementById('lista-avisos-admin').addEventListener('click', async e => {
      const btn = e.target.closest('button[data-borrar-aviso]');
      if (!btn) return;
      await this.model.eliminarAviso(btn.dataset.borrarAviso);
      this.refrescarTodo();
      this.view.notificar('Aviso eliminado.');
    });

    document.getElementById('btn-exportar-json').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(this.model.estado, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `respaldo-barberia-los-chamos-${this._hoyISO()}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    });

    document.getElementById('inp-importar-json').addEventListener('change', async e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const texto = await file.text();
      await this.model.importarRespaldo(texto);
      this.refrescarTodo();
      this.view.notificar('Respaldo importado y guardado.');
    });
  }

  _descargarICS(cita) {
    const [anio, mes, dia] = cita.fecha.split('-').map(Number);
    const [hh, mm] = (cita.hora || '08:00').split(':').map(Number);
    const inicioLocal = new Date(anio, mes - 1, dia, hh, mm, 0);
    const finLocal = new Date(anio, mes - 1, dia, hh + 1, mm, 0);

    const aUTC = d => {
      const pad = n => String(n).padStart(2, '0');
      return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
    };

    const ahoraUTC = aUTC(new Date());
    const lineas = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Barberia Los Chamos//Mesetas Meta Colombia//ES',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${cita.id}@barberialoschamos.co`,
      `DTSTAMP:${ahoraUTC}`,
      `DTSTART:${aUTC(inicioLocal)}`,
      `DTEND:${aUTC(finLocal)}`,
      `SUMMARY:${cita.servicioNombre} - ${CONFIG_BARBERIA.nombreNegocio}`,
      `DESCRIPTION:Barbero: ${cita.barberoNombre || 'Barbero El Chamo'} | Cliente: ${cita.clienteNombre} | Codigo: ${cita.id}`,
      `LOCATION:${CONFIG_BARBERIA.ubicacion} · ${CONFIG_BARBERIA.referenciaUbicacion}`,
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR'
    ];

    const contenidoICS = lineas.join('\r\n') + '\r\n';
    const blob = new Blob([contenidoICS], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${cita.id}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    this.view.notificar('Evento de calendario (.ics) listo.');
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const model = new BarberiaModel();
  const view = new BarberiaView();
  const controller = new BarberiaController(model, view);
  await controller.iniciar();
});
