// Proceso principal de Electron:
// - Evita abrir dos veces la app
// - Levanta el backend (server.js)
// - Abre la app local y permite microfono
import { app, BrowserWindow, session } from "electron";
import path from "path";
import { fileURLToPath } from "url";
import { iniciarServidor } from "./server.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Puerto local donde corre el backend Express.
const PUERTO = process.env.PORT || 3000;
const URL_SERVIDOR = `http://127.0.0.1:${PUERTO}`;

// Forzar idioma del navegador (best effort) para el embed.
app.commandLine.appendSwitch("lang", "es-CL");

let ventanaPrincipal = null;
let servidorBackend = null;
const rutaIcono = app.isPackaged
  ? path.join(process.resourcesPath, "icon.ico")
  : path.join(__dirname, "build", "icon.ico");

// Evita abrir dos instancias de la app.
const tieneBloqueo = app.requestSingleInstanceLock();

if (!tieneBloqueo) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (ventanaPrincipal) {
      if (ventanaPrincipal.isMinimized()) ventanaPrincipal.restore();
      ventanaPrincipal.focus();
    }
  });
}

// Levanta el backend dentro del mismo proceso.
function iniciarBackend() {
  if (servidorBackend) return;
  try {
    servidorBackend = iniciarServidor();
  } catch (err) {
    console.error("Error iniciando backend:", err);
  }
}

// Espera a que el backend responda antes de cargar la UI.
async function esperarBackend(reintentos = 30, esperaMs = 300) {
  for (let i = 0; i < reintentos; i += 1) {
    try {
      const respuesta = await fetch(`${URL_SERVIDOR}/health`);
      if (respuesta.ok) return true;
    } catch {
      // ignore
    }
    await new Promise(resolve => setTimeout(resolve, esperaMs));
  }
  return false;
}

// Crea la ventana principal de Electron.
async function crearVentana() {
  if (ventanaPrincipal) return;

  ventanaPrincipal = new BrowserWindow({
    width: 1400,
    height: 900,
    backgroundColor: "#f2f6fb",
    show: true,
    icon: rutaIcono,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      autoplayPolicy: "no-user-gesture-required"
    }
  });

  // Carga la UI local (servida por Express).
  const cargarApp = () => {
    ventanaPrincipal.loadURL(URL_SERVIDOR).catch(() => {});
  };

  ventanaPrincipal.webContents.on("did-fail-load", () => {
    setTimeout(cargarApp, 1500);
  });

  // Esperamos el backend, pero si no llega igual intentamos cargar.
  const backendListo = await esperarBackend();
  if (!backendListo) {
    setTimeout(cargarApp, 1000);
  } else {
    cargarApp();
  }

  ventanaPrincipal.on("closed", () => {
    ventanaPrincipal = null;
  });
}

// Ciclo de vida principal.
app.whenReady().then(async () => {
  iniciarBackend();

  // Permite microfono dentro de la app.
  await session.defaultSession.setPermissionRequestHandler(
    (_webContents, permission, callback) => {
      callback(permission === "media");
    }
  );

  await crearVentana();
});

app.on("window-all-closed", () => {
  if (servidorBackend) {
    servidorBackend.close();
    servidorBackend = null;
  }

  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    crearVentana();
  }
});
