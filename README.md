# StudioMaderas — Canvas Presentation Editor

Editor web de diseño y presentaciones inspirado en Canva. Permite a los usuarios crear, editar y descargar contenido visual (presentaciones, flyers, diseños) usando un canvas interactivo. Incluye gestión de suscripciones, autenticación por roles, almacenamiento en la nube y un sistema de plantillas.

---

## Arquitectura general

```
Canva-Js/
├── StudioBackend/       # API REST — Node.js + Express
└── StudioMaderas/       # SPA — React + Vite + Fabric.js
```

El frontend se comunica con el backend a través de un proxy de Vite en desarrollo (`/api → localhost:4000`). En producción, ambos deben configurarse con la URL real.

---

## Stack tecnológico

| Capa | Tecnología | Versión |
|---|---|---|
| Frontend | React | 19.2.4 |
| Bundler | Vite | 5.4.21 |
| Canvas | Fabric.js | 7.2.0 |
| Backend | Node.js + Express | 5.2.1 |
| Base de datos | MongoDB Atlas | Driver 7.1.0 |
| Autenticación | JWT + Cookies HTTP-Only | jsonwebtoken 9.x |
| Almacenamiento | Backblaze B2 (S3-compatible) | AWS SDK v3 |
| Pagos | Stripe | 20.x |
| Linting | ESLint (Standard) | — |

---

## Requisitos previos

- Node.js `>= 20.x`
- npm `>= 10.x`
- Cuenta en [MongoDB Atlas](https://www.mongodb.com/atlas)
- Cuenta en [Backblaze B2](https://www.backblaze.com/b2/cloud-storage.html)
- Cuenta en [Stripe](https://stripe.com) (para pagos/webhooks)

---

## Instalación

### 1. Clonar el repositorio

```bash
git clone https://github.com/GerardoCoronel98/Canva-Js.git
cd Canva-Js
```

### 2. Instalar dependencias del backend

```bash
cd StudioBackend
npm install
```

### 3. Instalar dependencias del frontend

```bash
cd ../StudioMaderas
npm install
```

---

## Variables de entorno

### Backend — `StudioBackend/.env`

Crea el archivo `StudioBackend/.env` con las siguientes variables:

```env
# Servidor
PORT=4000

# Base de datos
MONGO_URI=mongodb+srv://<usuario>:<password>@<cluster>.mongodb.net/?appName=<app>

# Autenticación
SECRET_JWT_KEY=tu_clave_secreta_jwt
SALT_ROUNDS=10

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# URL pública del backend (usada en webhooks y links de pago)
URL=http://localhost:4000

# Backblaze B2 (almacenamiento S3-compatible)
B2_KEY_ID=tu_key_id
B2_APPLICATION_KEY=tu_application_key
B2_BUCKET_NAME=nombre_del_bucket
B2_ENDPOINT=https://s3.<region>.backblazeb2.com
```

### Frontend — `StudioMaderas/.env` _(opcional)_

El frontend en desarrollo usa el proxy de Vite (no necesita URL del backend).
Para producción, crea `StudioMaderas/.env`:

```env
VITE_API_URL=https://tu-backend.com
```

---

## Ejecutar en desarrollo

Abre dos terminales:

**Terminal 1 — Backend:**
```bash
cd StudioBackend
npm run dev
# Servidor corriendo en http://localhost:4000
```

**Terminal 2 — Frontend:**
```bash
cd StudioMaderas
npm run dev
# App corriendo en http://localhost:5173
```

El frontend proxea automáticamente las llamadas a `/api/*` hacia `http://localhost:4000`.

---

## Estructura del proyecto

### Backend — `StudioBackend/`

```
StudioBackend/
├── index.js                    # Entry point: conecta MongoDB e inicia Express
└── src/
    ├── app.js                  # Registra middlewares y rutas
    ├── middleware/
    │   ├── session.js          # Valida JWT desde cookie, popula req.session.user
    │   ├── subscription.js     # Verifica estado de suscripción activa
    │   └── upload.js           # Configuración de Multer para subida de archivos
    ├── repositories/
    │   ├── user.repository.js       # CRUD de usuarios + conexión MongoDB
    │   ├── plantillas.repository.js # CRUD de diseños guardados
    │   └── contenido.repository.js  # CRUD de contenido del laboratorio
    ├── routes/
    │   ├── auth.js             # POST /login, /register, /logout, GET /verify
    │   ├── admin.js            # POST /admin/set-role
    │   ├── content.js          # GET/POST/DELETE /content (archivos B2)
    │   ├── lab.js              # GET/POST /lab (laboratorio)
    │   ├── plantillas.js       # GET/POST/PUT/DELETE /plantillas
    │   └── webhook.js          # POST /webhook (eventos Stripe)
    └── storage/
        └── b2.js               # Cliente AWS SDK configurado para Backblaze B2
```

### Frontend — `StudioMaderas/`

```
StudioMaderas/
├── index.html
├── vite.config.js              # Proxy dev: /api → localhost:4000
└── src/
    ├── main.jsx                # Entry point: AuthGate (Login | Navigation)
    ├── index.css               # Estilos globales
    ├── services/
    │   └── api.js              # Cliente HTTP centralizado (fetch con cookies)
    ├── hooks/
    │   └── usePreviewUrl.js    # Hook para generar URLs presignadas de B2
    ├── Navigation/
    │   ├── Navigation.jsx      # Layout principal con sidebar
    │   ├── Navigation.css
    │   └── screenRegistry.jsx  # Mapa de rutas de pantallas
    ├── Constants/
    │   ├── Colors.jsx          # Paleta de colores de la app
    │   ├── Images.jsx          # Referencias a assets
    │   └── sidebarConfig.jsx   # Configuración de items del menú lateral
    ├── Components/
    │   ├── CanvasEditor/       # Editor principal con Fabric.js (canvas interactivo)
    │   ├── FabricCanvas/       # Wrapper de Fabric.js con eventos y serialización
    │   ├── RestrictedEditor/   # Editor de solo lectura para usuarios sin suscripción
    │   ├── SideMenu/           # Sidebar navegable con íconos
    │   └── MaterialDetailView/ # Vista de detalle de materiales
    ├── Screens/
    │   ├── Login/              # LoginScreen — formulario de autenticación
    │   ├── Homepage/           # Home — pantalla principal tras login
    │   ├── Laboratorio/        # Laboratorio — gestión de contenido personalizado
    │   ├── RestrictedLaboratorio/ # Vista restringida para no suscriptores
    │   ├── MisDisenos/         # Galería de diseños guardados del usuario
    │   └── Configuration/      # Configuración de cuenta y suscripción
    └── Images/
        └── Icons/              # SVGs de íconos de la UI
```

---

## API Routes

### Autenticación

| Método | Ruta | Descripción | Auth |
|---|---|---|---|
| `POST` | `/register` | Registrar usuario nuevo | No |
| `POST` | `/login` | Login — devuelve cookie JWT | No |
| `POST` | `/logout` | Invalida la sesión | Sí |
| `GET` | `/verify` | Verifica token y devuelve datos del usuario | Sí |

### Admin

| Método | Ruta | Descripción | Auth |
|---|---|---|---|
| `POST` | `/admin/set-role` | Asigna rol a un usuario | Admin |

### Contenido (Backblaze B2)

| Método | Ruta | Descripción | Auth |
|---|---|---|---|
| `GET` | `/content` | Lista archivos del usuario en B2 | Sí |
| `POST` | `/content` | Sube archivo a B2 | Sí |
| `DELETE` | `/content/:id` | Elimina archivo de B2 | Sí |

### Laboratorio

| Método | Ruta | Descripción | Auth |
|---|---|---|---|
| `GET` | `/lab` | Lista contenido del laboratorio | Sí |
| `POST` | `/lab` | Sube contenido al laboratorio | Sí + Suscripción |

### Plantillas (Diseños)

| Método | Ruta | Descripción | Auth |
|---|---|---|---|
| `GET` | `/plantillas` | Lista diseños guardados del usuario | Sí |
| `POST` | `/plantillas` | Guarda un diseño (JSON del canvas) | Sí |
| `PUT` | `/plantillas/:id` | Actualiza un diseño existente | Sí |
| `DELETE` | `/plantillas/:id` | Elimina un diseño | Sí |

### Webhooks

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/webhook` | Recibe eventos de Stripe (pagos, suscripciones) |

---

## Flujo de autenticación

```
1. POST /login → Backend valida credenciales
2. Backend firma JWT y lo envía como cookie HTTP-Only
3. Frontend no accede al token directamente (httpOnly)
4. Cada request incluye la cookie automáticamente
5. sessionMiddleware valida el JWT y popula req.session.user
6. subscriptionMiddleware verifica estado activo en rutas protegidas
```

---

## Build para producción

### Frontend

```bash
cd StudioMaderas
npm run build
# Output en StudioMaderas/dist/
```

### Backend

El backend no requiere build. En producción, reemplaza `npm run dev` por:

```bash
node index.js
```

O usa un process manager como [PM2](https://pm2.keymetrics.io/):

```bash
pm2 start index.js --name studio-backend
```

---

## Notas de seguridad

- El archivo `StudioBackend/.env` está excluido del repositorio por `.gitignore` — **nunca lo subas a Git**
- Las cookies JWT se envían con `httpOnly: true` para prevenir acceso desde JavaScript
- Las URLs de archivos en B2 se generan como URLs presignadas con expiración temporal
- Los webhooks de Stripe se verifican con `STRIPE_WEBHOOK_SECRET` para prevenir solicitudes falsas

---

## Autor

Gerardo Coronel — [GerardoCoronel98](https://github.com/GerardoCoronel98)
