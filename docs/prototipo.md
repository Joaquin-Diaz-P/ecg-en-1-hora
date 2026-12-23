# SOS ECG · Guía de revisión

La guía está pensada para estudiantes desde cuarto de Medicina, internos y residentes de primer año que se inician en ECG. Se priorizó la lectura en computador y tablet. En teléfono, el índice se abre desde la cabecera y la explicación de cada onda aparece bajo el trazado.

## Prueba local

Con las dependencias instaladas, `npm run dev` inicia la aplicación. `npm test` comprueba las mediciones. `npm run build` genera la versión web. `npm run prototype` crea una copia autónoma en `dist/ECG.html` con imágenes, fuentes y modelo incorporados. Esta copia funciona sin servidor ni analítica. Ejecutar este último comando después de compilar la web, ya que Vite limpia la carpeta de salida. `npm run giro` vuelve a tomar las fotos del corazón de la portada: solo hace falta si cambian el modelo o las luces.

1. En Inicio, bajar por la página: el texto sale, el corazón queda fijo, pasa al centro y da una vuelta completa. Mientras gira aparecen «¿Con qué necesitas ayuda?» y las ocho dudas, y después la página sigue con la ruta de aprendizaje. «Tengo una duda» lleva directo a las ocho. En pantallas verticales van bajo el corazón, en el teléfono solo con la pregunta, y donde no caben, como en un teléfono apaisado, van después de la vuelta. Pausar el latido. Sin tarjeta gráfica, o si el 3D baja de 20 cuadros por segundo, la misma vuelta se muestra con fotos del modelo (`src/heart/giro.webp`). Con movimiento reducido la portada es compacta y el corazón se gira arrastrándolo. Navegar a una lección y volver a Inicio para comprobar que se pueda retomar. Bajo la ruta de aprendizaje, «Cómo usar la guía» resume cada sección y da consejos de uso.
2. En la lectura sistemática, elegir un paso sobre el ECG de doce derivaciones y abrir la lección correspondiente. En Eje eléctrico, cambiar el ángulo y alternar las vistas geométrica y anatómica.
3. En Frecuencia, probar de 20 a 180 lpm, mover la regla y alternar entre cuadros grandes y pequeños. En Irregular, contar los QRS en las tiras de 6 y 10 segundos.
4. En Onda por partes, el selector separa Ondas, Segmentos, Intervalos y los componentes del QRS. Las partes con apuntes llevan un punto rojo y las demás se ven en contorno punteado. En segmentos e intervalos, dos líneas discontinuas marcan dónde empiezan y terminan. Seleccionar también desde el trazado y probar las comparaciones.
5. En Corazón 3D, probar el cursor, la cámara y la reproducción lenta. PR en este control identifica el segmento. En Derivaciones, activar las frontales y precordiales por grupo o individualmente. Elegir una derivación para ver su perspectiva y el trazado ampliado.
6. En Cardiopatía isquémica, comparar los esquemas con la línea de referencia. La línea temporal conserva la agrupación del apunte. Normal es la referencia. Agudo, Horas y Días 1 y 2 corresponden a infarto agudo, Días después a reciente y Semanas después a antiguo. El botón «Explorar derivaciones en 3D» abre el visor. La tabla conserva el crédito de ECG++.
7. En Arritmias, elegir un ritmo o usar la búsqueda guiada (frecuencia, regularidad y ancho del QRS). El corazón 3D aparece abierto en un corte frontal con la conducción animada sobre la cara cortada, y el ECG didáctico en DII se ilumina en el mismo instante. «Cerrar corazón» permite ver el exterior y «Abrir corazón» recupera el corte sin cambiar la reproducción ni mover el cursor. La vista externa representa la actividad global por región. La reproducción parte en 0,1× para flutter y fibrilación auricular, y en 0,5× para las demás fichas. Arrastrar para girar el corte, tocar el trazado para detenerlo, ampliar el ECG representativo y comparar dos fichas. Sin WebGL se muestra el esquema plano.

Se incorporaron las frases aprobadas sobre la onda U y el QTc y las correcciones sobre el bloqueo AV 2:1 y la superposición de P y QRS en el bloqueo completo. Consultar las correcciones clínicas y los textos clínicos nuevos antes de incorporarlos.

## Alcance y procedencia

El [modelo Heart de rbproduction160](https://sketchfab.com/3d-models/heart-764e3bbc71664221bb123eef5c47fee8) tiene licencia [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). El archivo procede de la [copia de BioLens](https://github.com/wania-Bakhat/BioLens/blob/main/public/models/sketchfab-models/heart.glb). Los créditos se tomaron de los metadatos del GLB. Se optimizaron texturas, se ajustó el material y se creó una animación con deformación regional y luces. La vista estática se renderizó a partir del mismo modelo.

## Activación paso a paso

En Corazón 3D, abrir el corazón y elegir «Guiado». El tiempo de reproducción se alarga según la etapa para que se distingan incluso las más breves. El cursor conserva la escala del ECG. «Repetir etapa» reproduce el tramo en dos segundos por vuelta. Mover el cursor o elegir otra etapa detiene el bucle. Cambiar entre DII, V1 y V6 permite estudiar el mismo instante desde distintas derivaciones.

Con el corte abierto y la actividad eléctrica encendida, pulsar «Etiquetas» para ocultar a la vez los nombres y las flechas. El cambio conserva la posición del ECG y se comparte con Arritmias. Se guarda en el navegador cuando el almacenamiento está disponible. La preferencia de movimiento reducido evita el inicio automático y abre el corte sin transición.

## Corazón abierto

En Onda por partes, elegir P, PR, Q, R, S o QRS y pulsar «Ver en 3D». El corte se abre automáticamente en el momento elegido. También se puede entrar por «Abrir corazón» en Ciclo. Con el corte abierto, alternar V1 y V6 sin mover el reloj. Los botones de activación ventricular detienen el tiempo en 237, 260 y 286 ms desde el inicio del ejemplo de 800 ms. Son instantes de esta simulación.

La malla de origen contiene la superficie exterior. El corte curvo de `src/heart/cut.js` divide los triángulos de la malla en dos piezas con la textura y las normales originales. Ambas caras internas se unen a los mismos vértices del borde. Al abrir, la pared anterior se levanta, gira y se aparta. Se puede invertir el movimiento a mitad del recorrido. El latido, la derivación y el zoom se conservan. Desde atrás o de perfil, la cámara vuelve gradualmente a la vista anterior. Con movimiento reducido, la apertura y el cierre son inmediatos. La geometría de `src/heart/interior.js` reconstruye cavidades con profundidad, septo, valvas, cuerdas y músculos papilares. `src/heart/Conduction3D.jsx` coloca nodos, ramas, fibras, focos y reentradas en la escena. El movimiento, la activación y la anatomía interna son esquemáticos. La reconstrucción carece de segmentación de un estudio de imagen y de validación anatómica individual.

En Derivaciones, las varillas y las pantallas son objetos de la escena. Cada pantalla es perpendicular a su eje. Probar «Solo aVF», restablecer la cámara, girar hacia abajo y pulsar «Centrar aVF». Las proyecciones son eléctricas y las posiciones precordiales son orientativas. Las señales se generan a partir de plantillas y comparten un reloj. El programa no calcula potenciales a partir de la anatomía.

## Localización

En Cardiopatía isquémica, elegir Localización y explorar las ocho vistas, incluida la posterior con su imagen en espejo y la de ventrículo derecho. Se puede girar el modelo y alternar por separado el trayecto coronario y el ejemplo de ST elevado. Las líneas discontinuas permiten comparar con la referencia. El trayecto se proyecta sobre la superficie de la malla. Es una ilustración aproximada de un caso posible. Se conserva la tabla de derivaciones.

Referencias de los ejemplos de [pared anterior](https://litfl.com/anterior-myocardial-infarction-ecg-library/), [inferior](https://litfl.com/inferior-stemi-ecg-library/) y [lateral](https://litfl.com/lateral-stemi-ecg-library/).

## Arritmias

Cada ritmo de `src/rhythm/engine.js` define eventos auriculares y ventriculares. La tira de DII, el texto y la animación usan esos tiempos. La tira simulada y el ECG representativo se presentan por separado. El esquema alternativo en SVG se usa cuando no hay WebGL y durante la carga. Su fondo es `public/arrhythmias/base-heart.jpg`, obtenido por la mediana de los dibujos originales.

Consultar la [revisión de trazados](revision-trazados.md) para ver los controles, las referencias y las limitaciones de los ejemplos.

En Flutter, cambiar entre 4:1 y 2:1. Se mantiene el circuito en la aurícula derecha y se ilustra el paso a la izquierda. La FA muestra frentes simultáneos de extensión variable. Revisar la [auditoría clínica](auditoria-clinica.md) para valorar las propuestas pendientes.

## Trabajo pendiente de validación

- Revisar con un docente la anatomía reconstruida, los recorridos y los ejemplos antes de presentarlos como referencia clínica.
- Identificar un original independiente para el escape de la unión en el bloqueo AV completo. Las dos fichas de bloqueo completo identifican el registro compartido.
- Revisar los permisos de publicación de los ECG e imágenes de terceros del apunte.
- El modelo no incluye tórax ni territorios coronarios segmentados. Las paredes y arterias se muestran como aproximaciones.
