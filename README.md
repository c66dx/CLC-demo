# CLC Demo - Copiloto Clinico

Este proyecto muestra una demo de un copiloto clinico con LiveAvatar, embebido en una app de escritorio (Electron) y servido por un backend chico (Express).

## Requisitos
- Node.js 18+.
- Windows 10/11.
- Acceso a Internet para consumir LiveAvatar.

## Instalacion
1. Instalar dependencias:
   - `npm install`

## Variables de entorno (.env)
Crear/editar el archivo `.env` en la raiz del proyecto.

Campos obligatorios:
- `LIVEAVATAR_API_KEY`  (API key de LiveAvatar)
- `LIVEAVATAR_AVATAR_ID`
- `LIVEAVATAR_CONTEXT_ID`

Campos opcionales:
- `LIVEAVATAR_VOICE_ID`
- `LIVEAVATAR_LANGUAGE` (ej: `es`)
- `LIVEAVATAR_LOCALE`   (ej: `es-CL`)
- `LIVEAVATAR_IS_SANDBOX` (`true`/`false`)

Ejemplo minimo:
```
LIVEAVATAR_API_KEY=TU_API_KEY
LIVEAVATAR_AVATAR_ID=TU_AVATAR_ID
LIVEAVATAR_CONTEXT_ID=TU_CONTEXT_ID
LIVEAVATAR_VOICE_ID=TU_VOICE_ID
LIVEAVATAR_LANGUAGE=es
LIVEAVATAR_LOCALE=es-CL
```

## Como ejecutar
- App de escritorio (Electron + server interno):
  - `npm start`

- Solo backend (para probar en navegador):
  - `npm run start:web`
  - abrir `http://127.0.0.1:3000`

## Estructura del proyecto
- `index.html`
  - HTML principal de la UI.
  - Textos de la demo y estructura de pantallas.

- `styles.css`
  - Estilos visuales inspirado en la página web de Clinica Las Condes.
  - Define layout, tipografia, colores, contenedores y tamaños.

- `app.js`
  - Logica de UI: inicio manual y cambio de pantallas.
  - Llama a `GET /api/embed` y monta el iframe del avatar.

- `server.js`
  - Backend Express.
  - Expone `GET /api/embed` que crea el embed via LiveAvatar.
  - Aplica voz/idioma con fallback.

- `main.js`
  - Entrada de Electron.
  - Levanta el server y carga `http://127.0.0.1:3000`.

- `assets/`
  - Logos y recursos visuales.

- `scripts/generar-icono.js`
  - Genera `build/icon.ico` desde `assets/logo-clc.png` para el .exe.
  - Usa PowerShell para crear un PNG cuadrado antes de convertirlo.

## Flujo general
1. `main.js` inicia Electron y el server.
2. `server.js` sirve el frontend y crea el embed al pedir `/api/embed`.
3. `app.js` pide el embed y monta el iframe con el avatar.
4. El usuario conversa con el avatar dentro del iframe.

## Cambios comunes
- Cambiar logos:
  - Reemplazar archivos en `assets/` y ajustar tamaños en `styles.css`.

- Cambiar textos de la demo:
  - Editar `index.html` (titulos, subtitulos, botones).

- Cambiar estilos:
  - Editar `styles.css`.

- Cambiar contexto/voz/idioma:
  - Editar `.env` (context_id, voice_id, language, locale).

## Limitaciones conocidas
- El selector de idioma y algunos controles viven dentro del iframe de LiveAvatar.
  No se pueden estilizar ni ocultar desde el CSS externo.
- El microfono requiere https o localhost.
- La calidad del audio puede variar segun red/dispositivo.

## Solucion de problemas
- Error al cargar avatar:
  - Revisar `.env` y que `LIVEAVATAR_API_KEY` sea valida.
  - Verificar que el server este corriendo (puerto 3000).

- Audio cortado o saludo incompleto:
  - Reintentar la sesion y revisar permisos de microfono.
  - Probar con otra red o dispositivo de audio.

## Seguridad
- No subir `.env` a repositorios publicos.
- No compartir la API key en capturas.


## Crear .exe para presentacion
1. Instalar dependencias (incluye electron-builder):
   - `npm install`
2. Generar instalador (tambien crea el icono):
   - `npm run build`
3. Resultado:
   - `dist/CLC Demo Setup.exe` (instalador)
   - Tambien queda `dist/win-unpacked/CLC Demo.exe` (portable)

Nota: el `.env` se copia a `dist/win-unpacked/resources/.env` (portable) y dentro de la carpeta `resources` del instalador.
Si necesitas cambiar API key o IDs, edita el `.env` del proyecto y vuelve a ejecutar `npm run build`, o edita el archivo dentro de `resources`.

