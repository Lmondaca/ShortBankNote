# ShortBankNote - Ionic Angular Application

Aplicación móvil para el registro y control de finanzas personales (movimientos manuales y automáticos/suscripciones), desarrollada con **Ionic 8**, **Angular 20** y **Capacitor 7**, con persistencia de usuarios en **SQLite** nativo sobre Android.

## Funcionalidades

| Página | Ruta | Protegida | Descripción |
|---|---|---|---|
| Login | `/login` | No | Inicio de sesión validado contra la base de datos SQLite. |
| Registro | `/registro` | No | Alta de usuario (nombre, apellido, usuario, contraseña y confirmación) guardado en SQLite. |
| Home | `/home` | Sí | Menú principal con acceso al resto de páginas. |
| Perfil | `/perfil` | Sí | Datos del usuario (nombre, apellido, nivel de educación, fecha de nacimiento) con opciones de limpiar y mostrar. |
| Movimiento | `/movimiento` | Sí | Ingreso de un movimiento manual (descripción, monto, tipo débito/crédito y fecha). |
| Movimientos | `/movimientos` | Sí | Listado de movimientos con filtro por rango de fechas y totales de crédito/débito. |
| Movimiento Automático | `/auto-movi` | Sí | Registro de suscripciones/movimientos recurrentes (mensual o anual). |
| Resumen | `/resumen` | Sí | Totales de ingresos, cobros y balance, con tablas de movimientos manuales y automáticos filtrables por mes. |
| No encontrado | `/not-found` | No | Página 404; cualquier ruta inexistente redirige aquí. |

### Validaciones

- **Usuario:** alfanumérico, entre 3 y 8 caracteres.
- **Contraseña:** cualquier símbolo, mínimo 9 caracteres.
- En el registro, la contraseña y su confirmación deben coincidir y el nombre de usuario debe ser único.

### Sesión y Guard

- `authGuard` (`src/app/guards/auth.guard.ts`) protege las rutas privadas y redirige a `/login` si no hay sesión activa.
- `UsuarioService` mantiene el usuario logueado en `localStorage`, por lo que la sesión sobrevive a una recarga de la app.

### Persistencia

- `BdService` (`src/app/services/bd.service.ts`) usa `@awesome-cordova-plugins/sqlite` + `cordova-sqlite-storage` para crear la base `skeletonapp.db` con la tabla `usuarios`.
- **SQLite solo funciona en el dispositivo nativo (Android).** Al ejecutar con `ionic serve` en el navegador, el login y el registro mostrarán un error porque la base de datos no está disponible.
- Los movimientos manuales y automáticos (`MovimientoService`, `AutoMoviService`) aún se guardan **solo en memoria** y se pierden al cerrar la app.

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

El proyecto incluye una base lista para consumir servicios HTTP externos en el futuro:

- `HttpClient` está habilitado globalmente en `AppModule` mediante `provideHttpClient()` (reemplazo moderno de `HttpClientModule`).
- `ApiService` (`src/app/services/api.service.ts`) expone métodos genéricos `get`, `post`, `put` y `delete`, tipados con generics y construidos sobre `environment.apiUrl`.
- `environment.apiUrl` (en `src/environments/environment.ts` y `environment.prod.ts`) centraliza la URL base de la API; hoy es un valor de ejemplo (`https://api.example.com`) que debe reemplazarse cuando exista un backend real.

Para consumir un endpoint desde cualquier página o servicio, basta con inyectar `ApiService` y llamar, por ejemplo, `this.apiService.get<MiTipo>('recurso')`.


## Estructura del Proyecto

- `src/app/` - Páginas y lógica de la aplicación
  - `login/`, `registro/` - Autenticación y alta de usuarios
  - `home/` - Menú principal
  - `perfil/` - Datos del usuario
  - `movimiento/`, `movimientos/` - Ingreso y listado de movimientos manuales
  - `auto-movi/` - Movimientos automáticos / suscripciones
  - `resumen/` - Resumen y balance
  - `not-found/` - Página 404
  - `guards/` - `authGuard` para rutas protegidas
  - `services/` - Servicios compartidos (`UsuarioService` para la sesión, `BdService` para SQLite, `ApiService` para consumo de APIs HTTP, movimientos, movimientos automáticos)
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
