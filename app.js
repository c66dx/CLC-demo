// Logica de UI para la demo CLC:
// - Inicia la demo de forma manual
// - Pide el embed al backend
// - Maneja el estado basico en la franja superior
(() => {
  "use strict";

  const TIEMPO_ESPERA_MS = 15000;
  const ENDPOINT_EMBED = "/api/embed";

  // Referencias a elementos del DOM.
  const pantallaInicio = document.getElementById("landing");
  const pantallaSesion = document.getElementById("session");
  const botonIniciar = document.getElementById("startBtn");
  const botonAbrirEmbed = document.getElementById("openEmbedBtn");
  const botonSalir = document.getElementById("exitBtn");
  const indicadorEstado = document.getElementById("statusPill");
  const contenedorAvatar = document.getElementById("avatarWrap");

  // Estado interno de la UI y del embed.
  let temporizadorCarga = null;
  let ultimaUrlEmbed = null;
  let ultimaAdvertencia = null;

  // Cambia entre pantalla inicial y pantalla de sesion.
  function cambiarPantalla(activa) {
    if (activa === "landing") {
      pantallaInicio.classList.add("screen-active");
      pantallaSesion.classList.remove("screen-active");
      return;
    }
    pantallaInicio.classList.remove("screen-active");
    pantallaSesion.classList.add("screen-active");
  }

  // Actualiza la pastilla de estado con texto y estilo.
  function actualizarEstado({ title, desc, pill, ready, error }) {
    indicadorEstado.textContent = pill;

    indicadorEstado.classList.remove("pill-error", "pill-ready");
    if (error) {
      indicadorEstado.classList.add("pill-error");
    } else if (ready) {
      indicadorEstado.classList.add("pill-ready");
    }
  }

  // Intenta fullscreen para una experiencia de demo mas limpia.
  function solicitarPantallaCompleta() {
    const el = document.documentElement;
    if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  }

  // Elimina el iframe actual para reiniciar la sesion del avatar.
  function limpiarAvatar() {
    contenedorAvatar.innerHTML = "";
  }

  // Estado de error estandarizado.
  function mostrarError(mensaje) {
    actualizarEstado({
      pill: "Error de conexion",
      ready: false,
      error: true
    });
    console.warn("Error al cargar el avatar:", mensaje);
  }

  // Crea el iframe del embed (URL corta que viene del backend).
  function crearIframe(url) {
    const iframe = document.createElement("iframe");
    iframe.src = url;
    iframe.allow = "microphone";
    iframe.title = "LiveAvatar Javiera";
    return iframe;
  }

  // Llama al backend para generar un embed de corta duracion.
  async function obtenerUrlEmbed() {
    const controlador = new AbortController();
    const timeout = setTimeout(() => controlador.abort(), 12000);

    try {
      const respuesta = await fetch(ENDPOINT_EMBED, { signal: controlador.signal });
      const datos = await respuesta.json().catch(() => null);
      if (!respuesta.ok) {
        const detalles = datos?.details ? JSON.stringify(datos.details) : "sin detalles";
        throw new Error(`${datos?.error || "Error al crear embed"} (${detalles})`);
      }
      if (!datos?.url) {
        throw new Error("Respuesta sin URL del embed.");
      }
      ultimaUrlEmbed = datos.url;
      ultimaAdvertencia = datos.warning || null;
      return { url: datos.url, warning: ultimaAdvertencia };
    } finally {
      clearTimeout(timeout);
    }
  }

  // Flujo completo: pedir URL -> montar iframe -> esperar load.
  async function cargarAvatar() {
    limpiarAvatar();
    actualizarEstado({
      pill: "Preparando...",
      ready: false,
      error: false
    });

    let urlEmbed = null;
    let advertencia = null;
    try {
      const resultado = await obtenerUrlEmbed();
      urlEmbed = resultado.url;
      advertencia = resultado.warning;
    } catch (err) {
      mostrarError(err.message);
      return;
    }

    actualizarEstado({
      pill: "Conectando...",
      ready: false,
      error: false
    });

    const iframe = crearIframe(urlEmbed);
    let cargado = false;

    iframe.addEventListener("load", () => {
      cargado = true;
      if (temporizadorCarga) {
        clearTimeout(temporizadorCarga);
        temporizadorCarga = null;
      }
      actualizarEstado({
        pill: "Listo para hablar",
        ready: true,
        error: false
      });
    });

    contenedorAvatar.appendChild(iframe);

    temporizadorCarga = setTimeout(() => {
      if (!cargado) {
        mostrarError("Tiempo de espera agotado. Verifica tu conexion y los permisos.");
      }
    }, TIEMPO_ESPERA_MS);
  }

  // Inicia la demo y corta el autoinicio.
  function iniciarDemo() {
    cambiarPantalla("session");
    solicitarPantallaCompleta();
    cargarAvatar();
  }

  // Vuelve al inicio y reinicia el autoinicio.
  function salirDemo() {
    limpiarAvatar();
    cambiarPantalla("landing");
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  // Eventos de la UI principal.
  botonIniciar.addEventListener("click", iniciarDemo);
  botonAbrirEmbed.addEventListener("click", async () => {
    if (!ultimaUrlEmbed) {
      try {
        ultimaUrlEmbed = (await obtenerUrlEmbed()).url;
      } catch (err) {
        mostrarError(err.message);
        return;
      }
    }
    window.open(ultimaUrlEmbed, "_blank");
  });
  botonSalir.addEventListener("click", salirDemo);

})();

