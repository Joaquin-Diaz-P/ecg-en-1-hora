// Criterios ESC 2023 / 4ª definición universal. Se reutiliza en Cardiopatía isquémica.
export function StCriteria() {
  return (
    <details className="fold">
      <summary>¿Cuánto supra ST es significativo?</summary>
      <p>
        Elevación nueva del punto J en 2 o más derivaciones contiguas, sin HVI ni BCRI:
      </p>
      <ul>
        <li>
          {'≥'}&nbsp;1&nbsp;mm en todas las derivaciones, menos V2-V3.
        </li>
        <li>
          V2-V3: {'≥'}&nbsp;2,5&nbsp;mm en hombres {'<'}&nbsp;40&nbsp;años, {'≥'}&nbsp;2&nbsp;mm en hombres {'≥'}&nbsp;40&nbsp;años y{' '}
          {'≥'}&nbsp;1,5&nbsp;mm en mujeres.
        </li>
        <li>
          V7-V9 y V3R-V4R: {'≥'}&nbsp;0,5&nbsp;mm (V3R-V4R: {'≥'}&nbsp;1&nbsp;mm en hombres {'<'}&nbsp;30&nbsp;años).
        </li>
      </ul>
    </details>
  )
}

export default function WaveNotes({ part }) {
  switch (part) {
    case 'P':
      return (
        <>
          <div>
            <div>
              <p>Sirve para ver ritmo sinusal y crecimiento de cavidades (ver P en DII)</p>

              <ul>
                <li>
                  <strong>P ancha y mellada</strong> ({'>'}&nbsp;0,12s o 3&nbsp;cuadritos): sugiere crecimiento
                  auricular <em>izquierdo</em>
                  <ul>
                    <li>Pancha → Izquierda</li>
                  </ul>
                </li>
                <li>
                  <strong>P alta</strong> ({'>'}&nbsp;2,5&nbsp;mm o 2,5&nbsp;cuadritos): sugiere crecimiento auricular{' '}
                  <em>derecho</em>
                  <ul>
                    <li>Palta → Derecha</li>
                  </ul>
                </li>
                <li>Podría darse ambos, raro. CAI más común que CAD</li>
                <li>
                  <strong>OJO:</strong> la P habla de anomalía auricular (eléctrica), no demuestra
                  crecimiento anatómico. Eso se confirma con imagen.
                </li>
              </ul>
              <details className="fold">
                <summary>Ritmo, polaridad y P en V1</summary>
                <ul>
                  <li>
                    <strong>Onda P antes de cada QRS</strong> sugiere ritmo sinusal si su eje/morfología
                    son sinusales: P positiva en DI-DII, invertida en aVR y PR constante.
                  </li>
                  <li>
                    <strong>P invertida en derivaciones inferiores</strong> sugiere origen no sinusal.
                    Pista: PR {'<'}&nbsp;120&nbsp;ms orienta a unión AV y PR {'≥'}&nbsp;120&nbsp;ms a foco auricular
                    ectópico, pero no localiza el foco con certeza.
                  </li>
                  <li>
                    <strong>P bifásica en V1</strong> puede ser normal; orienta a crecimiento auricular
                    derecho si el componente inicial positivo es {'>'}&nbsp;1,5&nbsp;mm, o izquierdo si la porción
                    terminal negativa es {'>'}&nbsp;40&nbsp;ms y {'>'}&nbsp;1&nbsp;mm.
                  </li>
                </ul>
              </details>
            </div>
          </div>
        </>
      )
    case 'PR':
      return (
        <>
          <div>
            <p>Sirve para ver Bloqueos AV</p>
            <div>
              <strong>Bloqueos AV:</strong>
              <ul>
                <li>
                  <strong>1° Grado:</strong> PR constante {'>'}&nbsp;0.20s (1 cuadrado) (siempre conduce).
                </li>
                <li>
                  <strong>2° Grado Mobitz I (Wenckebach):</strong> PR cada vez más largo hasta que no
                  conduce un QRS
                </li>
                <li>
                  <strong>2° Grado Mobitz II:</strong> PR constante (normal o prolongado), de repente una
                  P no conduce. El PR antes y después de la pausa es el mismo. Descartar antes una
                  extrasístole auricular bloqueada (P prematura).
                </li>
                <li>
                  En el bloqueo AV 2:1, por cada dos ondas P hay un QRS. Esa relación por sí sola no
                  permite distinguir Mobitz I de Mobitz II.
                </li>
                <li>
                  <strong>3° Grado (Completo):</strong> En el bloqueo AV completo las ondas P y los QRS
                  son independientes. Una P superpuesta a un QRS, por sí sola, no confirma el
                  diagnóstico.
                </li>
              </ul>
            </div>
          </div>
        </>
      )
    case 'QRS':
      return (
        <>
          <div>
            <p>Sirve para ver Bloqueo Completo de Rama, Infarto antiguo, Hipertrofia Ventricular</p>
            <ul>
              <li>
                QRS ancho ({'≥'}&nbsp;0,12s o 3&nbsp;cuadritos, "vaso de agua"): pensar en BCR ("orejas de
                conejo"), pero no es lo único. También aberrancia, preexcitación (WPW), marcapasos u
                origen ventricular → mirar morfología, ritmo y contexto.
                <ul>
                  <li>
                    <strong>BCRI (Cono de helado, V1): S profunda/dominante</strong> en V1-V3.{' '}
                    <strong>R ancha, mellada o monofásica</strong> en DI, aVL, V5-V6, sin Q septales
                    laterales.
                  </li>
                  <li>
                    <strong>BCRD (Conejo, V1): R'</strong> (RSR) en V1-V2. <strong>S empastada</strong>{' '}
                    en D1, V5, V6.
                  </li>
                  <li>No diagnosticar el bloqueo solo con V1: confirmar en DI y V5-V6.</li>
                </ul>
              </li>
            </ul>
            <details className="fold">
              <summary>Q patológica</summary>
              <ul>
                <li>
                  Q patológica: se interpreta según duración, profundidad, distribución y contexto. Tiene
                  que verse en 2 o más derivaciones contiguas.
                  <ul>
                    <li>
                      Clásico: dura {'>'}&nbsp;0,04&nbsp;s, mide {'>'}&nbsp;2&nbsp;mm de profundidad o supera el 25% del
                      QRS.
                    </li>
                    <li>
                      Los umbrales cambian según la derivación (4ª definición universal, sin HVI ni
                      BCRI):
                      <ul>
                        <li>
                          V2-V3: cualquier Q {'>'}&nbsp;0,02&nbsp;s o QS.
                        </li>
                        <li>
                          DI, DII, aVL, aVF, V4-V6: Q {'≥'}&nbsp;0,03&nbsp;s y {'≥'}&nbsp;1&nbsp;mm de profundidad, o QS.
                        </li>
                        <li>
                          V1-V2: R {'>'}&nbsp;0,04&nbsp;s con R/S {'>'}&nbsp;1 y T positiva (equivalente posterior),
                          sin trastorno de conducción.
                        </li>
                      </ul>
                    </li>
                    <li>
                      Sugiere infarto actual o previo, pero considerar diferenciales como
                      miocardiopatías, rotación cardíaca o error de electrodos.
                    </li>
                    <li>
                      ***QS en V1 puede ser normal. Q aislada en DIII suele ser fisiológica, pero no
                      siempre.
                    </li>
                  </ul>
                </li>
              </ul>
            </details>
            <details className="fold">
              <summary>Hipertrofia ventricular</summary>
              <ul>
                <li>
                  Hipertrofia ventricular izquierda (HVI):
                  <ul>
                    <li>R en aVL {'>'}&nbsp;11&nbsp;mm (2 cuadrados grandes + 1 cuadrito)</li>
                    <li>S V1 + R V5 o V6 (la mayor) {'>'}&nbsp;35&nbsp;mm (Sokolow-Lyon)</li>
                    <li>
                      OJO: el voltaje solo no confirma HVI (ej. jóvenes delgados). Apoyan alteraciones
                      de la repolarización y crecimiento AI.
                    </li>
                  </ul>
                </li>
                <li>
                  Hipertrofia ventricular derecha (HVD) (menos frecuente):
                  <ul>
                    <li>R {'>'} S en V1 + desviación derecha del eje</li>
                    <li>
                      OJO: R {'>'} S en V1 también aparece en BCRD, WPW e infarto posterior. Mirar eje,
                      repolarización y contexto.
                    </li>
                  </ul>
                </li>
              </ul>
            </details>
          </div>
        </>
      )
    case 'ST':
      return (
        <>
          <div>
            <p>
              Sirve para ver supra o infradesnivel; el supra puede indicar infarto agudo, pero siempre
              debe interpretarse por derivaciones contiguas, morfología, cambios recíprocos y contexto
              clínico.
            </p>
            <ul>
              <li>
                Supradesnivel: tomar como referencia el punto J y la línea isoeléctrica; confirma el
                patrón en derivaciones anatómicamente contiguas.
              </li>
              <li>
                Infradesnivel: puede indicar isquemia subendocárdica, cambios recíprocos o infarto
                posterior si predomina en V1-V3.
              </li>
              <li>
                Infradesnivel ST con T (-) puede verse en sobrecarga ventricular, bloqueos de rama,
                isquemia u otras causas; buscar distribución y cambios dinámicos.
              </li>
            </ul>
            <StCriteria />
          </div>
        </>
      )
    case 'T':
      return (
        <>
          <div>
            <ul>
              <li>
                Negativa: Puede indicar isquemia. Además, podría ser un bloqueo de rama, embolia
                pulmonar, HV, miocardiopatía hipertrófica.
                <br />
                <span>"Puede tomarse como un signo de sobrecarga"</span>
              </li>
              <li>
                Onda T puntiaguda (alta, estrecha y simétrica): sugiere hiperkalemia, no la confirma.
                <br />
                <span>
                  No confundir con la T hiperaguda de la isquemia: ancha, voluminosa y desproporcionada
                  al QRS.
                </span>
              </li>
              <li>
                Onda T(-) simétrica, profunda o dinámica aumenta la sospecha de isquemia/SCA; la T(-)
                asimétrica suele verse más en sobrecarga o alteraciones secundarias de repolarización.
              </li>
              <li>
                <strong>S</strong>imétrica + clínica compatible {'->'} pensar en <strong>S</strong>CA
              </li>
            </ul>
          </div>
        </>
      )

    case 'U':
      return (
        <p>
          La onda U es una pequeña deflexión que puede aparecer después de la T y no siempre es visible.
        </p>
      )
    case 'QTc':
      return <p>El QTc es el intervalo QT corregido por la frecuencia cardíaca.</p>
    default:
      return null
  }
}
