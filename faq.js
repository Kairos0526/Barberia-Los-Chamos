/* PREGUNTAS FRECUENTES (FAQ) Y WHATSAPP - Barbería Los Chamos */
(function () {
  const WA_NUMERO = '573178739692';
  const WA_TEXTO = 'Hola Barbería Los Chamos, tengo una consulta sobre las citas y servicios.';
  const WA_URL = `https://wa.me/${WA_NUMERO}?text=${encodeURIComponent(WA_TEXTO)}`;

  const PREGUNTAS_FRECUENTES = [
    {
      pregunta: '¿A qué número me puedo contactar para mis dudas?',
      respuesta:
        'Puedes escribirnos directamente por WhatsApp al +57 317 873 9692. Atendemos consultas sobre citas, estilos y disponibilidad.',
      mostrarWhatsapp: true
    },
    {
      pregunta: '¿Cuál es el horario de atención y qué días cierran?',
      respuesta:
        'Atendemos de lunes a domingo de 8:00 a. m. a 1:00 p. m. y de 2:00 p. m. a 7:00 p. m. Descansamos todos los martes.'
    },
    {
      pregunta: '¿Dónde está ubicada la barbería?',
      respuesta:
        'Estamos en Mesetas, Meta (cerca de la Panadería El Campesino).'
    },
    {
      pregunta: '¿Cuáles son los servicios y su duración?',
      respuesta:
        'Corte de cabello clásico (30 min), Corte + textura (40 min) y Corte + barba (50 min). Los precios vigentes en COP aparecen al elegir el servicio.'
    },
    {
      pregunta: '¿Qué métodos de pago aceptan?',
      respuesta:
        'Aceptamos pago en efectivo en el local y transferencia por Nequi al +57 315 819 7699.'
    },
    {
      pregunta: '¿Cómo funciona la confirmación y el recordatorio de mi cita?',
      respuesta:
        'La app envía una notificación automática 10 minutos antes de tu hora. Si necesitas cancelar o reprogramar, puedes hacerlo desde la pestaña "Mis citas" con tu código.'
    }
  ];

  function inyectarEstilosFAQ() {
    if (document.getElementById('faq-chamos-styles')) return;
    const style = document.createElement('style');
    style.id = 'faq-chamos-styles';
    style.textContent = `
      .faq-lista {
        display: flex;
        flex-direction: column;
        gap: 9px;
        margin-top: 4px;
      }

      .faq-item {
        background: var(--bg-tarjeta, #151923);
        border: 1px solid var(--borde, rgba(148, 163, 184, 0.16));
        border-radius: var(--radio-md, 11px);
        overflow: hidden;
        transition: border-color 0.15s ease;
      }

      .faq-item.abierto {
        border-color: var(--borde-fuerte, rgba(96, 165, 250, 0.45));
      }

      .faq-pregunta-btn {
        width: 100%;
        background: transparent;
        border: none;
        color: var(--blanco, #f8fafc);
        text-align: left;
        padding: 12px 14px;
        font-size: 0.9rem;
        font-weight: 600;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        cursor: pointer;
      }

      .faq-pregunta-btn:hover {
        background: var(--bg-hover, #1d2433);
      }

      .faq-icono {
        color: var(--azul-brillo, #60a5fa);
        font-size: 1.1rem;
        font-weight: 800;
        transition: transform 0.18s ease, color 0.18s ease;
        flex-shrink: 0;
      }

      .faq-item.abierto .faq-icono {
        transform: rotate(45deg);
        color: var(--rojo, #e11d48);
      }

      .faq-respuesta {
        padding: 10px 14px 13px 14px;
        font-size: 0.86rem;
        line-height: 1.5;
        color: #cbd5e1;
        border-top: 1px solid var(--borde, rgba(148, 163, 184, 0.16));
      }

      .faq-respuesta[hidden] {
        display: none !important;
      }

      .faq-wa-inline {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        margin-top: 9px;
        padding: 7px 12px;
        border-radius: 9px;
        background: var(--verde-suave, rgba(16, 185, 129, 0.16));
        border: 1px solid rgba(16, 185, 129, 0.45);
        color: #6ee7b7;
        font-size: 0.82rem;
        font-weight: 700;
        text-decoration: none;
      }

      .faq-wa-inline:hover {
        background: rgba(16, 185, 129, 0.26);
      }

      .faq-footer-wa {
        margin-top: 14px;
        padding-top: 12px;
        border-top: 1px solid var(--borde, rgba(148, 163, 184, 0.16));
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .faq-footer-texto {
        margin: 0;
        font-size: 0.82rem;
        color: var(--texto-sec, #94a3b8);
        text-align: center;
      }

      .faq-btn-whatsapp-directo {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        width: 100%;
        padding: 12px 16px;
        border-radius: var(--radio-md, 11px);
        background: var(--verde, #10b981);
        color: #052e16;
        font-size: 0.9rem;
        font-weight: 800;
        text-decoration: none;
        transition: filter 0.15s ease;
      }

      .faq-btn-whatsapp-directo:hover {
        filter: brightness(1.07);
      }
    `;
    document.head.appendChild(style);
  }

  function inicializarFAQ() {
    let btnFlotante = document.getElementById('btn-faq-flotante');
    if (!btnFlotante) {
      btnFlotante = document.createElement('button');
      btnFlotante.id = 'btn-faq-flotante';
      btnFlotante.type = 'button';
      btnFlotante.className = 'wa-float-btn';
      btnFlotante.setAttribute('aria-label', 'Preguntas frecuentes y contacto');
      btnFlotante.setAttribute('title', 'Preguntas frecuentes y WhatsApp');
      btnFlotante.textContent = '?';
      document.body.appendChild(btnFlotante);
    }

    if (document.getElementById('modal-faq-chamos')) return;

    const modal = document.createElement('div');
    modal.id = 'modal-faq-chamos';
    modal.className = 'modal-backdrop';
    modal.hidden = true;

    const itemsHTML = PREGUNTAS_FRECUENTES.map((item, index) => {
      const btnExtra = item.mostrarWhatsapp
        ? `<br><a class="faq-wa-inline" href="${WA_URL}" target="_blank" rel="noopener noreferrer">Escribir al WhatsApp (+57 317 873 9692)</a>`
        : '';
      return `
        <div class="faq-item" data-faq-index="${index}">
          <button type="button" class="faq-pregunta-btn" aria-expanded="false">
            <span>${item.pregunta}</span>
            <span class="faq-icono">+</span>
          </button>
          <div class="faq-respuesta" hidden>
            ${item.respuesta}
            ${btnExtra}
          </div>
        </div>
      `;
    }).join('');

    modal.innerHTML = `
      <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="titulo-faq-chamos">
        <div class="modal-header">
          <div>
            <span class="badge-ok">AYUDA RÁPIDA</span>
            <h2 id="titulo-faq-chamos">Preguntas frecuentes</h2>
          </div>
          <button type="button" id="btn-cerrar-faq" class="btn-close" aria-label="Cerrar">✕</button>
        </div>

        <div class="faq-lista">
          ${itemsHTML}
        </div>

        <div class="faq-footer-wa">
          <p class="faq-footer-texto">¿Tienes otra duda o quieres atención directa?</p>
          <a class="faq-btn-whatsapp-directo" href="${WA_URL}" target="_blank" rel="noopener noreferrer">
            <span>Contactar por WhatsApp (+57 317 873 9692)</span>
          </a>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const cerrarModal = () => {
      modal.hidden = true;
    };

    const abrirModal = () => {
      modal.hidden = false;
    };

    btnFlotante.addEventListener('click', abrirModal);
    modal.querySelector('#btn-cerrar-faq').addEventListener('click', cerrarModal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) cerrarModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.hidden) cerrarModal();
    });

    const items = modal.querySelectorAll('.faq-item');
    items.forEach((itemEl) => {
      const btn = itemEl.querySelector('.faq-pregunta-btn');
      const resp = itemEl.querySelector('.faq-respuesta');
      btn.addEventListener('click', () => {
        const estabaAbierto = itemEl.classList.contains('abierto');
        items.forEach((otro) => {
          otro.classList.remove('abierto');
          otro.querySelector('.faq-pregunta-btn').setAttribute('aria-expanded', 'false');
          otro.querySelector('.faq-respuesta').hidden = true;
        });
        if (!estabaAbierto) {
          itemEl.classList.add('abierto');
          btn.setAttribute('aria-expanded', 'true');
          resp.hidden = false;
        }
      });
    });
  }


  function inicializarZoomQR() {
    const qrImgs = document.querySelectorAll('.nequi-qr-img');
    if (!qrImgs.length || document.getElementById('modal-qr-chamos')) return;

    const modalQR = document.createElement('div');
    modalQR.id = 'modal-qr-chamos';
    modalQR.className = 'modal-backdrop';
    modalQR.hidden = true;
    modalQR.innerHTML = `
      <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="titulo-qr-chamos">
        <div class="modal-header">
          <div>
            <span class="badge-ok">PAGO CON NEQUI</span>
            <h2 id="titulo-qr-chamos">Escanear código QR</h2>
          </div>
          <button type="button" id="btn-cerrar-qr" class="btn-close" aria-label="Cerrar">✕</button>
        </div>
        <img src="nequi-qr.png" alt="Código QR ampliado Chamo Barber Nequi" class="modal-qr-ampliado-img">
        <p class="faq-footer-texto">Número Nequi: <strong>+57 315 819 7699</strong> · Chamo Barber</p>
      </div>
    `;
    document.body.appendChild(modalQR);

    const cerrarQR = () => {
      modalQR.hidden = true;
    };

    qrImgs.forEach((img) => {
      img.addEventListener('click', () => {
        modalQR.hidden = false;
      });
    });

    modalQR.querySelector('#btn-cerrar-qr').addEventListener('click', cerrarQR);
    modalQR.addEventListener('click', (e) => {
      if (e.target === modalQR) cerrarQR();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modalQR.hidden) cerrarQR();
    });
  }

  function init() {
    inyectarEstilosFAQ();
    inicializarFAQ();
    inicializarZoomQR();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
