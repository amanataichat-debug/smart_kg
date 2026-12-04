'use client'
import { Component, type ReactNode } from 'react'

/** If the 3D camera cannot start (no WebGL, old GPU driver), hide it instead of breaking the page. */
export class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    console.warn('3D-сцена отключена:', error)
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
