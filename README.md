# pushArg — Frontend

App interna del equipo: proyectos, tareas, pagos y reparto, clientes y bóveda de accesos
(React + Vite + Tailwind CSS + Lucide).

Lo que le falta al backend para que todo se comparta entre el equipo: [docs/BACKEND.md](docs/BACKEND.md).

## Comandos

```bash
npm install
npm run dev             # http://localhost:3000
npm run build           # build de producción en dist/
npm run test:vault      # chequeo del cifrado de la bóveda
npm run electron:dev    # app de escritorio en modo desarrollo
npm run electron:build  # instalador de Windows en release/
```

`VITE_API_URL` apunta al backend (por defecto el de Render).

## Instalar la app

### PC (Windows)

`npm run electron:build` genera `release/pushArg Finanzas Setup <versión>.exe`. Se instala como
cualquier programa y deja acceso directo en el escritorio. Para Mac o Linux, cambiar `--win` por
`--mac` o `--linux` en el script (el de Mac hay que generarlo desde una Mac).

### Celulares (Android e iPhone)

La app es una PWA: se instala desde el navegador, sin tiendas. Primero hay que publicar `dist/`
en un hosting con HTTPS (Vercel, Netlify o Render static site) y agregar ese dominio a
`ALLOWED_ORIGINS` del backend.

- **Android (Chrome):** abrir la URL, menú ⋮ › **Instalar app**.
- **iPhone (Safari):** abrir la URL, botón Compartir › **Agregar a inicio**.

Se abre a pantalla completa con el logo de pushArg.

## Actualizaciones automáticas

Cada deploy de `dist/` llega solo a todas las versiones (navegador, celulares y PC):

- La app consulta `version.json` cada 5 minutos y al volver a la ventana. Si hay un build nuevo,
  avisa y se recarga sola en cuanto se minimiza (o con el botón **Actualizar ahora**).
- La app de PC carga la web publicada: poner la URL en `"appUrl"` de `package.json` antes de
  `npm run electron:build`. Sin conexión usa la copia que trae el instalador. El instalador hay que
  regenerarlo solo si cambia `electron/`.
- Después de actualizar se muestra la ventana **Novedades**. Antes de cada deploy, agregar arriba
  de todo en [src/changelog.js](src/changelog.js) una entrada con versión nueva y el detalle de los
  cambios (`npm run test:changelog` la valida).

Si más adelante quieren publicarla en Play Store o App Store, se puede envolver este mismo build
con Capacitor; para iOS hace falta una Mac con Xcode y una cuenta de Apple Developer.
