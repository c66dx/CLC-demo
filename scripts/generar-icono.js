// Genera el icono .ico para Windows a partir del logo CLC.
// Se usa en el empaquetado de Electron (electron-builder).
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import pngToIco from "png-to-ico";
import { spawnSync } from "child_process";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rutaEntrada = path.join(__dirname, "..", "assets", "logo-clc.png");
const rutaSalidaDir = path.join(__dirname, "..", "build");
const rutaCuadrada = path.join(rutaSalidaDir, "logo-clc-square.png");
const rutaSalida = path.join(rutaSalidaDir, "icon.ico");

if (!fs.existsSync(rutaEntrada)) {
  console.warn("WARN - No se encontro el logo para generar icono.");
  process.exit(0);
}

fs.mkdirSync(rutaSalidaDir, { recursive: true });

(async () => {
  try {
    // Genera una version cuadrada del logo (requerida por png-to-ico).
    const scriptPs = path.join(__dirname, "generar-icono.ps1");
    const resultado = spawnSync(
      "powershell",
      [
        "-NoProfile",
        "-ExecutionPolicy",
        "Bypass",
        "-File",
        scriptPs,
        "-Entrada",
        rutaEntrada,
        "-Salida",
        rutaCuadrada
      ],
      { stdio: "inherit" }
    );

    if (resultado.status !== 0) {
      throw new Error("Fallo al crear el PNG cuadrado para el icono.");
    }

    const buffer = await pngToIco(rutaCuadrada);
    fs.writeFileSync(rutaSalida, buffer);
    console.log("OK - Icono generado en build/icon.ico");
  } catch (err) {
    console.error("ERROR - No se pudo generar el icono:", err);
    process.exit(1);
  }
})();
