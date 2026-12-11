# Lo que le falta al backend

El front rediseñado (Inicio, Proyectos, Tareas, Pagos, Clientes, Bóveda) ya llama a los endpoints
de abajo. Mientras no existan, las tareas, los clientes y los accesos de la bóveda se guardan
**solo en el navegador de cada dispositivo** (`localStorage`, con `src/lib/useSyncedList.js`), así
que el equipo todavía no los comparte. Cuando un endpoint responda, el front sube una sola vez lo
que se cargó sin conexión y desde ahí manda el servidor. No hace falta cambiar nada en el front.

Todo esto va en el repo `finanzaspusharg-back-end` (Express + Mongoose).

Reglas comunes a cada colección nueva:

- Todas las rutas van bajo `/api`, piden un JWT válido (`Authorization: Bearer …`) y responden JSON.
- `GET /<colección>` devuelve un **array**. `POST` devuelve el documento creado (con `_id`).
  `PUT /<colección>/:id` recibe un body parcial y devuelve el documento actualizado. `DELETE`
  responde 200 o 204.
- Los modelos llevan `timestamps: true`. Guardar `createdBy` / `updatedBy` (id de usuario) desde
  `req.user`.

---

## 0. Seguridad primero (bloqueante)

Esto tiene que estar **antes** de cargar contraseñas reales o datos de clientes.

1. **La API está abierta a cualquiera.** `middleware/authMiddleware.js` deja pasar cualquier
   request sin token válido como `pushArg Team Admin`. Cualquiera que encuentre la URL de Render
   puede leer y borrar todos los proyectos y pagos. Hay que cambiar `protect` para que responda
   `401` si el token falta, es inválido o venció, y sacar el "shared team access".
2. **Credenciales de demo.** El front ya no tiene el botón de demo, pero la cuenta
   `admin@pusharg.com` / `admin123` estuvo publicada en el bundle. Borrar esa cuenta.
3. **Registro abierto.** Ver la sección siguiente: el registro se cierra del todo.
4. **CORS.** Agregar a `ALLOWED_ORIGINS` el dominio donde se publique la app web/celular (por
   ejemplo `https://app.pusharg.com`). Electron manda `Origin: null`, que ya está permitido.
5. **Límite de intentos de login.** Sumar `express-rate-limit` a `POST /api/auth/login` (por
   ejemplo 10 intentos cada 15 minutos por IP).

## 0.1 Login cerrado para el equipo (sin registro)

Son 4 personas: las cuentas las crea un admin, nadie se registra solo. El front ya quedó así: solo
email + contraseña, sin pestaña de registro ni botón de demo, y si cualquier request devuelve
`401` cierra la sesión y vuelve al login. Al abrir la app llama a `GET /api/auth/me` para validar
el token guardado.

1. **Sacar el registro.** Borrar `POST /api/auth/register` (ruta y controller). Sin ruta no hay
   código de invitación que filtrar ni adivinar.
2. **Crear las cuentas por consola.** Agregar `src/scripts/createUser.js` y en `package.json`:
   `"user:create": "node src/scripts/createUser.js"` y
   `"user:reset-password": "node src/scripts/resetPassword.js"`.
   - Pide por consola nombre, alias, email, rol (`Admin` o `Miembro`) y contraseña (oculta, mínimo
     10 caracteres, dos veces). Se conecta con `MONGODB_URI` y guarda con bcrypt.
   - Se corre local (con el `.env` de producción) o desde la Shell de Render.
   - Con esto se crean las 4 cuentas. Cada uno después cambia su contraseña desde Configuración.
3. **Limpiar usuarios viejos.** Borrar `admin@pusharg.com` y cualquier usuario que se haya creado
   con el registro abierto. Revisar `db.users.find({}, { email: 1, role: 1 })`.
4. **Cambio de contraseña seguro.** En `PUT /api/auth/profile`, si viene `password` (o cambia el
   `email`), exigir `currentPassword` y verificarlo con `matchPassword`; si no coincide, `401`. El
   front ya lo manda. Mínimo 10 caracteres para la nueva. Subir bcrypt a costo 12.
5. **Poder revocar sesiones.** Agregar `tokenVersion: { type: Number, default: 0 }` a `User`,
   firmar el JWT con `{ id, tv: user.tokenVersion }` y en `protect` responder `401` si
   `decoded.tv !== user.tokenVersion`. Al cambiar la contraseña, `tokenVersion += 1`: se cierran
   las sesiones en todos los dispositivos (sirve si alguien pierde el celular).
6. **Duración del token.** Bajar `expiresIn` de `30d` a `7d`.
7. **`JWT_SECRET` fuerte.** Al menos 48 bytes al azar:
   `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"`. Si el actual es
   corto o alguna vez estuvo en el repo, rotarlo (desloguea a todos una vez).
8. **Headers.** `app.use(helmet())`.
9. **Más adelante:** segundo factor con app autenticadora (TOTP) para los admins.

---

## 1. Equipo: `GET /api/users`

Lo usan los filtros por persona, los responsables de tareas y el formulario de reparto.

```js
// respuesta
[{ _id, name, alias, email, role, avatar }] // nunca el hash de la contraseña
```

`role`: `'Admin' | 'Miembro'`. Solo los admins deberían poder borrar proyectos, movimientos y
accesos de la bóveda (chequear `req.user.role` en esas rutas).

## 2. Tareas: `/api/tasks`

`GET`, `POST`, `PUT /:id`, `DELETE /:id`.

```js
const TaskSchema = new mongoose.Schema({
  title:     { type: String, required: true, trim: true },
  projectId: { type: String, default: '' },      // '' = "Interno"
  assignee:  { type: String, default: '' },      // nombre; más adelante: ref a User
  due:       { type: String, default: '' },      // 'YYYY-MM-DD'
  priority:  { type: String, enum: ['Alta', 'Media', 'Baja'], default: 'Media' },
  status:    { type: String, enum: ['todo', 'doing', 'review', 'done'], default: 'todo' },
  notes:     { type: String, default: '' },
  createdBy: String,
}, { timestamps: true });
```

## 3. Clientes: `/api/clients`

`GET`, `POST`, `PUT /:id`, `DELETE /:id`. Los proyectos siguen vinculados al cliente por nombre
(`project.client`), así que `name` tiene que ser único.

```js
const ContactSchema = new mongoose.Schema({
  name: String, role: String, email: String, phone: String,
}, { _id: false });

const ClientSchema = new mongoose.Schema({
  name:      { type: String, required: true, unique: true, trim: true },
  industry:  { type: String, default: '' },
  cuit:      { type: String, default: '' },
  iva:       { type: String, default: 'Responsable inscripto' },
  invoicing: { type: String, default: '' },     // ej. "Factura A · 30 días"
  address:   { type: String, default: '' },
  contacts:  [ContactSchema],
  notes:     { type: String, default: '' },
}, { timestamps: true });
```

Si se renombra un cliente, actualizar `client` en sus proyectos y movimientos en el mismo request.

## 4. Bóveda: `/api/vault`

La bóveda se cifra de punta a punta en el navegador (`src/lib/vaultCrypto.js`: PBKDF2-SHA256 con
600.000 iteraciones y después AES-256-GCM). **El servidor nunca recibe la clave maestra ni ningún
dato en claro**, y no tiene que intentar descifrar nada: guarda bloques opacos.

### 4.1 Meta (un único documento para todo el equipo)

`GET /api/vault/meta` devuelve el documento, o `404` si la bóveda nunca se creó.
`PUT /api/vault/meta` lo crea **solo si todavía no existe**. Si ya existe, responder `409`:
pisarlo dejaría ilegibles todos los accesos para todos.

```js
{ v: 1, salt: String, iterations: Number, check: { iv: String, ct: String } }
```

Cambiar la clave maestra necesita un flujo de "rotación" (recifrar cada acceso en el navegador y
reemplazar meta + accesos en una transacción). Queda para más adelante.

### 4.2 Accesos: `/api/vault/items`

`GET`, `POST`, `PUT /:id`, `DELETE /:id`.

```js
const VaultItemSchema = new mongoose.Schema({
  iv:        { type: String, required: true },
  ct:        { type: String, required: true, maxlength: 20000 },
  projectId: { type: String, default: '' },   // carpeta; '' = Interno pushArg
  updatedAt: String,                          // lo pone el cliente cuando cambia la clave
  updatedBy: String,
  createdBy: String,
}, { timestamps: true });
```

Validar que `iv` y `ct` sean base64 y rechazar cualquier otro campo. No loguear los bodies de
estas rutas.

### 4.3 Registro de accesos (siguiente paso)

El diseño muestra quién vio o copió cada clave. Agregar `POST /api/vault/items/:id/access` con
`{ action: 'view' | 'copy' | 'edit' }`, guardar `{ itemId, action, userId, at }`, y
`GET /api/vault/access?limit=50`. El front todavía no manda estos eventos: es un cambio chico
cuando exista el endpoint.

## 5. Movimientos: campo para el reparto

La pantalla de Pagos registra lo que se le paga a cada uno como `type: 'Gasto'`,
`category: 'Reparto equipo'`, con la persona en un campo nuevo `member`. El modelo es estricto,
así que hoy Mongoose descarta `member` y el front lee el nombre del título (`"Reparto · Juan"`).

```js
// models/Transaction.js
member: { type: String, default: '' },
```

Aceptar `member` en `transactionController.createTransaction`.

## 6. Proyectos: agregados chicos

- `contributions[].share` (Number, %) para mostrar cuánto le toca a cada uno en el proyecto.
- Hecho: `POST /api/projects/:id/payments` acepta `milestoneId`, `method`, `currency` (`ARS`|`USD`)
  y `account` (cuenta donde entró la plata). Marca el hito como `Cobrado` con los montos cobrados y
  guarda `account` y `milestoneId` en la transacción.
- Cuotas de mantenimiento: son hitos con nombre `Mantenimiento · <mes año>` y `currency`
  (`ARS`|`USD`, nuevo campo del hito). En `USD` el precio es `amountUSD` y los pesos se calculan con
  el dólar del día del cobro; en `ARS` el precio es `amountARS` fijo.
- `GET /api/projects` devuelve todos los proyectos a todos. Para 4 personas está bien; si los
  roles se vuelven más estrictos, filtrar por integrantes.

## 7. Deseables

- `GET /api/activity?limit=20`: el feed "Actividad del equipo" del diseño (hoy el inicio muestra
  los últimos movimientos en su lugar).
- Render gratis se duerme sin uso y el primer request tarda ~30 s. Una instancia paga o un cron
  que pegue a `/api/health` cada 10 minutos lo mantiene despierto en horario de trabajo.
