# Planificador de Tareas

## 1. Descripción del proyecto

Planificador de Tareas es una aplicación web responsive construida con HTML5, Bootstrap 5 y JavaScript, con un backend en Spring Boot y PostgreSQL, y con ambientación de Alicia en el País de las Maravillas (cartas, tablero de ajedrez, reloj de la hora del té, frases y música ambiental). Permite registrar tareas con nombre, descripción, fecha de entrega y estado, validar los datos antes de guardarlos, marcar una tarea como hecha (y desmarcarla) y eliminarla. Las tareas se guardan en la base de datos; si el servidor está apagado, la página avisa y usa el `localStorage` del navegador.

La fecha de entrega no acepta días anteriores a hoy, los errores aparecen en una alerta y también junto a cada campo, y las tareas vencidas y no terminadas se marcan como "Vencida". La interfaz se adapta a celular, tableta y computador: en pantallas grandes el formulario queda a la izquierda y la lista a la derecha; en pantallas pequeñas se apilan.

Al abrir la página aparece una portada con acceso a **Iniciar sesión** y **Crear cuenta**, o se puede entrar como invitado. Cada usuario guarda su board por separado y puede elegir entre seis temas de color (Madriguera, Té de rosas, Medianoche del Sombrerero, Reina de Corazones, Bosque del Gato y Biblioteca de la Luna). Las cuentas son de demostración y quedan solo en el navegador. Con el servidor encendido, las tareas de la base de datos son las mismas para todos los usuarios; sin servidor, cada usuario tiene las suyas y el invitado ve cinco tareas de ejemplo.

**Autora:** Valentina Bucurú Malambo

## 2. Trello

[Tablero del Sprint 1](https://trello.com/b/KWa4iQHu/planificador-de-tareas-sprint-1)

## 3. Figma

[Wireframe del proyecto](https://www.figma.com/design/Yws5WlZzn7VFcqH0tsV6Hf)

## 4. Demo

[Proyecto publicado en GitHub Pages](https://vbucurumalambo-glitch.github.io/Web-de-planificacion-de-tareas/)

La demo no tiene el backend publicado, así que allí las tareas se guardan en el navegador.

## Qué incluye cada tarea

**Extras de ambientación:** resumen con barra de avance, filtros por estado, reloj en vivo, frases de ánimo, música generada en el navegador (diecinueve melodías, entre ellas doce pianos tranquilos, con control de volumen) y reproductor para un archivo de audio propio.

**Sprint 1**
- Tarea 1: estructura de la página con Bootstrap (encabezado, formulario y espacio para la lista), siguiendo el wireframe.
- Tarea 2: componente Tarjeta de Tarea (Card de Bootstrap) y lista de tareas, con cinco tareas de ejemplo distintas.
- Tarea 3: validación del formulario con `validFormFieldInput(data)` y alerta de error de Bootstrap (personalizada) que se muestra u oculta según los datos.

**Sprint 2**
- Tarea 4: carpeta `js`, clase `TaskManager` con la propiedad `tasks` y botón para marcar y desmarcar una tarea (nombre tachado, borde y etiqueta de estado).
- Tarea 5: `currentId` y método `addTask()`; el formulario registra las tareas en `TaskManager`.
- Tarea 6: método `deleteTask(taskId)` y botón "Eliminar" con la clase `delete-button`.

**Sprint 3**
- Tarea 7: botón "Mark As Done" (`done-button`), `data-task-id` en cada tarea, `getTaskById()` y un único listener en la lista.
- Tarea 8: métodos `save()` y `load()` con `JSON.stringify`, `JSON.parse` y `localStorage` (claves `tasks` y `currentId`).

**Sprint 4**
- Tarea 9: backend con Spring Boot, Spring Data JPA y PostgreSQL (base `tasks_db`), API REST en `/api/tasks` (GET, POST, PUT, DELETE), validaciones y CORS.
- Reto adicional: el frontend usa Fetch API para cargar, crear, actualizar y eliminar tareas en la base de datos.

**País de las Maravillas:** cuestionario de la Oruga (lo pendiente se vuelve tarea y lo que quieres realizar va al board), botella de retos creativos, tres naipes para inventar ideas y un visual board con notas, imágenes del dispositivo, pines e imágenes de Pinterest (pegando el enlace, arrastrando o con Ctrl + V) que se arrastran y poderes (crecer, encoger, desvanecer, revolver y eliminar). El board se guarda por usuario.

**Más herramientas:** portada con inicio de sesión, registro o modo invitado; buscador; temporizador de 25 minutos; carta al azar; copia en JSON; Spotify con favoritas guardadas por usuario (suena completo si tienes la sesión de Spotify abierta en el navegador), tablero de inspiración de Pinterest y varias canciones del dispositivo.

## Estados de una tarea

| Valor guardado | Se muestra como |
|----------------|-----------------|
| `PORHACER`     | Por hacer       |
| `ENPROGRESO`   | En progreso     |
| `DONE`         | Hecha           |

## Estructura

```
Planificador-Tareas/
├── backend/
│   ├── src/
│   └── pom.xml
├── database/
├── css/
│   ├── styles.css
│   └── maravillas.css
├── img/
├── js/
│   ├── index.js
│   ├── taskManager.js
│   ├── validation.js
│   ├── usuarios.js
│   ├── musica.js
│   ├── ambiente.js
│   ├── extras.js
│   ├── juegos.js
│   └── spotify.js
├── tests/
├── package.json
├── index.html
└── README.md
```

`taskManager.js` y `validation.js` se cargan antes que `index.js`, porque este usa la clase y la validación. `usuarios.js` maneja las cuentas y los temas; `musica.js` y `ambiente.js` solo se encargan de la ambientación.

## Pruebas unitarias

Están en la carpeta `tests/` y cubren `TaskManager` (agregar, buscar, eliminar, guardar y cargar), la creación del HTML de la tarjeta y `validFormFieldInput`. Se pueden correr de dos formas:

1. Abriendo `tests/index.html` en el navegador (usa un almacenamiento falso, no toca tus tareas).
2. Con Node instalado, en la terminal: `npm test`.

## Cómo ejecutarlo

Se necesita JDK 17 o superior, Maven y PostgreSQL.

1. Crear en PostgreSQL la base de datos `tasks_db`.
2. En `backend/src/main/resources/application.properties`, poner tu usuario, tu contraseña y el puerto de tu PostgreSQL.
3. En la carpeta `backend`, ejecutar `mvn spring-boot:run`.
4. Abrir `index.html` en el navegador (requiere internet para cargar Bootstrap desde su CDN).

La API queda en `http://localhost:8080/api/tasks`.