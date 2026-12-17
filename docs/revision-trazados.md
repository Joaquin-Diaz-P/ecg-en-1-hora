# Revisión docente de los trazados

Se cotejaron las 20 fichas con las 19 imágenes de ECG distintas del apunte y con referencias de electrocardiografía. La revisión comprueba si cada simulación ilustra los rasgos elegidos. La tira generada representa un ejemplo de DII. Su amplitud, duración y frecuencia pueden diferir de las del registro original. Una sola derivación rara vez establece por sí misma el mecanismo de una taquicardia.

Consultar la [auditoría clínica completa](auditoria-clinica.md) para evaluar las propuestas de corrección de los apuntes.

## Reconstrucción de las tiras

Para comparar la forma se usó la tira larga de cada imagen o el tramo de DII cuando faltaba una tira larga. Los contornos de `src/rhythm/contours.js` interpolan puntos de referencia seleccionados a mano. Se conservaron los tiempos docentes de conducción y bloqueo. En la FA preexcitada también se ajustó la secuencia RR. La FV usa muestras de la línea central del tramo sin recorte vertical de la imagen, con escala y tiempo adaptados al visor.

La animación del corazón puede mostrar actividad que queda oculta en la tira. Si la referencia no permite separar una T, el visor omite esa etiqueta y el destello violeta. Esto describe la visibilidad de la onda en el ejemplo.

## Arritmias

| Ejemplo | Rasgos representados y límites |
|---|---|
| Taquicardia sinusal | P positiva antes de cada QRS, PR fijo, 125 lpm. |
| Taquicardia auricular focal | P ectópica de morfología constante, negativa en esta DII, 150 lpm. La polaridad depende del foco. |
| Taquicardia auricular multifocal | Tres formas de P, PR y RR variables, media de 115 lpm. |
| Flutter | Actividad en serrucho a 300 por minuto. En DII se modela un complejo rS como en la tira aportada. Se puede alternar 4:1 (75 lpm) y 2:1 (150 lpm). |
| Fibrilación auricular | Ausencia de P organizadas, oscilación de base fina y RR irregular. La respuesta ventricular del ejemplo es de 78 lpm. |
| Reentrada nodal | Ritmo rápido regular con P retrógrada superpuesta al QRS. |
| Reentrada AV ortodrómica | QRS estrecho, P retrógrada posterior, conducción anterógrada por el nodo AV. |
| Reentrada AV antidrómica | Complejo ancho con conducción anterógrada por la vía accesoria. La imagen y el ancho por sí solos no demuestran el circuito. |
| Bradicardia sinusal | Activación sinusal 1:1, 45 lpm. |
| Pausa sinusal | Interrupción de la actividad sinusal con una pausa que no es múltiplo entero del PP previo. |
| Bloqueo sinoauricular | Se omite un ciclo completo. La pausa mide dos PP en el ejemplo de bloqueo de salida. |
| BAV de primer grado | PR constante de 320 ms, todas las P conducen. |
| Mobitz I | PR de 160, 260 y 320 ms, seguido de P bloqueada. |
| Mobitz II | PR de 160 ms en los latidos conducidos y caída de un QRS sin alargamiento previo. |
| BAV completo, escape de la unión | P y QRS independientes, escape estrecho a 48 lpm. La tira original es común a los dos escapes. |
| BAV completo, escape ventricular | Actividad auricular independiente del escape ancho de 34 lpm. El original compartido muestra complejos anchos y resulta más ilustrativo de esta variante. |
| TV monomórfica | Contorno continuo de B15Fvcx, con un máximo y un mínimo cada 350 ms. La actividad auricular disociada queda en el esquema. No se suman P ni T al trazado. |
| TV polimórfica | Variación de duración, polaridad, amplitud y RR. La simulación no aporta un QT basal para diagnosticar torsión de puntas. |
| Fibrilación ventricular | Señal desorganizada sin QRS ni frecuencia medible. El filtro «Sin QRS» permite encontrarla. |
| FA preexcitada | Respuesta rápida e irregular con R dominante y deflexión negativa menor, de amplitud y ancho variables. Se conserva la agrupación del apunte. El origen de la FA es auricular. |

Las referencias de ritmo incluyen [evaluación del ECG](https://litfl.com/ecg-rhythm-evaluation/), [taquicardia auricular focal](https://litfl.com/atrial-tachycardia-ecg-library/), [multifocal](https://litfl.com/multifocal-atrial-tachycardia-mat-ecg-library/), [flutter](https://litfl.com/atrial-flutter-ecg-library/), [reentradas AV](https://litfl.com/atrioventricular-re-entry-tachycardia-avrt/), [bloqueo de salida](https://litfl.com/sinoatrial-exit-block/), [bloqueos AV](https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/atrioventricular-block), [conducción 2:1](https://litfl.com/av-block-2nd-degree-fixed-ratio-blocks/), [TV monomórfica](https://litfl.com/ventricular-tachycardia-monomorphic-ecg-library/), [TV polimórfica](https://litfl.com/polymorphic-vt-and-torsades-de-pointes-tdp/) y [FA preexcitada](https://litfl.com/atrial-fibrillation-in-pre-excitation/).

## Ondas, derivaciones e isquemia

- La activación septal inicial se representa con una pequeña r en V1 y q en V6. La activación de mayor masa ventricular coincide con S en V1 y R en V6. El modelo representa una secuencia normal posible. Véanse [Clinical Methods](https://www.ncbi.nlm.nih.gov/books/NBK354/) y la [revisión de electrofisiología cardíaca](https://journals.physiology.org/doi/full/10.1152/advan.00105.2016).
- Se comprobó la relación de las derivaciones de miembros, la progresión precordial y la polaridad de las proyecciones del eje. La lectura sistemática distingue crecimiento auricular en P e hipertrofia ventricular en QRS. Se cotejaron las variantes de P, PR, QRS, ST, T y U con la [guía de electrocardiografía de MSD](https://www.msdmanuals.com/professional/cardiovascular-disorders/cardiovascular-tests-and-procedures/electrocardiography) y la [revisión de la onda P](https://litfl.com/p-wave-ecg-library/).
- Las comparaciones muestran T alta de base ancha, T invertida, ST descendido o elevado, Q con R pequeña y QS sin R. La evolución temporal conserva la agrupación de la figura de la ayudantía. Se trata de un esquema posible. El ECG aislado no permite fechar con precisión un infarto ni asegurar la profundidad anatómica de una lesión. Véanse [isquemia miocárdica](https://litfl.com/myocardial-ischaemia-ecg-library/) y [ondas Q](https://litfl.com/q-wave-ecg-library/).

## Alcance de las pruebas

Las pruebas de `npm test` comprueban la medición de 20 a 180 lpm, los límites de ondas e intervalos, las fases de V1 y V6, la dirección de aVF, la continuidad de las tiras y sus amplitudes dentro del papel, además de la correspondencia de eventos entre el modelo y el ECG. La comprobación visual de una imagen de baja resolución no autentica el diagnóstico de origen. Se recomienda validación independiente por un docente de ECG antes de usar el conjunto como referencia clínica.
