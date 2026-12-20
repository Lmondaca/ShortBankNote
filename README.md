# ShortBankNote - Ionic Angular Application

Aplicación móvil para el registro y control de finanzas personales (movimientos manuales y automáticos/suscripciones), desarrollada con **Ionic 8**, **Angular 20** y **Capacitor 7**, con persistencia de usuarios, perfiles y movimientos en **SQLite** nativo sobre Android.

## Funcionalidades

| Página | Ruta | Protegida | Descripción |
|---|---|---|---|
| Login | `/login` | No | Inicio de sesión validado contra el hash de la contraseña guardado en SQLite. |
| Registro | `/registro` | No | Alta de usuario (nombre, apellido, usuario, contraseña y confirmación) guardado en SQLite, con la contraseña encriptada. |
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
- **Descripción** (Movimiento): obligatoria; si está vacía o tiene solo espacios, se muestra la alerta "Datos incorrectos" y no se guarda.
- **Monto** (Movimiento y Movimiento Automático): obligatorio y mayor a 0; si no lo es, se muestra el mensaje "El monto debe ser mayor a 0." y no se guarda.
- **Fecha de nacimiento** (Perfil): la persona debe tener 18 años o más; si no, se muestra "Debes ser mayor de 18 años." y no se guarda.

### Encriptación de contraseñas

- `CryptoService` (`src/app/services/crypto.service.ts`) encripta la contraseña con **PBKDF2-SHA256** (210.000 iteraciones y una sal aleatoria de 16 bytes por usuario) usando la Web Crypto API del navegador/WebView, sin librerías extra.
- **Registro:** la página llama a `hashearContrasena` y guarda en `usuarios.contrasena` solo el hash, con el formato `pbkdf2$<iteraciones>$<sal base64>$<hash base64>` (unos 90 caracteres). La contraseña en texto plano nunca llega a la base.
- **Login:** como cada hash tiene su propia sal, ya no se compara en SQL. `BdService.obtenerContrasenaHash` trae el hash del usuario y la página lo valida con `verificarContrasena`, que vuelve a derivar el hash y lo compara en tiempo constante.
- **Columna `contrasena`:** no requiere ampliar su largo; en SQLite el tipo `TEXT` no tiene límite de tamaño.
- Los usuarios registrados antes de este cambio (con la contraseña en texto plano) ya no pueden iniciar sesión y deben registrarse de nuevo (o borrar los datos de la app).

### Sesión y Guard

- `authGuard` (`src/app/guards/auth.guard.ts`) protege las rutas privadas y redirige a `/login` si no hay sesión activa.
- `UsuarioService` mantiene el usuario logueado en `localStorage`, por lo que la sesión sobrevive a una recarga de la app.

### Persistencia

- `BdService` (`src/app/services/bd.service.ts`) usa `@awesome-cordova-plugins/sqlite` + `cordova-sqlite-storage` para crear la base `skeletonapp.db` y centraliza todo el acceso a datos.
- **SQLite solo funciona en el dispositivo nativo (Android).** Al ejecutar con `ionic serve` en el navegador, las páginas que leen o escriben en la base mostrarán un error porque la base de datos no está disponible.

Tablas creadas al iniciar la base (todas asociadas al usuario mediante `usuario` → `usuarios.usuario`):

| Tabla | Campos principales | Uso |
|---|---|---|
| `usuarios` | `nombre`, `apellido`, `usuario` (único), `contrasena` (hash PBKDF2) | Registro y login (`guardarUsuario`, `obtenerContrasenaHash`). |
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

### Lint

```bash
npm run lint
```

## Pruebas

El proyecto tiene dos tipos de pruebas:

| Tipo | Herramienta | Ubicación | Qué prueba |
|---|---|---|---|
| Unitarias | Jasmine + Karma | `src/app/**/*.spec.ts` | La lógica de cada página de forma aislada (validaciones, totales, filtros, alertas), con `BdService`, `AlertController` y `Router` simulados. |
| End-to-end (e2e) | Cypress | `cypress/e2e/*.cy.ts` | La app real en el navegador: navegación, `authGuard`, mensajes de validación y alertas. |

> **Navegador:** las pruebas usan **Microsoft Edge**. `karma.conf.js` lo usa automáticamente cuando no encuentra Google Chrome, y el script `e2e:run` lo indica con `--browser edge`.

### Pruebas unitarias: paso a paso

1. Instalar las dependencias (solo la primera vez):
   ```bash
   npm install
   ```
2. Ejecutar todas las pruebas una sola vez, sin abrir el navegador:
   ```bash
   npm run test:ci
   ```
3. Revisar el resultado al final de la salida. Debe indicar que todas pasaron:
   ```
   TOTAL: 110 SUCCESS
   ```
   Si alguna falla, la salida muestra `FAILED`, el nombre del test y la línea del `expect` que no se cumplió.
4. (Opcional) Ejecutar las pruebas de una sola página con `--include`:
   ```bash
   npx ng test --watch=false --include=src/app/registro/registro.page.spec.ts
   ```
5. (Opcional) Modo desarrollo: `npm test` abre el navegador con el reporte de Jasmine y vuelve a ejecutar las pruebas cada vez que se guarda un archivo. Se detiene con `Ctrl + C`.

Páginas cubiertas con pruebas unitarias:

| Página | Archivo | Qué se valida |
|---|---|---|
| Registro | `registro/registro.page.spec.ts` | Campos obligatorios, reglas de usuario y contraseña, confirmación de contraseña, registro exitoso guardando el hash (nunca el texto plano), error al encriptar y usuario duplicado. |
| Login | `login/login.page.spec.ts` | Validación de campos, ingreso con contraseña que coincide con el hash, contraseña incorrecta, usuario inexistente, contraseña guardada en texto plano, error de BD y navegación a `/registro`. |
| `CryptoService` | `services/crypto.service.spec.ts` | Formato del hash, sal aleatoria, largo del hash, verificación correcta e incorrecta y hashes mal formados. |
| Perfil | `perfil/perfil.page.spec.ts` | Carga del perfil, cálculo de mayoría de edad (incluye el borde de 18 años exactos), validación de campos y alertas de éxito y error. |
| Movimiento | `movimiento/movimiento.page.spec.ts` | Descripción obligatoria (no vacía ni solo espacios), monto mayor a 0, guardado, limpieza del formulario y alertas. |
| Movimientos | `movimientos/movimientos.page.spec.ts` | Carga, totales, filtro por fechas, limpiar filtro y eliminar con confirmación. |
| Movimiento Automático | `auto-movi/auto-movi.page.spec.ts` | Campos obligatorios, monto mayor a 0, guardado, alertas y navegación al listado. |
| Movimientos Automáticos | `auto-movimientos/auto-movimientos.page.spec.ts` | Carga, totales, filtro por fechas, limpiar filtro y eliminar con confirmación. |
| Resumen | `resumen/resumen.page.spec.ts` | Orden por fecha, totales y balance del mes (sin contar automáticos) y filtro por mes. |

### Pruebas e2e: paso a paso

Cypress prueba la app corriendo, así que **necesita el servidor de desarrollo levantado en `http://localhost:4200`** (es el `baseUrl` de `cypress.config.ts`). Se usa `npm start` y no `ionic serve`, porque `ionic serve` usa el puerto 8100.

1. Instalar las dependencias (solo la primera vez). Esto también descarga el binario de Cypress:
   ```bash
   npm install
   ```
2. (Opcional) Comprobar que Cypress quedó bien instalado:
   ```bash
   npx cypress verify
   ```
3. En una **primera terminal**, levantar la app y esperar a que compile:
   ```bash
   npm start
   ```
   Está lista cuando la consola muestra la URL `http://localhost:4200/`.
4. En una **segunda terminal**, ejecutar todas las pruebas e2e:
   ```bash
   npm run e2e:run
   ```
5. Revisar la tabla final. Cada archivo debe tener ✔ y la última línea debe indicar que pasaron los 33 tests:
   ```
   ✔  All specs passed!    ...    33    33
   ```
   Si un test falla, Cypress guarda una captura en `cypress/screenshots/` (carpeta ignorada por git) para ver en qué estado quedó la pantalla.
6. (Opcional) Ejecutar un solo archivo:
   ```bash
   npx cypress run --browser edge --spec cypress/e2e/perfil.cy.ts
   ```
7. (Opcional) Modo interactivo: `npm run e2e` abre la interfaz de Cypress para elegir el navegador y el archivo, y ver cada paso del test en pantalla.
8. Al terminar, detener la app de la primera terminal con `Ctrl + C`.

Pruebas e2e disponibles:

| Archivo | Tests | Qué se valida |
|---|---|---|
| `login.cy.ts` | 8 | Redirección de `/` a `/login`, botón deshabilitado con datos inválidos, mensajes de usuario y contraseña, Web Crypto disponible, alerta al ingresar y navegación a `/registro`. |
| `registro.cy.ts` | 6 | Formulario, botón deshabilitado, mensaje de contraseña corta, contraseñas que no coinciden, Web Crypto disponible y alerta al guardar tras encriptar. |
| `perfil.cy.ts` | 4 | `authGuard`, usuario de la sesión, error de menor de edad y alerta al guardar. |
| `movimiento.cy.ts` | 7 | `authGuard`, mensaje de monto, alerta "Datos incorrectos" sin descripción o con solo espacios, alerta al guardar (verificando la fecha escrita) y navegación a `/movimientos`. |
| `movimientos.cy.ts` | 4 | `authGuard`, lista vacía y totales en 0, filtro y limpiar filtro. |
| `auto-movi.cy.ts` | 5 | `authGuard`, mensaje de monto, alerta al guardar (verificando la fecha escrita) y navegación a `/auto-movimientos`. |
| `auto-movimientos.cy.ts` | 4 | `authGuard`, lista vacía y totales en 0, filtro y limpiar filtro. |
| `resumen.cy.ts` | 4 | `authGuard`, totales y listas vacías, mes actual como filtro inicial y limpiar filtro. |

### Consideraciones de las pruebas e2e

- **Sin SQLite en el navegador:** las operaciones de base de datos fallan al correr con `npm start`. Por eso las pruebas e2e verifican las alertas de error al guardar y las listas vacías; la lógica con datos (listar, filtrar con resultados, eliminar) está cubierta por las pruebas unitarias.
- **Sesión simulada:** para entrar a las páginas protegidas, cada prueba guarda el usuario en `localStorage` (clave `skeletonapp_usuario`, la misma que usa `UsuarioService`) antes de cargar la página.
- **Formato de fechas:** en los campos de fecha se escribe en formato `M/D/YYYY` (por ejemplo `1/15/2026`). Una fecha como `2026-01-15` se interpreta en UTC y en Chile quedaría un día antes. Las pruebas verifican el valor final del campo para detectar ese corrimiento.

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
  - `services/` - Servicios compartidos (`UsuarioService` para la sesión, `BdService` para SQLite, `CryptoService` para encriptar contraseñas, `AutoMoviProcesadorService` para generar movimientos desde las suscripciones, `ApiService` para consumo de APIs HTTP, `DolarService` pendiente para el valor del dólar)
  - `**/*.spec.ts` - Pruebas unitarias de cada página
- `src/testing/` - Utilidades para pruebas unitarias (`sqlite-mock.ts`, reemplazo de SQLite fuera del dispositivo)
- `cypress/` - Pruebas e2e
  - `e2e/` - Archivos de prueba (`*.cy.ts`), uno por página
  - `support/` - Comandos y configuración que Cypress carga antes de cada prueba
- `src/assets/` - Recursos estáticos
- `src/environments/` - Configuraciones de entorno
- `src/theme/` - Estilos globales y variables
- `android/` - Proyecto nativo Android generado por Capacitor

## Configuración Adicional

- `angular.json` - Configuración de Angular
- `capacitor.config.ts` - Configuración de Capacitor (`appName: ShortBankNote`, `webDir: www`)
- `ionic.config.json` - Configuración de Ionic
- `karma.conf.js` - Configuración de las pruebas unitarias (usa Edge si no hay Chrome instalado; define el lanzador `ChromeHeadlessCI` que usa `npm run test:ci`)
- `cypress.config.ts` - Configuración de las pruebas e2e (`baseUrl: http://localhost:4200` e `includeShadowDom` para los componentes de Ionic)

## Avance por Semana

- **Semana 1:** Inicialización del proyecto y creación de páginas iniciales.
- **Semana 2–3:** Funcionalidades de login, home, movimientos manuales y automáticos, perfil, registro y resumen; mejoras de estilo y validación de contraseña.
- **Semana 4:** Página 404, `authGuard` para rutas protegidas, persistencia de usuarios con SQLite nativo y plataforma Android con Capacitor.
- **Semana 5:** Base genérica para consumo de APIs HTTP (`ApiService`, `provideHttpClient()`, `environment.apiUrl`).
- **Semana 6:** Persistencia en SQLite de perfiles, movimientos y movimientos automáticos (tablas `perfiles`, `movimientos` y `auto_movimientos`); las páginas Perfil, Movimiento, Movimientos, Movimiento Automático y Resumen ahora leen y escriben en la base. Nueva página Movimientos Automáticos, eliminación de registros y `AutoMoviProcesadorService` para generar movimientos al vencer la fecha de factura. Se inicia la estructura para la API del dólar (`DolarService`, TODOs de caché diario y API en Python).
- **Semana 7:** Pruebas unitarias con Jasmine + Karma para Registro, Perfil, Movimiento, Movimientos, Movimiento Automático, Movimientos Automáticos y Resumen (84 tests en total). Pruebas e2e con Cypress para las mismas páginas más Login (33 tests). Nuevas validaciones: monto mayor a 0 y mayoría de edad en Perfil. Se elimina la ruta duplicada de `auto-movi`. Ver [Pruebas](#pruebas).

## Novedades de la Semana 7

### Nuevas librerías y scripts

| Elemento | Versión | Uso |
|---|---|---|
| `cypress` | `^16.5.1` | Framework de pruebas e2e. |
| `npm run test:ci` | — | Ejecuta las pruebas unitarias una sola vez en modo headless. |
| `npm run e2e` | — | Abre la interfaz interactiva de Cypress. |
| `npm run e2e:run` | — | Ejecuta todas las pruebas e2e en Edge desde la consola. |

### Cambios en la aplicación

- **Movimiento y Movimiento Automático:** el monto es obligatorio y debe ser mayor a 0, con mensaje de error en pantalla y validación en `guardar()`.
- **Perfil:** nueva propiedad `esMenorDeEdad`; no se guarda el perfil si la persona tiene menos de 18 años.
- **Rutas:** se eliminó la declaración duplicada de `auto-movi` en `app-routing.module.ts`.
- **Pruebas:** se eliminó `src/app/auto-movi.spec.ts`, que probaba un servicio ya eliminado e impedía compilar la suite.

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
