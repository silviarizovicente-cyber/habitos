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

- **Hoy:** una única cuadrícula con los iconos de los hábitos programados para hoy, sin separar por categorías. Cada icono conserva el tono de su categoría. Tocar un hábito de marcar lo completa o desmarca; en los demás abre su registro diario. La rueda de progreso refleja los objetivos completados.
- **Hábitos:** cuadrículas de iconos agrupadas por categoría, sin rueda de progreso; tocar un cuadrado abre primero **Historial**, con **Edición** a su lado. No hay pestaña Registrar. El botón **+** añade hábitos con una categoría existente o **+ Nueva categoría**. Entre los símbolos están **Pincel**, **Belleza** (pintalabios), **Paleta de arte** y **Cervicales** (cabeza inclinada con movimiento del cuello).
- **Categorías:** desde **Opciones → Categorías** se pueden renombrar, crear, elegir entre ocho colores y eliminar categorías, en tarjetas sin textura de puntos. El círculo de color abre la paleta. Al eliminar una categoría con hábitos hay que elegir otra a la que moverlos; se conservan todos sus registros. Los cambios se aplican al guardar y se pueden deshacer o cancelar antes. Los colores se guardan en las copias del cuaderno y se comparten entre Hoy, Hábitos, Mes, registro, historial y edición. Los nombres duplicados se rechazan.
- **Mes:** la pestaña y la cabecera se llaman Mes; el mes y año aparecen entre las flechas. Las filas ajustan su altura para mostrar todos los días sin desplazamiento vertical. Los hábitos aparecen como iconos en columnas, con etiquetas accesibles y el mismo tono de categoría que en Hoy. No hay líneas de cuadrícula: quedan las marcas, blancas si están sin completar y rellenas con el color de su categoría si están completadas. Se conservan las cantidades e iniciales de ejercicio. Admite desplazamiento horizontal cuando hay muchos hábitos. Tocar un icono abre su historial; tocar una marca completa el hábito simple o abre el registro de esa fecha. Los días futuros y sin hábito programado están deshabilitados.
- **Menú superior:** exportar el cuaderno a JSON o importar una copia validada con confirmación antes de reemplazar los datos.

En **Edición → Icono** están **Horas trabajadas** (reloj con un sector marrón relleno, para cantidades de tiempo) e **Inicio del trabajo** (reloj normal, para la hora de entrada). Elegir un símbolo conserva el tipo de registro y el progreso del hábito.

También está disponible **Check**, un cuadrado relleno con el tick recortado dentro. Cada categoría utiliza un tono suave distinto (salvia, lavanda, azul, rosa, ocre y otros), compartido por sus etiquetas, iconos y controles de edición. Las barras superiores e inferiores son lisas. Todas las ventanas, incluido Historial, Edición, Añadir hábito, Opciones y el selector de símbolos, quedan sin puntos. En **Hábitos**, los puntos quedan sólo detrás de las cuadrículas de iconos, separados de los títulos y líneas de categoría. **Mes** se muestra completamente sin textura, incluidas las ventanas que se abren desde él.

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

Las iniciales aparecen junto al icono y dentro de la casilla mensual. Se guarda un tipo por día y hábito; cambiarlo no suma otra finalización. **Desmarcar** elimina tanto la finalización como el tipo de ese día. El tipo de registro **Tipo de ejercicio** se elige al crear el hábito.

Los datos usan el formato 4, con registros de ejercicio, cantidades, textos y horas de inicio diarios. Se siguen admitiendo copias de los formatos 1, 2 y 3, conservando hábitos y progreso. La migración del formato 1 convierte el ejemplo **Mover el cuerpo** en **Ejercicio**, conservando su identificador y registros; no inventa subtipos para las marcas anteriores.

## Cantidades, entregas e historial

Al crear un hábito, **Tipo de registro** permite elegir:

- **Marcar como hecho:** completado o pendiente.
- **Cantidad y objetivo:** cantidad diaria con decimales (coma o punto), unidad y condición de **Al menos**, **Como máximo** o **Rango**. Los límites se incluyen: con rango de 4 a 6 horas, 4, 4,5 y 6 completan el hábito; 3,5 y 6,5 quedan fuera del objetivo. El máximo no puede ser menor que el mínimo. El gráfico del historial muestra el intervalo sombreado y ambos límites. Los objetivos anteriores y las cantidades guardadas se conservan; editar los límites recalcula el cumplimiento. Un cero guardado se distingue de un día sin registro.
- **Texto y completar:** una entrega distinta para cada día, que puede guardarse pendiente y marcarse después como completada. **Notas del día** permite escribir qué ayudó a completarla o qué lo impidió, tanto si se hizo como si quedó pendiente. La nota es opcional, admite 1000 caracteres y se guarda por fecha; aparece junto a la entrega en el historial y se incluye en la copia exportada.
- **Empezar a una hora:** hora objetivo y hora real de inicio, en formato de 24 horas. Empezar antes o exactamente a la hora objetivo completa el hábito; empezar después queda pendiente, conservando la hora registrada. Sin registro no se completa. La comparación corresponde al mismo día, sin cruces de medianoche.
- **Tipo de ejercicio:** uno de los seis tipos con iniciales.

En **Hábitos**, tocar un icono abre **Historial**. En cantidades muestra un gráfico diario con la línea del objetivo; en entregas muestra fecha, texto y estado; en horarios muestra fecha, hora de inicio y cumplimiento. El historial es de consulta y permite cambiar de mes. La cabecera marrón muestra el nombre y el icono guardados, sin controles de edición. En **Edición**, la primera fila del formulario beige contiene **Nombre** e **Icono**; el botón de Icono abre el desplegable de símbolos. Categoría y fecha comparten fila y los días se eligen con botones circulares. **Guardar** aplica los cambios. Toda la app utiliza la misma tipografía sans serif.

Para registrar o corregir un día, toca el hábito en **Hoy** o su marca en **Mes**. La ventana de registro no tiene puntos: su cabecera, fondo y controles utilizan el tono de la categoría, con el icono del hábito y campos destacados para cantidades, horas o texto. Los tipos de ejercicio se eligen en tarjetas. Conserva el selector de fecha y los mismos datos. Para conservar el significado del historial, no se puede cambiar el tipo de registro de un hábito que ya tenga datos; se puede crear otro hábito. Cambiar la hora objetivo conserva las horas guardadas y recalcula su cumplimiento.

El historial incluye todos los días programados hasta hoy, aunque no se haya registrado nada. Usa **C** (completado), **NC** (no completado en un día anterior) y **P** (pendiente hoy). El día se muestra sólo con su número; el mes y año están en la cabecera y la fecha completa sigue disponible en la etiqueta accesible. Los días futuros, de descanso o anteriores al inicio no se añaden como fallos. Las cantidades sin registrar se muestran con «—», sin inventar ceros. En hábitos de texto, cada fila contiene **Día, Objetivo, Notas y Estado**; las notas se leen completas en su columna, tanto si se completó como si no. El estado se actualiza al cambiar de día o volver a abrir la app, conservando los formularios en edición. El fondo del cuaderno y sus ventanas utiliza una textura de puntos suaves.

Se incluyen seis hábitos de ejemplo editables, con casilleros vacíos desde el primer día del mes actual y sin progreso inventado. Los nuevos hábitos permiten rellenar el mes completo, respetando los días de la semana elegidos y sin permitir marcas futuras. **Fecha de inicio**, en el formulario de cada hábito, permite empezar antes o después del día 1. Al crear un hábito desde un mes anterior del calendario, se propone el primer día de ese mes.

Los hábitos existentes sin una fecha de inicio explícita permiten rellenar desde el primer día de su mes de creación. Así se corrige el bloqueo de los hábitos añadidos en categorías nuevas. La fecha real de creación y los registros guardados se conservan.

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

Prueba fechas y cambios de mes/año, tabla mensual, recurrencia, rachas, progreso, categorías, migración e importación, cantidades con objetivos inclusivos, cero explícito, entregas pendientes, horas límite inclusivas, medianoche, entradas inválidas y conservación de registros al editar objetivos. El proyecto utiliza HTML, CSS y módulos de JavaScript nativos.
