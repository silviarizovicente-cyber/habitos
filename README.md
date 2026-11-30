# Hábitos

Un cuaderno de hábitos pensado para el móvil, instalable como app web. Sin dependencias ni servicios externos para guardar los datos.

## Probar en el PC

Con Node.js 20 o posterior instalado, abre una terminal en esta carpeta y ejecuta:

```powershell
node server.mjs
```

- Vista móvil: http://localhost:4173/?vista=movil
- Vista adaptable a toda la pantalla: http://localhost:4173/
- Para detener el servidor: `Ctrl+C`.

La vista móvil del PC simula un ancho de 430 px. La app también se adapta a pantallas más pequeñas. El menú del cuaderno permite alternar entre las dos vistas.

## Qué puedes probar

- **Hoy:** una única cuadrícula con los iconos de los hábitos programados para hoy, sin separar por categorías. Cada icono conserva el tono de su categoría. Tocar un cuadrado marca o desmarca el hábito y actualiza la rueda de progreso inferior.
- **Hábitos:** cuadrículas de iconos agrupadas por categoría, sin rueda de progreso; tocar un cuadrado abre su edición. El botón **+** permite añadir hábitos. La categoría se elige con un desplegable; **+ Nueva categoría** permite escribir un nombre sin perder el resto del formulario. Entre los símbolos está **Pincel**, para arte.
- **Categorías:** desde **Opciones → Categorías** se pueden renombrar categorías o crear una nueva, incluso antes de añadir hábitos. Las categorías vacías también están disponibles en el formulario. Los nombres duplicados se rechazan.
- **Vista mensual:** muestra el nombre del mes en la cabecera y la pestaña. La tabla tiene los días en filas y los iconos de los hábitos en columnas. Los nombres se conservan como etiquetas accesibles y se muestran al posar el cursor sobre un icono. Cada casillero mide 30 px y usa el mismo marrón, con una zona táctil de al menos 44 × 44 px. Tocar un casillero lo marca o desmarca directamente. Los encabezados y los números de día permanecen visibles al desplazar la tabla. Admite desplazamiento horizontal cuando hay muchos hábitos y cambio de mes. Los días futuros y los días sin hábito programado no se pueden marcar.
- **Menú superior:** exportar el cuaderno a JSON o importar una copia validada con confirmación antes de reemplazar los datos.

## Ejercicio

En Salud se incluye **Ejercicio**, con un icono de pesas. Al tocarlo en **Hoy** o en una casilla del mes se elige un tipo para ese día:

| Tipo | Iniciales |
| --- | --- |
| Running | R |
| GAC | GAC |
| Body pump | BP |
| Piernas | P |
| Espalda torso | ET |
| Espalda básico | EB |

Las iniciales aparecen junto al icono y dentro de la casilla mensual. Se guarda un tipo por día y hábito; cambiarlo no suma otra finalización. **Desmarcar** elimina tanto la finalización como el tipo de ese día. La configuración de un hábito permite activar o desactivar el registro de tipos de ejercicio.

Los datos pasan al formato 2, que añade `exerciseLogs`. Se siguen admitiendo copias del formato 1. Al actualizar, el hábito de ejemplo **Mover el cuerpo** se convierte en **Ejercicio** conservando su identificador, días y registros. Si no está, se utiliza un hábito ya llamado Ejercicio en Salud o se añade uno nuevo. No se asigna un tipo inventado a los registros anteriores: se puede abrir cada día para seleccionarlo. La conversión se hace una vez y no vuelve a crear un hábito de ejercicio eliminado por la usuaria.

Se incluyen seis hábitos de ejemplo editables, con casilleros vacíos desde el primer día del mes actual y sin progreso inventado. Los nuevos hábitos permiten rellenar el mes completo, respetando los días de la semana elegidos y sin permitir marcas futuras. **Fecha de inicio**, en el formulario de cada hábito, permite empezar antes o después del día 1. Al crear un hábito desde un mes anterior del calendario, se propone el primer día de ese mes.

Los hábitos existentes sin una fecha de inicio explícita permiten rellenar desde el primer día de su mes de creación. Así se corrige el bloqueo de los hábitos añadidos en categorías nuevas. La fecha real de creación y los registros guardados se conservan. Se marca cada hábito una vez al día; el objetivo es descriptivo.

## Datos y funcionamiento sin conexión

El cuaderno se guarda en `localStorage` del navegador. Recargar conserva los datos. No hay cuentas ni sincronización entre dispositivos: el PC y el móvil tendrán cuadernos independientes. Exporta una copia desde el menú antes de borrar datos del navegador o cambiar de dispositivo. El puerto, el navegador y la dirección (`localhost` frente a `127.0.0.1`) forman parte del origen de los datos; usa siempre la misma dirección.

GitHub Pages aloja los archivos de la app; el progreso no se escribe en el repositorio. Para utilizar esta versión en un único dispositivo no hace falta contratar un servidor propio. Cerrar y abrir la app conserva el progreso local, pero borrar los datos del navegador o perder el dispositivo puede eliminarlo. La copia JSON es la forma de conservarlo fuera del navegador. Para tener copias automáticas y sincronización entre dispositivos habría que añadir un servicio de almacenamiento en la nube.

Al pasar de la dirección local a la dirección publicada, exporta la copia en el PC e impórtala en la app publicada. Los datos no se trasladan automáticamente entre esas direcciones.

El service worker guarda los archivos para poder abrir la app sin conexión después de la primera carga completa. La instalación requiere un contexto seguro: `localhost` en el PC o HTTPS en la versión publicada. El teléfono no puede acceder al `localhost` del PC; para usarla en Android hay que abrir la dirección de GitHub Pages.

## GitHub Pages e instalación en Android

- Dirección de publicación: [silviarizovicente-cyber.github.io/habitos](https://silviarizovicente-cyber.github.io/habitos/).
- Repositorio: [silviarizovicente-cyber/habitos](https://github.com/silviarizovicente-cyber/habitos).
- Configuración de Pages: rama `main`, carpeta raíz (`/`). El archivo `.nojekyll` permite publicar los archivos estáticos directamente, sin compilación ni instalación de paquetes.

Para instalarla:

1. Abrir la dirección HTTPS de GitHub Pages en Chrome para Android.
2. Usar el menú de Chrome → **Añadir a pantalla de inicio** → **Instalar** (el texto puede variar). La app incluye manifest, iconos de 192/512 px y service worker.
3. Si se quiere conservar el cuaderno local del PC, exportar una copia e importarla en la versión publicada, desde Opciones.

Al actualizar archivos publicados, cambia la versión de `CACHE` en `sw.js` para invalidar la copia sin conexión. El servidor `server.mjs`, los tests y `package.json` se utilizan solo en desarrollo.

## Comprobaciones

```powershell
node --test
```

Prueba fechas y cambios de mes/año, tabla mensual, recurrencia, rachas, progreso, validación de categorías e importación de datos de ambas paletas. El proyecto utiliza HTML, CSS y módulos de JavaScript nativos.
