/* AUTOMATIZADOR - Recordatorio 10 min antes, autocancelación y alertas por rol */
class AutomatizadorCitas {
  constructor(model, controller) {
    this.model = model;
    this.controller = controller;
    this.timerId = null;
  }

  iniciar() {
    this.detener();
    this.evaluarAhora();
    this.timerId = setInterval(() => this.evaluarAhora(), 15000);
  }

  detener() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  _fechaHoraCitaMs(fechaISO, horaStr) {
    if (!fechaISO || !horaStr) return null;
    const [y, m, d] = fechaISO.split('-').map(Number);
    const [hh, mm] = horaStr.split(':').map(Number);
    if (!y || !m || !d || Number.isNaN(hh) || Number.isNaN(mm)) return null;
    return new Date(y, m - 1, d, hh, mm, 0).getTime();
  }

  _reproducirTonoSuave() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        ctx.resume().catch(() => {});
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.36);
    } catch (_) {}
  }

  async _dispararNotificacionLocal(tag, titulo, cuerpo, esClienteDuenio = false, esAdmin = false) {
    if (!esClienteDuenio && !esAdmin) return;
    this._reproducirTonoSuave();

    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        if ('serviceWorker' in navigator && navigator.serviceWorker.ready) {
          const reg = await navigator.serviceWorker.ready;
          if (reg && typeof reg.showNotification === 'function') {
            await reg.showNotification(titulo, {
              body: cuerpo,
              icon: './icon-192.png',
              badge: './icon-192.png',
              tag,
              renotify: true,
              silent: false
            });
            return;
          }
        }
        new Notification(titulo, { body: cuerpo, icon: './icon-192.png', tag, silent: false });
      } catch (_) {}
    }
  }

  async notificarAdminCitaCreada(cita) {
    if (!this.model.esDispositivoAdmin || !cita) return;
    await this._dispararNotificacionLocal(
      `admin-cita-${cita.id}`,
      'Nueva cita agendada · Barbería Los Chamos',
      `${cita.clienteNombre} · ${cita.servicioNombre} el ${cita.fecha} a las ${cita.hora}`,
      false,
      true
    );
  }

  async notificarAdminCitaCancelada(cita) {
    if (!this.model.esDispositivoAdmin || !cita) return;
    await this._dispararNotificacionLocal(
      `admin-cancel-${cita.id}`,
      'Cita cancelada · Barbería Los Chamos',
      `${cita.clienteNombre} (${cita.fecha} ${cita.hora}) · ${cita.motivoCancelacion || 'Cancelada'}`,
      false,
      true
    );
  }

  async evaluarAhora() {
    const ahoraMs = Date.now();
    const ventanaMs = (CONFIG_BARBERIA.ventanaConfirmacionMin || 10) * 60 * 1000;
    let huboCambios = false;

    for (const cita of (this.model.estado.citas || [])) {
      if (cita.estado === 'Cancelada') continue;
      const inicioMs = this._fechaHoraCitaMs(cita.fecha, cita.hora);
      if (!inicioMs) continue;

      const msRestantes = inicioMs - ahoraMs;
      const esDuenio = this.model.misIdsSesion.has(String(cita.id).toUpperCase());

      // Si pasó la hora o venció la ventana de 10 min sin confirmar -> autocancelar
      if (msRestantes <= 0 && cita.estado === 'Pendiente' && !cita.confirmadaCliente) {
        cita.estado = 'Cancelada';
        cita.motivoCancelacion = 'Cancelada automáticamente (no confirmó en 10 min)';
        huboCambios = true;

        if (esDuenio) {
          await this._dispararNotificacionLocal(
            `cita-estado-${cita.id}`,
            'Cita cancelada automáticamente',
            `Tu cita del ${cita.fecha} a las ${cita.hora} fue cancelada por no confirmar a tiempo.`,
            true,
            false
          );
        }
        await this.notificarAdminCitaCancelada(cita);
        continue;
      }

      // Recordatorio 10 minutos antes de la fecha y hora exactas
      if (
        msRestantes > 0 &&
        msRestantes <= ventanaMs &&
        cita.estado === 'Pendiente' &&
        !cita.confirmadaCliente &&
        !cita.recordatorioEnviado
      ) {
        cita.recordatorioEnviado = true;
        huboCambios = true;

        if (esDuenio) {
          await this._dispararNotificacionLocal(
            `cita-estado-${cita.id}`,
            'Confirma tu cita en 10 minutos',
            `Tienes cita hoy/pronto a las ${cita.hora} con Barbero El Chamo. Confirma en Mis citas o se cancelará automáticamente.`,
            true,
            false
          );
        }
      }
    }

    if (huboCambios) {
      await this.model.emitirTiempoReal(null, 'automatizador');
      if (this.controller && typeof this.controller.refrescarTodo === 'function') {
        this.controller.refrescarTodo();
      }
    }
  }
}
