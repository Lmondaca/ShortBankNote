# ShortBankNote - Ionic Angular Application

Aplicación móvil para el registro y control de finanzas personales (movimientos manuales y automáticos/suscripciones), desarrollada con **Ionic 8**, **Angular 20** y **Capacitor 7**, con persistencia de usuarios, perfiles y movimientos en **SQLite** nativo sobre Android.

## Funcionalidades

| Página | Ruta | Protegida | Descripción |
|---|---|---|---|
| Login | `/login` | No | Inicio de sesión validado contra la base de datos SQLite. |
| Registro | `/registro` | No | Alta de usuario (nombre, apellido, usuario, contraseña y confirmación) guardado en SQLite. |
| Home | `/home` | Sí | Menú principal con acceso al resto de páginas. |
| Perfil | `/perfil` | Sí | Datos del usuario (nombre, apellido, nivel de educación, fecha de nacimiento); se cargan desde SQLite al entrar y se guardan con el botón **Guardar**. |
| Movimiento | `/movimiento` | Sí | Ingreso de un movimiento manual (descripción, monto, tipo débito/crédito y fecha), guardado en SQLite. |
| Movimientos | `/movimientos` | Sí | Listado de movimientos desde SQLite con filtro por rango de fechas, totales de crédito/débito y opción de eliminar (con confirmación). |
| Movimiento Automático | `/auto-movi` | Sí | Registro de suscripciones/movimientos recurrentes (mensual o anual) con fecha de próxima factura, guardado en SQLite. |
| Movimientos Automáticos | `/auto-movimientos` | Sí | Listado de suscripciones con filtro por fechas, totales de crédito/débito, próxima factura y opción de eliminar. |
| Resumen | `/resumen` | Sí | Totales de ingresos, cobros y balance, alimentados desde las tablas `movimientos` y `auto_movimientos`, filtrables por mes. |
| No encontrado | `/not-found` | No | Página 404; cualquier ruta inexistente redirige aquí. |

### Validaciones

- **Usuario:** alfanumérico, entre 3 y 8 caracteres.
- **Contraseña:** cualquier símbolo, mínimo 9 caracteres.
- En el registro, la contraseña y su confirmación deben coincidir y el nombre de usuario debe ser único.

### Sesión y Guard

- `authGuard` (`src/app/guards/auth.guard.ts`) protege las rutas privadas y redirige a `/login` si no hay sesión activa.
- `UsuarioService` mantiene el usuario logueado en `localStorage`, por lo que la sesión sobrevive a una recarga de la app.

### Persistencia

- `BdService` (`src/app/services/bd.service.ts`) usa `@awesome-cordova-plugins/sqlite` + `cordova-sqlite-storage` para crear la base `skeletonapp.db` y centraliza todo el acceso a datos.
- **SQLite solo funciona en el dispositivo nativo (Android).** Al ejecutar con `ionic serve` en el navegador, las páginas que leen o escriben en la base mostrarán un error porque la base de datos no está disponible.

Tablas creadas al iniciar la base (todas asociadas al usuario mediante `usuario` → `usuarios.usuario`):

| Tabla | Campos principales | Uso |
|---|---|---|
| `usuarios` | `nombre`, `apellido`, `usuario` (único), `contrasena` | Registro y login. |
| `perfiles` | `usuario` (único), `nombre`, `apellido`, `nivel_educacion`, `fecha_nacimiento` | Página Perfil (`guardarPerfil`, `obtenerPerfil`). |
| `movimientos` | `descripcion`, `monto`, `tipo`, `fecha_movimiento`, `fecha_creacion`, `fecha_modificacion` | Páginas Movimiento, Movimientos y Resumen (`agregarMovimiento`, `listarMovimientos`, `eliminarMovimiento`). |
| `auto_movimientos` | `nombre`, `monto`, `frecuencia` (mensual/anual), `fecha_factura`, `tipo` | Páginas Movimiento Automático, Movimientos Automáticos y Resumen (`agregarAutoMovimiento`, `listarAutoMovimientos`, `eliminarAutoMovimiento`, `actualizarFechaFacturaAutoMovimiento`). |

Los antiguos servicios en memoria `MovimientoService` y `AutoMoviService` fueron eliminados; ahora los datos sobreviven al cierre de la app.

### Generación automática de movimientos

`AutoMoviProcesadorService` (`src/app/services/auto-movi-procesador.service.ts`) convierte las suscripciones en movimientos reales:

- Se ejecuta al iniciar sesión (`LoginPage`) y al abrir la app con una sesión activa (`AppComponent.ngOnInit`).
- Por cada movimiento automático cuya `fecha_factura` ya venció, inserta un registro en `movimientos`. Si la app no se abrió durante varios periodos, genera un movimiento por cada periodo pendiente.
- Luego avanza `fecha_factura` a la próxima ocurrencia futura según la frecuencia (mensual o anual).
- Si el proceso falla, no bloquea el login ni el arranque de la app.

## Requisitos Previos

- [Node.js](https://nodejs.org/) (`^20.19.0`, `^22.12.0` o `>=24.0.0`, según requiere Angular CLI 20)
- [npm](https://www.npmjs.com/) (viene con Node.js)
- [Ionic CLI](https://ionicframework.com/docs/cli)
- Para Android: [Android Studio](https://developer.android.com/studio) con un SDK y un emulador o dispositivo físico

## Instalación

1. Instalar Ionic CLI globalmente:
```bash
npm install -g @ionic/cli
```

2. Instalar las dependencias del proyecto:
```bash
npm install
```

## Comandos Disponibles

### Desarrollo en navegador

```bash
ionic serve
```
Inicia un servidor de desarrollo en `http://localhost:8100/`. Útil para revisar la interfaz, pero sin SQLite (ver [Persistencia](#persistencia)).

### Ejecutar en Android

El proyecto ya incluye la carpeta `android/` generada por Capacitor.

```bash
ionic build
npx cap sync android
npx cap open android
```
Luego ejecutar la app desde Android Studio en un emulador o dispositivo. También se puede usar directamente:
```bash
npx cap run android
```

### Construcción para producción

```bash
ionic build --prod
```
La salida se genera en `www/`.

### Testing y Lint

```bash
ng test
ng lint
```

### Consumo de APIs (base genérica)

El proyecto incluye una base lista para consumir servicios HTTP externos:

- `HttpClient` está habilitado globalmente en `AppModule` mediante `provideHttpClient()` (reemplazo moderno de `HttpClientModule`).
- `ApiService` (`src/app/services/api.service.ts`) expone métodos genéricos `get`, `post`, `put` y `delete`, tipados con generics y construidos sobre `environment.apiUrl`.
- `environment.apiUrl` (en `src/environments/environment.ts` y `environment.prod.ts`) centraliza la URL base de la API; hoy es un valor de ejemplo (`https://api.example.com`).

Para consumir un endpoint desde cualquier página o servicio, basta con inyectar `ApiService` y llamar, por ejemplo, `this.apiService.get<MiTipo>('recurso')`.

### Pendiente: API del valor del dólar

Se dejó preparada la estructura para mostrar el valor del dólar, pero aún no está implementada. Los puntos pendientes están marcados con `TODO` en el código:

- [ ] **API en Python:** crear el servicio backend que entregue el valor del dólar (`api.service.ts`).
- [ ] **URL real:** reemplazar `apiUrl` en `environment.ts` y `environment.prod.ts` por la URL de la API de Python.
- [ ] **`DolarService`** (`src/app/services/dolar.service.ts`): hoy está vacío; debe consultar la API mediante `ApiService`.
- [ ] **Caché diario en SQLite:** crear la tabla `valor_dolar` (fecha y valor) y su interfaz en `BdService`, para consultar la API solo una vez al día y reutilizar el valor guardado (incluso sin conexión).
- [ ] Mostrar el valor del dólar en las páginas que correspondan (por ejemplo, Resumen).

## Estructura del Proyecto

- `src/app/` - Páginas y lógica de la aplicación
  - `login/`, `registro/` - Autenticación y alta de usuarios
  - `home/` - Menú principal
  - `perfil/` - Datos del usuario
  - `movimiento/`, `movimientos/` - Ingreso y listado de movimientos manuales
  - `auto-movi/`, `auto-movimientos/` - Ingreso y listado de movimientos automáticos / suscripciones
  - `resumen/` - Resumen y balance
  - `not-found/` - Página 404
  - `guards/` - `authGuard` para rutas protegidas
  - `services/` - Servicios compartidos (`UsuarioService` para la sesión, `BdService` para SQLite, `AutoMoviProcesadorService` para generar movimientos desde las suscripciones, `ApiService` para consumo de APIs HTTP, `DolarService` pendiente para el valor del dólar)
- `src/assets/` - Recursos estáticos
- `src/environments/` - Configuraciones de entorno
- `src/theme/` - Estilos globales y variables
- `android/` - Proyecto nativo Android generado por Capacitor

## Configuración Adicional

- `angular.json` - Configuración de Angular
- `capacitor.config.ts` - Configuración de Capacitor (`appName: ShortBankNote`, `webDir: www`)
- `ionic.config.json` - Configuración de Ionic

## Avance por Semana

- **Semana 1:** Inicialización del proyecto y creación de páginas iniciales.
- **Semana 2–3:** Funcionalidades de login, home, movimientos manuales y automáticos, perfil, registro y resumen; mejoras de estilo y validación de contraseña.
- **Semana 4:** Página 404, `authGuard` para rutas protegidas, persistencia de usuarios con SQLite nativo y plataforma Android con Capacitor.
- **Semana 5:** Base genérica para consumo de APIs HTTP (`ApiService`, `provideHttpClient()`, `environment.apiUrl`).
- **Semana 6:** Persistencia en SQLite de perfiles, movimientos y movimientos automáticos (tablas `perfiles`, `movimientos` y `auto_movimientos`); las páginas Perfil, Movimiento, Movimientos, Movimiento Automático y Resumen ahora leen y escriben en la base. Nueva página Movimientos Automáticos, eliminación de registros y `AutoMoviProcesadorService` para generar movimientos al vencer la fecha de factura. Se inicia la estructura para la API del dólar (`DolarService`, TODOs de caché diario y API en Python).

## Novedades respecto a la Semana 3

### Nuevas librerías

| Librería | Versión | Uso |
|---|---|---|
| `@awesome-cordova-plugins/core` | `^9.7.0` | Núcleo de los wrappers de plugins Cordova para Angular. |
| `@awesome-cordova-plugins/sqlite` | `^9.7.0` | Servicio `SQLite` (registrado como provider en `AppModule`) que usa `BdService` para abrir y consultar la base. |
| `cordova-sqlite-storage` | `^7.0.0` | Plugin nativo que implementa SQLite en el dispositivo. |
| `@capacitor/android` | `7.4.4` | Plataforma Android de Capacitor (carpeta `android/`). |
| `HttpClient` (`@angular/common/http`) | Angular 20 | Habilitado con `provideHttpClient()` en `AppModule` para consumir APIs. |

### Nuevos componentes, páginas y servicios

| Elemento | Tipo | Descripción |
|---|---|---|
| `NotFoundPage` (`not-found/`) | Página | Página 404 con imagen animada (`assets/img/doot-sp00ky.gif`) y botón para volver al inicio. |
| `AutoMovimientosPage` (`auto-movimientos/`) | Página | Listado de suscripciones con filtro de fechas (Angular Material Datepicker), totales y eliminación. |
| `authGuard` (`guards/auth.guard.ts`) | Guard | Protege las rutas privadas y redirige a `/login` sin sesión. |
| `BdService` | Servicio | Crea la base `skeletonapp.db` y sus tablas; reúne todo el acceso a datos (usuarios, perfiles, movimientos y movimientos automáticos). |
| `AutoMoviProcesadorService` | Servicio | Genera movimientos a partir de las suscripciones cuya fecha de factura venció. |
| `ApiService` | Servicio | Cliente HTTP genérico (`get`, `post`, `put`, `delete`) sobre `environment.apiUrl`. |
| `DolarService` | Servicio | Estructura inicial (vacía) para el valor del dólar; ver [Pendiente: API del valor del dólar](#pendiente-api-del-valor-del-dólar). |

### Servicios eliminados

- `MovimientoService` y `AutoMoviService`: guardaban los datos solo en memoria y fueron reemplazados por `BdService`.
