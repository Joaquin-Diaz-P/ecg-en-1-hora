# Métricas de SOS ECG

La página usa Google Analytics 4 con el ID `G-CBXF831HJ7`. Los datos anteriores al cambio de nombre siguen en la misma propiedad.

## Configurar una sola vez

Conviene hacerlo antes de publicar la versión nueva: las dimensiones solo muestran datos desde que se crean.

1. **Retención.** Administrar > Recogida y modificación de datos > Retención de datos. Cambiar de 2 a 14 meses. Afecta a las exploraciones, no a los informes estándar.
2. **Dimensiones personalizadas.** Administrar > Visualización de datos > Definiciones personalizadas. Crear estas, todas de alcance «Evento»:

| Dimensión | Qué guarda |
| --- | --- |
| `curso` | Curso de Medicina, o «Sin responder» |
| `universidad` | Universidad, o «Sin responder» |
| `visit_range` | Tramo de visitas: 01, 02-04, 05-09, 10-19, 20+ |
| `section_title` | Sección abierta |
| `arrhythmia_name` | Arritmia elegida |
| `milestone_label` | Tiempo con la página abierta: 30s, 120s, 300s |

## Qué mirar

| Pregunta | Dónde |
| --- | --- |
| ¿Cuántas personas la usaron? | Total de usuarios, en un rango de fechas fijo |
| ¿Cuántas llegaron a 20 visitas? | Usuarios del evento `study_session_start` con `visit_range` = 20+ |
| ¿De qué curso y universidad son? | Usuarios del evento `profile_saved`, por `curso` y `universidad` |
| ¿Qué estudian más? | Evento `study_section_view`, por `section_title` |
| ¿Cuántas personas respondieron? | Usuarios de `profile_saved` sobre el total de usuarios |

Los tramos se acumulan. Quien llega a 20 visitas también pasó por los tramos anteriores, así que los usuarios de cada tramo son quienes lo alcanzaron. No se suman entre sí.

Una visita nueva empieza tras 30 minutos sin actividad. El conteo parte de cero con esta versión: las visitas anteriores no se incluyen.

## Límites que hay que declarar

- Analytics cuenta navegadores, no personas. Quien usa teléfono y computador cuenta dos veces.
- Safari puede borrar a los 7 días lo que guarda la página. En iPhone una misma persona puede aparecer como nueva, lo que sube el total de usuarios y baja las visitas repetidas. Se corrige con un dominio propio y un servidor que entregue el identificador.
- Los bloqueadores de publicidad ocultan parte de las visitas.
- El curso y la universidad son voluntarios y los declara cada persona. Informar siempre cuántas respondieron.
- El denominador de «mi generación» no sale de Analytics: hay que pedir el número de estudiantes del curso.

## Respaldo

Descargar los informes cada mes en CSV, con el rango de fechas en el nombre del archivo. Así las cifras se pueden demostrar aunque cambie la herramienta.

## Frases para el currículum

Reemplazar las letras por cifras y mantener el período.

> Creador de SOS ECG, recurso web abierto para aprender electrocardiografía. Entre [mes y año] y [mes y año] registró X usuarios y Z visitas en Google Analytics.

> De quienes informaron su curso (n = X), Y % eran internos de Medicina de N universidades.

## Antes de presentarlo en un congreso

Preguntar al comité de ética de la facultad si el uso de estas estadísticas necesita revisión o exención, idealmente antes de empezar a recolectar. Las visitas muestran uso, no aprendizaje: para afirmar que la página enseña hace falta una medición aparte, como una prueba breve antes y después.
