import { Component } from 'react'

// Si algo falla dentro, no dibuja nada y avisa. Vuelve a intentarlo en la próxima visita.
export default class SceneBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onFail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
