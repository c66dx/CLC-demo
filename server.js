// Backend para la demo CLC:
// - Sirve el frontend estatico
// - Crea embeds temporales via /v2/embeddings
// - Intenta aplicar voz/idioma con fallback
import express from "express";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Carga variables de entorno desde .env (busca en varias rutas).
const posiblesEnv = [
  path.join(process.cwd(), ".env"),
  path.join(__dirname, ".env"),
  typeof process.resourcesPath === "string"
    ? path.join(process.resourcesPath, ".env")
    : null
].filter(Boolean);

for (const rutaEnv of posiblesEnv) {
  if (fs.existsSync(rutaEnv)) {
    dotenv.config({ path: rutaEnv });
    break;
  }
}

// Variables necesarias para crear el embed.
const ENVS_REQUERIDAS = [
  "LIVEAVATAR_API_KEY",
  "LIVEAVATAR_AVATAR_ID",
  "LIVEAVATAR_CONTEXT_ID"
];

// Validacion simple para evitar errores silenciosos.
const faltantes = ENVS_REQUERIDAS.filter(key => !process.env[key]);
if (faltantes.length > 0) {
  console.error("Variables de entorno faltantes:", faltantes.join(", "));
}

const app = express();
app.use(express.json());
// Servimos el frontend estatico desde esta misma carpeta.
app.use(express.static(__dirname));

const BASE_API_LIVEAVATAR = "https://api.liveavatar.com/v2";

// Helper que llama a LiveAvatar y devuelve response + data.
async function solicitarEmbed(carga) {
  const respuesta = await fetch(`${BASE_API_LIVEAVATAR}/embeddings`, {
    method: "POST",
    headers: {
      "X-API-KEY": process.env.LIVEAVATAR_API_KEY,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(carga)
  });

  const datos = await respuesta.json().catch(() => null);
  return { response: respuesta, data: datos };
}

// Endpoint que genera un embed corto para el frontend.
app.get("/api/embed", async (_req, res) => {
  if (faltantes.length > 0) {
    return res.status(500).json({
      error: "Faltan variables de entorno",
      missing: faltantes
    });
  }

  // Sandbox opcional para pruebas (si se habilita en .env).
  const esSandbox = String(process.env.LIVEAVATAR_IS_SANDBOX || "false").toLowerCase() === "true";

  // Payload base para /v2/embeddings
  const cargaBase = {
    avatar_id: process.env.LIVEAVATAR_AVATAR_ID,
    context_id: process.env.LIVEAVATAR_CONTEXT_ID,
    is_sandbox: esSandbox
  };

  try {
    // Opcionales: voz e idioma (si la API los acepta).
    const vozId = process.env.LIVEAVATAR_VOICE_ID;
    const idioma = process.env.LIVEAVATAR_LANGUAGE;
    const region = process.env.LIVEAVATAR_LOCALE;
    const clavesIdioma = [];
    if (idioma) clavesIdioma.push("language");
    if (region) clavesIdioma.push("locale");

    const intentos = [];

    // Construye intentos en orden de preferencia.
    const agregarIntento = (claves, advertencia) => {
      const cargaIntento = { ...cargaBase };
      claves.forEach(clave => {
        if (clave === "voice_id" && vozId) cargaIntento.voice_id = vozId;
        if (clave === "language" && idioma) cargaIntento.language = idioma;
        if (clave === "locale" && region) cargaIntento.locale = region;
      });
      intentos.push({ payload: cargaIntento, warning: advertencia });
    };

    // Orden de fallback para maximizar compatibilidad.
    if (vozId && clavesIdioma.length > 0) {
      agregarIntento(["voice_id", ...clavesIdioma], null);
      agregarIntento([...clavesIdioma], "No se pudo aplicar la voz configurada. Se uso la voz por defecto.");
      agregarIntento(["voice_id"], "No se pudo fijar el idioma del embed. Se uso el idioma por defecto.");
      agregarIntento([], "No se pudo fijar voz ni idioma; se uso configuracion por defecto.");
    } else if (vozId) {
      agregarIntento(["voice_id"], null);
      agregarIntento([], "No se pudo aplicar la voz configurada. Se uso la voz por defecto.");
    } else if (clavesIdioma.length > 0) {
      agregarIntento([...clavesIdioma], null);
      agregarIntento([], "No se pudo fijar el idioma del embed. Se uso el idioma por defecto.");
    } else {
      agregarIntento([], null);
    }

    // Ejecuta intentos hasta encontrar uno valido.
    let respuesta = null;
    let datos = null;
    let advertencia = null;

    for (const intento of intentos) {
      ({ response: respuesta, data: datos } = await solicitarEmbed(intento.payload));
      if (respuesta.ok) {
        advertencia = intento.warning;
        break;
      }
    }

    if (!respuesta.ok) {
      return res.status(respuesta.status).json({
        error: "LiveAvatar embed error",
        details: datos
      });
    }

    const urlEmbed = datos?.data?.url;
    if (!urlEmbed) {
      return res.status(500).json({
        error: "Respuesta de LiveAvatar sin URL",
        details: datos
      });
    }

    // Enviamos el embed al frontend (warning es opcional).
    return res.json({ url: urlEmbed, warning: advertencia });
  } catch (err) {
    return res.status(500).json({
      error: "No se pudo crear el embed",
      details: err.message
    });
  }
});

// Healthcheck simple para Electron.
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

let servidorHttp = null;

// Arranca el servidor y devuelve la instancia (para Electron o CLI).
export function iniciarServidor() {
  if (servidorHttp) return servidorHttp;

  const PUERTO = process.env.PORT || 3000;
  servidorHttp = app.listen(PUERTO, "127.0.0.1", () => {
    console.log(`OK - Servidor CLC listo en http://127.0.0.1:${PUERTO}`);
    console.log("INFO - Para cerrar la app, presiona Ctrl + C en esta ventana.");
  });

  return servidorHttp;
}

// Si este archivo se ejecuta directo (node server.js), inicia el servidor.
const esEjecucionDirecta = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (esEjecucionDirecta) {
  iniciarServidor();
}
