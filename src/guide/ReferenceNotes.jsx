export default function ArrhythmiaReferenceNotes() {
  return (
    <section className="reference">
      <div>
        <h2>Supraventriculares (en general estrechas):</h2>
        <p>
          <strong>OJO:</strong> ancho no siempre es ventricular. Una supraventricular con bloqueo de
          rama, aberrancia o vía accesoria (ej. antidrómica, FA preexcitada) también da QRS ancho.
        </p>

        <div>
          <article>
            <h3>Extrasistolia (ES) supraventricular:</h3>
            <p>
              P prematura distinta a la sinusal (puede quedar escondida en la T), en general sin pausa
              compensadora completa. QRS angosto, salvo que conduzca con aberrancia (ancho). Si llega
              muy precoz puede bloquearse: P sin QRS.
            </p>
            <ul>
              <li>Aislada - par - tripleta/salvas: número de ES entre latidos sinusales**</li>
              <li>Bigeminada - trigeminada: Si 1 o 2 sinusales por extrasístole**</li>
            </ul>
            <p>**Se puede usar esta clasificación en ES supra e infra ventriculares.</p>
          </article>

          <article>
            <h3>Flutter auricular:</h3>
            <p>
              Ondas F "en serrucho" (frecuencia auricular ~300&nbsp;lpm, "1 cuadrado grande por cada onda F").
              Suele verse regular cuando la conducción AV es fija, pero puede ser irregular si el bloqueo
              AV es variable.
            </p>
            <div>
              <strong>Ojo:</strong> El nodo AV frena los impulsos, por lo tanto, aunque la aurícula está
              comúnmente a ~300 los ventrículos suelen estar a 150&nbsp;lpm (bloqueo 2:1), 100&nbsp;lpm (3:1) o
              75&nbsp;lpm (4:1). Si la conducción cambia, el ritmo ventricular puede ser irregular y parecer FA.
            </div>
          </article>

          <article>
            <h3>Fibrilación auricular:</h3>
            <p>Onda P ausente. Irregular.</p>
          </article>

          <article>
            <h3>Taquicardia paroxística supraventricular:</h3>
            <p>Viene de la nada. Regular. P retrógrada al final del QRS o P ausente.</p>
          </article>
        </div>
      </div>

      <div>
        <h2>Ventriculares (anchas):</h2>

        <div>
          <article>
            <h3>Extrasístole ventricular:</h3>
            <p>
              QRS ancho, no precedido por onda P. P ausente, incluida o después del QRS. Habitualmente
              con pausa compensadora completa, aunque no siempre (ej. interpolada).
            </p>
            <ul>
              <li>Aislada - par - tripleta/salvas: número de ES entre latidos sinusales**</li>
              <li>Bigeminada - trigeminada: Si 1 o 2 sinusales por extrasístole**</li>
              <li>Monomorfa - Polimorfa: Según si son iguales o diferentes entre sí.</li>
            </ul>
          </article>

          <article>
            <h3>Taquicardia ventricular:</h3>
            <p>
              QRS ancho, rápido. (Aquí se clasifican los QRS por morfología, etc.). Tres o más
              complejos ventriculares seguidos a {'>'}&nbsp;100&nbsp;lpm.
            </p>
            <ul>
              <li>
                Sostenida - No sostenida/autolimitada: sostenida si dura {'≥'}&nbsp;30&nbsp;s o hay que
                terminarla antes (ej. cardioversión por inestabilidad).
              </li>
              <li>Monomorfa - Polimorfa: Según si son iguales o diferentes entre sí</li>
            </ul>
            <div>
              <p>
                <em>
                  Importante reconocer la "Torsión de Puntas" (Torsades de Pointes): Es una TV polimorfa
                  específica asociada a QT largo. Visualmente, los complejos QRS parecen "girar"
                  aumentando y disminuyendo su amplitud (patrón helicoidal). Puede evolucionar
                  rápidamente a FV.
                </em>
              </p>
              <p>
                <em>Las TV pueden evolucionar a fibrilación ventricular.</em>
              </p>
            </div>
          </article>

          <article>
            <h3>Fibrilación ventricular:</h3>
            <p>Actividad eléctrica caótica, desorganizada, sin complejos QRS identificables.</p>
          </article>
        </div>
      </div>
    </section>
  )
}
