'use client'
import { useEffect } from 'react'

/** Injects the chat / voice assistant embed code from the admin (scripts must be re-created to run). */
export function ChatWidget({ code }: { code: string }) {
  useEffect(() => {
    const host = document.createElement('div')
    host.dataset.chatWidget = ''
    const tpl = document.createElement('template')
    tpl.innerHTML = code
    tpl.content.childNodes.forEach((node) => {
      if (node instanceof HTMLScriptElement) {
        const s = document.createElement('script')
        for (const attr of node.attributes) s.setAttribute(attr.name, attr.value)
        s.text = node.text
        host.appendChild(s)
      } else {
        host.appendChild(node.cloneNode(true))
      }
    })
    document.body.appendChild(host)
    return () => host.remove()
  }, [code])
  return null
}
