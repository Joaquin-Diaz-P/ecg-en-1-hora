export function AxisTable() {
  return (
    <details className="fold">
      <summary>Tabla de orientación del eje y posibilidades</summary>
      <p>
        Una desviación puede hablar de hemibloqueos de rama izquierda (HBI), pero el eje solo no
        diagnostica.
      </p>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>D1</th>
              <th>aVF</th>
              <th>Orientación eje</th>
              <th>Posibilidades</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>+</td>
              <td>+</td>
              <td>Normal</td>
              <td>Normal</td>
            </tr>
            <tr>
              <td>+</td>
              <td>-</td>
              <td>Normal (0° a -30°) o desviación Izq&nbsp;***</td>
              <td>HBIA (↑↓↓) (D1+, D2-, D3- respectivamente)</td>
            </tr>
            <tr>
              <td>-</td>
              <td>+</td>
              <td>Desviación Der</td>
              <td>HBIP (↓↑↑) (D1-, D2+, D3+ respectivamente)</td>
            </tr>
            <tr>
              <td>-</td>
              <td>-</td>
              <td>Indeterminado</td>
              <td>Electrodos mal puestos / Dextrocardia (confirmar)</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        <strong>OJO:</strong> Cuando D1 (+) y aVF (-) podría estar entre 0° y -30°, revisar{' '}
        <strong>D2</strong> para confirmar. (Si D2 (-) entonces efectivamente hay desviación)
      </p>
    </details>
  )
}
export function Causes({ index }) {
  const sections = [
    <details key="0" className="fold" open={index === 0}>
      <summary>Desviación izquierda del eje (-30° a -90°)</summary>
      <ul>
        <li>Hemibloqueo izquierdo anterior</li>
        <li>Bloqueo completo de rama izquierda</li>
        <li>Hipertrofia VI</li>
        <li>Ondas Q de infarto inferior</li>
        <li>Marcapasos artificial</li>
        <li>Hiperkalemia</li>
        <li>Atresia tricuspídea</li>
      </ul>
    </details>,
    <details key="1" className="fold" open={index === 1}>
      <summary>Desviación derecha del eje (+90° a +180°)</summary>
      <ul>
        <li>Variación normal (hasta 110º), sobre todo en niños y adultos jóvenes delgados</li>
        <li>Hemibloqueo izquierdo posterior</li>
        <li>Hipertrofia VD</li>
        <li>Sobrecarga ventricular derecha (aguda o crónica): EPOC, TEP, CIA-CIV, etc.</li>
        <li>Infarto de pared lateral del VI</li>
        <li>Colocación invertida de los electrodos en miembros superiores</li>
        <li>Dextrocardia</li>
        <li>Neumotórax izquierdo</li>
      </ul>
    </details>,
    <details key="2" className="fold" open={index === 2}>
      <summary>Desviación extrema del eje</summary>
      <ul>
        <li>Error en las conexiones</li>
        <li>Dextrocardia</li>
        <li>Taquicardia ventricular</li>
        <li>Enfermedades congénitas complejas</li>
      </ul>
    </details>,
  ]
  return (
    <section className="sheet causes">
      <h2>Diagnósticos diferenciales del eje desviado</h2>
      {sections}
    </section>
  )
}
