/* MODELO (MVC) - Barbería Los Chamos (Mesetas, Meta, Colombia) */
const CONFIG_BARBERIA = {
  nombreNegocio: 'Barbería Los Chamos',
  ubicacion: 'Mesetas, Meta · Colombia',
  referenciaUbicacion: 'Cerca Panadería El Campesino',
  moneda: 'COP',
  adminUsuario: 'El Chamo',
  pinAdmin: '1811',
  logoPapaUrl: './icon-192.png',
  nequiQrUrl: './nequi-qr.png',
  nequiNumeroDisplay: '+57 315 819 7699',
  nequiNumeroLimpio: '573158197699',
  margenEntreCortesMin: 5,
  ventanaConfirmacionMin: 10,
  diaDescansoFijo: 2, // Martes (0=Dom, 1=Lun, 2=Mar...)
  apkUrl: 'https://github.com/Kairos0526/Barberia-Los-Chamos/releases/download/v1.1/Los.Chamos.apk',
  syncEndpointUrl: 'https://barberia-los-chamos-default-rtdb.firebaseio.com/barberia_los_chamos',
  whatsappConsultas: '573178739692',
  destinosWhatsApp: [
    { etiqueta: 'Barbería Los Chamos · El Chamo (+57 317 873 9692)', numero: '573178739692' }
  ],
  serviciosIniciales: [
    { id: 'corte-cabello-clasico', nombre: 'Corte de cabello clásico', precio: 25000, duracion: '30 min' },
    { id: 'corte-textura', nombre: 'Corte + textura', precio: 30000, duracion: '40 min' },
    { id: 'corte-barba', nombre: 'Corte + barba', precio: 35000, duracion: '50 min' }
  ],
  barberos: [
    { id: 'el-chamo', nombre: 'Barbero El Chamo', rol: 'Barbero y Administrador', activoHoy: true }
  ],
  horariosPorFranja: {
    Mañana: ['08:00', '09:00', '10:00', '11:00', '12:00'],
    Tarde: ['14:00', '15:00', '16:00', '17:00', '18:00']
  }
};

const DB_NAME = 'ChamosBarbersAdmin_DB';
const DB_VERSION = 1;
const STORE_NAME = 'respaldo_admin';
const ADMIN_STORAGE_KEY = 'chamos_barbers_admin_backup_v5';
const ADMIN_AUTH_FLAG = 'chamos_barbers_admin_habilitado_v5';

class BarberiaModel {
  constructor() {
    this.estado = this._estadoInicial();
    this.misIdsSesion = new Set();
    this.db = null;
    this.canal = null;
    this.onCambioRemoto = null;
    this.esDispositivoAdmin = false;
  }

  _estadoInicial() {
    return {
      cerradoHoy: false,
      diasBloqueados: [],
      diasBloqueadosPorBarbero: {
        'el-chamo': []
      },
      servicios: CONFIG_BARBERIA.serviciosIniciales.map(s => ({ ...s })),
      barberos: CONFIG_BARBERIA.barberos.map(b => ({ ...b })),
      descuento: {
        activo: false,
        titulo: 'Descuento especial',
        porcentaje: 15,
        serviciosIds: CONFIG_BARBERIA.serviciosIniciales.map(s => s.id)
      },
      avisos: [
        { id: 'av-meta', texto: 'Barbería Los Chamos · Mesetas, Meta (Cerca Panadería El Campesino) · Lun–Dom 8:00 a. m.–1:00 p. m. y 2:00 p. m.–7:00 p. m. · Descanso fijo todos los martes.' }
      ],
      citas: []
    };
  }

  esMartesDescanso(fechaISO) {
    if (!fechaISO || !/^\d{4}-\d{2}-\d{2}$/.test(fechaISO)) return false;
    const d = new Date(fechaISO + 'T12:00:00');
    return d.getDay() === CONFIG_BARBERIA.diaDescansoFijo;
  }

  async iniciarPersistencia() {
    try {
      this.esDispositivoAdmin = localStorage.getItem(ADMIN_AUTH_FLAG) === '1';
    } catch (_) {
      this.esDispositivoAdmin = false;
    }

    if (this.esDispositivoAdmin) {
      await this._cargarRespaldoAdminLocal();
    }

    this._iniciarCanalTiempoReal();
  }

  async activarRespaldoAdminEnEsteDispositivo() {
    this.esDispositivoAdmin = true;
    try {
      localStorage.setItem(ADMIN_AUTH_FLAG, '1');
    } catch (_) {}

    if (!this.estado.citas.length) {
      const localPrevio = await this._leerRespaldoSilencioso();
      if (localPrevio && localPrevio.citas && localPrevio.citas.length) {
        this.estado = this._mezclarEstado(localPrevio);
      }
    }
    await this.guardarLocalAdmin();
  }

  async _leerRespaldoSilencioso() {
    try {
      const db = await this._abrirIndexedDB();
      const desdeIDB = await this._leerIndexedDB(db);
      if (desdeIDB) return desdeIDB;
    } catch (_) {}

    try {
      const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return null;
  }

  async _cargarRespaldoAdminLocal() {
    try {
      const saved = localStorage.getItem(ADMIN_STORAGE_KEY);
      if (saved) this.estado = this._mezclarEstado(JSON.parse(saved));
    } catch (_) {}

    try {
      this.db = await this._abrirIndexedDB();
      const desdeIDB = await this._leerIndexedDB(this.db);
      if (desdeIDB) this.estado = this._mezclarEstado(desdeIDB);
    } catch (_) {}
  }

  _mezclarEstado(data) {
    const base = this._estadoInicial();
    if (!data || typeof data !== 'object') return base;

    const servicios = Array.isArray(data.servicios) && data.servicios.length
      ? data.servicios.map((s, i) => ({
          id: s.id || `serv-${i + 1}`,
          nombre: String(s.nombre || `Servicio ${i + 1}`),
          precio: Math.max(0, Number(s.precio) || 0),
          duracion: String(s.duracion || '30 min')
        }))
      : base.servicios;

    const barberos = base.barberos.map(b => {
      const found = Array.isArray(data.barberos) ? data.barberos.find(x => x.id === b.id) : null;
      return {
        ...b,
        activoHoy: found ? found.activoHoy !== false : b.activoHoy
      };
    });

    const porBarbero = {};
    barberos.forEach(b => {
      const lista = data.diasBloqueadosPorBarbero && Array.isArray(data.diasBloqueadosPorBarbero[b.id])
        ? data.diasBloqueadosPorBarbero[b.id]
        : [];
      porBarbero[b.id] = [...new Set(lista.filter(f => /^\d{4}-\d{2}-\d{2}$/.test(f)))].sort();
    });

    const descRaw = data.descuento && typeof data.descuento === 'object' ? data.descuento : {};
    const idsValidos = new Set(servicios.map(s => s.id));
    const descServicios = Array.isArray(descRaw.serviciosIds)
      ? descRaw.serviciosIds.filter(id => idsValidos.has(id))
      : servicios.map(s => s.id);

    const estadosValidos = new Set(['Pendiente', 'Confirmada', 'Cancelada']);
    const citasNormalizadas = Array.isArray(data.citas)
      ? data.citas.map(c => ({
          ...c,
          barberoId: 'el-chamo',
          barberoNombre: 'Barbero El Chamo',
          estado: estadosValidos.has(c.estado) ? c.estado : 'Pendiente',
          recordatorioEnviado: Boolean(c.recordatorioEnviado),
          confirmadaCliente: Boolean(c.confirmadaCliente)
        }))
      : [];

    return {
      cerradoHoy: Boolean(data.cerradoHoy),
      diasBloqueados: Array.isArray(data.diasBloqueados)
        ? [...new Set(data.diasBloqueados.filter(f => /^\d{4}-\d{2}-\d{2}$/.test(f)))].sort()
        : [],
      diasBloqueadosPorBarbero: porBarbero,
      servicios,
      barberos,
      descuento: {
        activo: Boolean(descRaw.activo),
        titulo: String(descRaw.titulo || base.descuento.titulo),
        porcentaje: Math.max(0, Math.min(80, Number(descRaw.porcentaje) || 0)),
        serviciosIds: descServicios
      },
      avisos: Array.isArray(data.avisos) ? data.avisos : base.avisos,
      citas: citasNormalizadas
    };
  }

  _abrirIndexedDB() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('Sin IndexedDB'));
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  _leerIndexedDB(dbRef = this.db) {
    return new Promise((resolve, reject) => {
      if (!dbRef) return resolve(null);
      const tx = dbRef.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get('principal');
      req.onsuccess = () => resolve(req.result ? req.result.payload : null);
      req.onerror = () => reject(req.error);
    });
  }

  registrarCitaSesion(citaId) {
    if (!citaId) return;
    this.misIdsSesion.add(String(citaId).toUpperCase());
  }

  obtenerMisCitasSesion() {
    return (this.estado.citas || []).filter(c => this.misIdsSesion.has(String(c.id).toUpperCase()));
  }

  async guardarLocalAdmin() {
    if (!this.esDispositivoAdmin) return;

    try {
      localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(this.estado));
    } catch (_) {}

    try {
      if (!this.db) this.db = await this._abrirIndexedDB();
      await new Promise((resolve, reject) => {
        const tx = this.db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put({ id: 'principal', payload: this.estado, ts: Date.now() });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {}
  }

  _iniciarCanalTiempoReal() {
    if ('BroadcastChannel' in window) {
      try {
        this.canal = new BroadcastChannel('chamos_barbers_live_v5');
        this.canal.onmessage = ev => {
          if (!ev || !ev.data) return;
          const prevActivas = this.estado.citas.filter(c => c.estado !== 'Cancelada');
          this.estado = this._mezclarEstado(ev.data.estado);
          if (this.esDispositivoAdmin) this.guardarLocalAdmin();
          if (typeof this.onCambioRemoto === 'function') {
            this.onCambioRemoto(this.estado, prevActivas, ev.data.citaNueva || null, ev.data.eventoTipo || null);
          }
        };
      } catch (_) {}
    }

    if (this.esDispositivoAdmin) {
      window.addEventListener('storage', ev => {
        if (ev.key === ADMIN_STORAGE_KEY && ev.newValue) {
          try {
            const prevActivas = this.estado.citas.filter(c => c.estado !== 'Cancelada');
            this.estado = this._mezclarEstado(JSON.parse(ev.newValue));
            if (typeof this.onCambioRemoto === 'function') {
              this.onCambioRemoto(this.estado, prevActivas, null, null);
            }
          } catch (_) {}
        }
      });
    }

    if (CONFIG_BARBERIA.syncEndpointUrl) {
      this._pollIntervalId = setInterval(() => {
        this.consultarRemotoSiAplica();
      }, 5000);

      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden) {
            this.consultarRemotoSiAplica();
          }
        });
      }
      if (typeof window !== 'undefined') {
        window.addEventListener('focus', () => {
          this.consultarRemotoSiAplica();
        });
      }
    }
  }

  async emitirTiempoReal(citaNueva = null, eventoTipo = null) {
    if (this.esDispositivoAdmin) {
      await this.guardarLocalAdmin();
    }

    if (this.canal) {
      try {
        this.canal.postMessage({ estado: this.estado, citaNueva, eventoTipo });
      } catch (_) {}
    }

    if (CONFIG_BARBERIA.syncEndpointUrl && navigator.onLine) {
      try {
        await fetch(CONFIG_BARBERIA.syncEndpointUrl + '.json', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(this.estado)
        });
      } catch (_) {}
    }
  }

  async consultarRemotoSiAplica() {
    if (!CONFIG_BARBERIA.syncEndpointUrl || !navigator.onLine) return;
    if (this._sincronizandoRemoto) return;
    this._sincronizandoRemoto = true;
    try {
      const res = await fetch(CONFIG_BARBERIA.syncEndpointUrl + '.json?t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) return;
      const remoto = await res.json();
      if (!remoto) return;

      const mezclado = this._mezclarEstado(remoto);
      const firmaActual = JSON.stringify(this.estado);
      const firmaNueva = JSON.stringify(mezclado);
      if (firmaActual === firmaNueva) return;

      const prevCitas = [...(this.estado.citas || [])];
      const prevActivas = prevCitas.filter(c => c.estado !== 'Cancelada');
      const idsPrevios = new Set(prevCitas.map(c => c.id));

      this.estado = mezclado;
      if (this.esDispositivoAdmin) {
        await this.guardarLocalAdmin();
      }

      const nuevaCita = (this.estado.citas || []).find(c => c.estado !== 'Cancelada' && !idsPrevios.has(c.id)) || null;
      const recienCancelada = (this.estado.citas || []).find(
        c => c.estado === 'Cancelada' && prevActivas.some(p => p.id === c.id)
      ) || null;
      const eventoTipo = nuevaCita ? 'creada' : (recienCancelada ? 'cancelada' : null);

      if (typeof this.onCambioRemoto === 'function') {
        this.onCambioRemoto(this.estado, prevActivas, nuevaCita, eventoTipo);
      }
    } catch (_) {
    } finally {
      this._sincronizandoRemoto = false;
    }
  }

  esNavegadorMovil(userAgent = (typeof navigator !== 'undefined' ? navigator.userAgent : '')) {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|OPR\/|Mobile/i.test(String(userAgent || ''));
  }

  detectarNavegador(userAgent = (typeof navigator !== 'undefined' ? navigator.userAgent : '')) {
    const ua = String(userAgent || '');
    const esAndroid = /Android/i.test(ua);
    const esOpera = /OPR\/|Opera/i.test(ua);
    const esMovil = this.esNavegadorMovil(ua);
    return { esAndroid, esOpera, esMovil };
  }

  obtenerTodasLasHoras() {
    return Object.values(CONFIG_BARBERIA.horariosPorFranja).flat();
  }

  esDiaNoLaborableGeneral(fechaISO, hoyISO) {
    if (this.esMartesDescanso(fechaISO)) return true;
    if (fechaISO === hoyISO && this.estado.cerradoHoy) return true;
    return (this.estado.diasBloqueados || []).includes(fechaISO);
  }

  esBarberoNoDisponibleEnFecha(barberoId, fechaISO, hoyISO) {
    if (this.esDiaNoLaborableGeneral(fechaISO, hoyISO)) return true;
    const barbero = this.estado.barberos.find(b => b.id === barberoId) || this.estado.barberos[0];
    if (!barbero) return true;
    if (fechaISO === hoyISO && !barbero.activoHoy) return true;
    const listaBarbero = (this.estado.diasBloqueadosPorBarbero && this.estado.diasBloqueadosPorBarbero[barbero.id]) || [];
    return listaBarbero.includes(fechaISO);
  }

  esDiaNoLaborable(fechaISO, hoyISO, barberoId = null) {
    if (this.esDiaNoLaborableGeneral(fechaISO, hoyISO)) return true;
    const targetId = barberoId || 'el-chamo';
    return this.esBarberoNoDisponibleEnFecha(targetId, fechaISO, hoyISO);
  }

  tieneAlgunBarberoBloqueadoEnFecha(fechaISO, hoyISO) {
    if (this.esDiaNoLaborableGeneral(fechaISO, hoyISO)) return false;
    return this.esBarberoNoDisponibleEnFecha('el-chamo', fechaISO, hoyISO);
  }

  obtenerPrecioFinal(precioBase, servicioId = null) {
    const d = this.estado.descuento;
    if (!d || !d.activo || !d.porcentaje) return precioBase;
    if (servicioId && Array.isArray(d.serviciosIds) && !d.serviciosIds.includes(servicioId)) {
      return precioBase;
    }
    const rebaja = Math.round((precioBase * Number(d.porcentaje)) / 100);
    return Math.max(0, precioBase - rebaja);
  }

  estaHoraOcupada(fechaISO, barberoId, hora) {
    return this.estado.citas.some(
      c => c.estado !== 'Cancelada' &&
           c.fecha === fechaISO &&
           c.hora === hora
    );
  }

  obtenerEstadoBarberoEnFecha(barberoId, fechaISO, hoyISO) {
    const barbero = this.estado.barberos.find(b => b.id === barberoId) || this.estado.barberos[0];
    if (!barbero) return { disponibleDia: false, etiqueta: 'No disponible', libreAhora: false, proximaHoraLibre: null };

    if (this.esMartesDescanso(fechaISO)) {
      return {
        disponibleDia: false,
        etiqueta: 'Descanso fijo (martes)',
        libreAhora: false,
        proximaHoraLibre: null
      };
    }

    if (this.esDiaNoLaborableGeneral(fechaISO, hoyISO)) {
      return {
        disponibleDia: false,
        etiqueta: fechaISO === hoyISO ? 'Hoy no se trabaja' : 'Día cerrado',
        libreAhora: false,
        proximaHoraLibre: null
      };
    }

    if (fechaISO === hoyISO && !barbero.activoHoy) {
      return { disponibleDia: false, etiqueta: 'No disponible hoy', libreAhora: false, proximaHoraLibre: null };
    }

    const listaBarbero = (this.estado.diasBloqueadosPorBarbero && this.estado.diasBloqueadosPorBarbero[barbero.id]) || [];
    if (listaBarbero.includes(fechaISO)) {
      return {
        disponibleDia: false,
        etiqueta: fechaISO === hoyISO ? 'No disponible hoy' : 'No trabaja en esta fecha',
        libreAhora: false,
        proximaHoraLibre: null
      };
    }

    const horas = this.obtenerTodasLasHoras();
    const ahora = new Date();
    const minutosAhora = ahora.getHours() * 60 + ahora.getMinutes();
    const aMinutos = hStr => {
      const [hh, mm] = hStr.split(':').map(Number);
      return hh * 60 + mm;
    };

    if (fechaISO === hoyISO) {
      const futuros = horas.filter(h => aMinutos(h) > minutosAhora);
      const proximoLibre = futuros.find(h => !this.estaHoraOcupada(fechaISO, barbero.id, h)) || null;
      if (proximoLibre) {
        return {
          disponibleDia: true,
          libreAhora: true,
          proximaHoraLibre: proximoLibre,
          etiqueta: `Libre hoy · Próximo turno ${proximoLibre}`
        };
      }
      return {
        disponibleDia: false,
        libreAhora: false,
        proximaHoraLibre: null,
        etiqueta: 'Agenda llena por hoy'
      };
    }

    const libresDia = horas.filter(h => !this.estaHoraOcupada(fechaISO, barbero.id, h));
    if (!libresDia.length) {
      return {
        disponibleDia: false,
        libreAhora: false,
        proximaHoraLibre: null,
        etiqueta: 'Agenda llena en esta fecha'
      };
    }

    return {
      disponibleDia: true,
      libreAhora: true,
      proximaHoraLibre: libresDia[0],
      etiqueta: `Libre desde las ${libresDia[0]} (${libresDia.length} turnos)`
    };
  }

  obtenerTurnoExpressHoy(hoyISO) {
    if (this.esDiaNoLaborableGeneral(hoyISO, hoyISO) || this.esBarberoNoDisponibleEnFecha('el-chamo', hoyISO, hoyISO)) {
      return null;
    }
    const barbero = this.estado.barberos[0];
    const horas = this.obtenerTodasLasHoras();
    const ahora = new Date();
    const minutosAhora = ahora.getHours() * 60 + ahora.getMinutes();

    for (const hora of horas) {
      const [hh, mm] = hora.split(':').map(Number);
      if (hh * 60 + mm > minutosAhora && !this.estaHoraOcupada(hoyISO, barbero.id, hora)) {
        return { fecha: hoyISO, hora, barbero };
      }
    }
    return null;
  }

  async crearCita(datos) {
    await this.consultarRemotoSiAplica();
    if (this.estaHoraOcupada(datos.fecha, 'el-chamo', datos.hora)) {
      throw new Error('HORA_OCUPADA');
    }
    const barbero = this.estado.barberos[0];
    const cita = {
      id: 'CITA-' + Date.now().toString(36).toUpperCase(),
      ...datos,
      barberoId: 'el-chamo',
      barberoNombre: barbero ? barbero.nombre : 'Barbero El Chamo',
      estado: 'Pendiente',
      recordatorioEnviado: false,
      confirmadaCliente: false,
      creadaEn: new Date().toISOString()
    };
    this.estado.citas.unshift(cita);
    this.registrarCitaSesion(cita.id);
    await this.emitirTiempoReal(cita, 'creada');
    return cita;
  }

  async confirmarAsistenciaCita(citaId) {
    const c = this.estado.citas.find(x => x.id === citaId);
    if (!c || c.estado === 'Cancelada') return c || null;
    c.estado = 'Confirmada';
    c.confirmadaCliente = true;
    await this.emitirTiempoReal(null, 'confirmada');
    return c;
  }

  async cancelarCita(citaId, motivo = 'Cancelada') {
    const c = this.estado.citas.find(x => x.id === citaId);
    if (!c) return null;
    c.estado = 'Cancelada';
    c.motivoCancelacion = motivo;
    await this.emitirTiempoReal(null, 'cancelada');
    return c;
  }

  async setCerradoHoy(valor) {
    this.estado.cerradoHoy = Boolean(valor);
    await this.emitirTiempoReal(null, null);
  }

  async setBarberoActivoHoy(barberoId, activo) {
    const b = this.estado.barberos.find(x => x.id === barberoId) || this.estado.barberos[0];
    if (b) b.activoHoy = Boolean(activo);
    await this.emitirTiempoReal(null, null);
  }

  async bloquearDiasLote(fechasISO, alcance = 'todos') {
    const validas = [...new Set((fechasISO || []).filter(f => /^\d{4}-\d{2}-\d{2}$/.test(f)))];
    if (!validas.length) return;

    const setDias = new Set(this.estado.diasBloqueados || []);
    validas.forEach(f => setDias.add(f));
    this.estado.diasBloqueados = [...setDias].sort();
    await this.emitirTiempoReal(null, null);
  }

  async desbloquearDia(fechaISO, alcance = 'todos') {
    this.estado.diasBloqueados = (this.estado.diasBloqueados || []).filter(d => d !== fechaISO);
    if (this.estado.diasBloqueadosPorBarbero && this.estado.diasBloqueadosPorBarbero['el-chamo']) {
      this.estado.diasBloqueadosPorBarbero['el-chamo'] = this.estado.diasBloqueadosPorBarbero['el-chamo'].filter(d => d !== fechaISO);
    }
    await this.emitirTiempoReal(null, null);
  }

  async actualizarServicio(servicioId, nombre, precio, duracion) {
    const s = this.estado.servicios.find(x => x.id === servicioId);
    if (!s) return;
    if (nombre && nombre.trim()) s.nombre = nombre.trim();
    s.precio = Math.max(0, Number(precio) || 0);
    if (duracion && duracion.trim()) s.duracion = duracion.trim();
    await this.emitirTiempoReal(null, null);
  }

  async agregarServicio(nombre, precio, duracion) {
    const nom = String(nombre || '').trim();
    if (!nom) return;
    const nuevoId = 'serv-' + Date.now().toString(36);
    this.estado.servicios.push({
      id: nuevoId,
      nombre: nom,
      precio: Math.max(0, Number(precio) || 0),
      duracion: String(duracion || '30 min').trim() || '30 min'
    });
    if (this.estado.descuento && Array.isArray(this.estado.descuento.serviciosIds)) {
      this.estado.descuento.serviciosIds.push(nuevoId);
    }
    await this.emitirTiempoReal(null, null);
  }

  async eliminarServicio(servicioId) {
    if (this.estado.servicios.length <= 1) return false;
    this.estado.servicios = this.estado.servicios.filter(s => s.id !== servicioId);
    if (this.estado.descuento && Array.isArray(this.estado.descuento.serviciosIds)) {
      this.estado.descuento.serviciosIds = this.estado.descuento.serviciosIds.filter(id => id !== servicioId);
    }
    await this.emitirTiempoReal(null, null);
    return true;
  }

  async guardarDescuento(activo, titulo, porcentaje, serviciosIds) {
    const idsValidos = new Set(this.estado.servicios.map(s => s.id));
    const listaLimpia = Array.isArray(serviciosIds)
      ? serviciosIds.filter(id => idsValidos.has(id))
      : [];

    this.estado.descuento = {
      activo: Boolean(activo),
      titulo: (titulo || 'Descuento especial').trim(),
      porcentaje: Math.max(0, Math.min(80, Number(porcentaje) || 0)),
      serviciosIds: listaLimpia
    };
    await this.emitirTiempoReal(null, null);
  }

  async agregarAviso(texto) {
    const limp = String(texto || '').trim();
    if (!limp) return;
    this.estado.avisos.unshift({
      id: 'av-' + Date.now().toString(36),
      texto: limp
    });
    await this.emitirTiempoReal(null, null);
  }

  async eliminarAviso(avisoId) {
    this.estado.avisos = this.estado.avisos.filter(a => a.id !== avisoId);
    await this.emitirTiempoReal(null, null);
  }

  async importarRespaldo(jsonTexto) {
    const parsed = JSON.parse(jsonTexto);
    this.estado = this._mezclarEstado(parsed);
    await this.emitirTiempoReal(null, null);
  }
}
