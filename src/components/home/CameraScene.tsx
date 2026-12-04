'use client'
import { Environment, Lightformer } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useMediaQuery } from '@/lib/useMediaQuery'

type Pointer = { x: number; y: number; active: boolean; lastMove: number }

/** Bullet-camera profile, revolved around its axis (r, y). */
function useBodyGeometry() {
  return useMemo(() => {
    const pts = [
      [0, -1.32],
      [0.3, -1.3],
      [0.5, -1.22],
      [0.6, -1.08],
      [0.63, -0.9],
      [0.63, 1.06],
      [0.615, 1.18],
      [0.58, 1.24],
      [0.52, 1.27],
      [0, 1.27],
    ].map(([r, y]) => new THREE.Vector2(r, y))
    const g = new THREE.LatheGeometry(pts, 72)
    g.rotateX(Math.PI / 2) // axis → +Z
    return g
  }, [])
}

/** Soft round glow used for the IR halo around the lens at night. */
function useGlowTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d')!
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, 'rgba(255,90,90,1)')
    grad.addColorStop(0.25, 'rgba(255,40,50,0.55)')
    grad.addColorStop(0.6, 'rgba(200,20,30,0.12)')
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
}

function CameraModel({
  pointer,
  reduced,
  scroll,
  night,
}: {
  pointer: React.RefObject<Pointer>
  reduced: boolean
  scroll: React.RefObject<number>
  night: boolean
}) {
  const root = useRef<THREE.Group>(null)
  const ambient = useRef<THREE.AmbientLight>(null)
  const key = useRef<THREE.DirectionalLight>(null)
  const fill = useRef<THREE.DirectionalLight>(null)
  const rim = useRef<THREE.DirectionalLight>(null)
  const head = useRef<THREE.Group>(null)
  const halo = useRef<THREE.Sprite>(null)
  const nightMix = useRef(0)
  const switchedAt = useRef(-10)
  const wasNight = useRef(night)
  const glow = useGlowTexture()
  const lensRing = useRef<THREE.Mesh>(null)
  const firstLed = useRef<THREE.Mesh>(null)
  const body = useBodyGeometry()
  const start = useRef<number | null>(null)
  const yaw = useRef(-0.35)
  const pitch = useRef(0.12)

  const housing = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#f3f5f7',
        roughness: 0.32,
        metalness: 0,
        clearcoat: 0.7,
        clearcoatRoughness: 0.18,
      }),
    [],
  )
  const glass = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#04070c',
        roughness: 0.06,
        metalness: 0.1,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
      }),
    [],
  )
  const lens = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#0a1022',
        roughness: 0.02,
        metalness: 0.3,
        clearcoat: 1,
        iridescence: 1,
        iridescenceIOR: 1.7,
        iridescenceThicknessRange: [180, 720],
      }),
    [],
  )
  const led = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#3a1216',
        emissive: '#c4141c',
        emissiveIntensity: 0.3,
        roughness: 0.4,
      }),
    [],
  )
  const dark = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#1a2230', roughness: 0.5, metalness: 0.4 }),
    [],
  )

  const ledPositions = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2
        return [Math.cos(a) * 0.43, Math.sin(a) * 0.43] as const
      }),
    [],
  )

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    if (start.current === null) start.current = t
    const since = t - start.current
    if (wasNight.current !== night) {
      wasNight.current = night
      switchedAt.current = t
    }
    // day ↔ night crossfade, with the short IR-cut "click" flicker real cameras make
    nightMix.current +=
      ((night ? 1 : 0) - nightMix.current) * (1 - Math.exp(-dt * (reduced ? 20 : 3.2)))
    const n = nightMix.current
    const sinceSwitch = t - switchedAt.current
    const click = !reduced && sinceSwitch < 0.35 ? (Math.sin(sinceSwitch * 90) > 0 ? 0.35 : 1) : 1
    if (ambient.current) ambient.current.intensity = THREE.MathUtils.lerp(0.35, 0.08, n) * click
    if (key.current) key.current.intensity = THREE.MathUtils.lerp(1.6, 0.35, n) * click
    if (fill.current) fill.current.intensity = THREE.MathUtils.lerp(0.35, 0.05, n)
    if (rim.current) rim.current.intensity = THREE.MathUtils.lerp(0, 3.2, n)
    const scene = root.current?.parent
    if (scene instanceof THREE.Scene)
      scene.environmentIntensity = THREE.MathUtils.lerp(1, 0.22, n) * click
    const p = pointer.current!
    let ty: number
    let tp: number
    const idle = !p.active || performance.now() - p.lastMove > 3500
    if (reduced) {
      ty = -0.3
      tp = 0.1
    } else if (idle) {
      // PTZ patrol: slow sweep with short holds
      const s = Math.sin(t * 0.32)
      ty = Math.sign(s) * Math.pow(Math.abs(s), 0.6) * 0.75
      tp = 0.12 + Math.sin(t * 0.21) * 0.05
    } else {
      ty = THREE.MathUtils.clamp(p.x * 0.95, -1.05, 1.05)
      tp = THREE.MathUtils.clamp(-p.y * 0.55 + 0.08, -0.45, 0.6)
    }
    tp += (scroll.current ?? 0) * 0.5
    const k = 1 - Math.exp(-dt * (idle ? 1.6 : 4.2))
    yaw.current += (ty - yaw.current) * k
    pitch.current += (tp - pitch.current) * k
    if (head.current) {
      head.current.rotation.y = yaw.current
      head.current.rotation.x = pitch.current
    }
    // IR power-on flicker, then a faint steady glow
    const flicker =
      since < 1.4 ? (Math.sin(since * 38) > 0.2 ? 2.2 : 0.05) : 0.32 + Math.sin(t * 2) * 0.04
    // all LEDs share one material, so updating it through the first LED lights them all
    const ledMat = firstLed.current?.material as THREE.MeshStandardMaterial | undefined
    const nightGlow = 2.6 + Math.sin(t * 3.1) * 0.25
    if (ledMat)
      ledMat.emissiveIntensity = THREE.MathUtils.lerp(reduced ? 0.32 : flicker, nightGlow, n)
    if (halo.current) {
      const mat = halo.current.material as THREE.SpriteMaterial
      mat.opacity = n * (0.85 + Math.sin(t * 3.1) * 0.08)
      halo.current.visible = n > 0.01
    }
    if (lensRing.current) lensRing.current.rotation.z = Math.sin(t * 0.6) * 0.4
  })

  return (
    <group ref={root}>
      <ambientLight ref={ambient} intensity={0.35} />
      <directionalLight ref={key} position={[4, 6, 6]} intensity={1.6} />
      <directionalLight ref={fill} position={[-6, -2, 3]} intensity={0.35} color="#cfd8e6" />
      {/* cool moonlight rim that outlines the white housing against the night background */}
      <directionalLight ref={rim} position={[-5, 4, -4]} intensity={0} color="#8fb4ff" />
      <group position={[0.15, 0.35, 0]} scale={1.08}>
        {/* ceiling bracket */}
        <mesh material={housing} position={[0, 3.25, 0]}>
          <cylinderGeometry args={[0.95, 0.95, 0.16, 64]} />
        </mesh>
        <mesh material={housing} position={[0, 2.25, 0]}>
          <cylinderGeometry args={[0.17, 0.22, 1.9, 32]} />
        </mesh>
        <mesh material={housing} position={[0, 1.12, 0]}>
          <sphereGeometry args={[0.34, 48, 32]} />
        </mesh>

        <group ref={head} position={[0, 1.12, 0]} rotation-order="YXZ">
          <mesh material={housing} position={[0, -0.36, 0]}>
            <cylinderGeometry args={[0.15, 0.17, 0.5, 24]} />
          </mesh>
          <group position={[0, -0.82, 0.2]}>
            <mesh geometry={body} material={housing} />
            {/* sunshield */}
            <mesh material={housing} position={[0, 0.02, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry
                args={[0.7, 0.7, 2.95, 72, 1, true, Math.PI * 0.4, Math.PI * 1.2]}
              />
            </mesh>
            {/* front glass */}
            <mesh material={glass} position={[0, 0, 1.275]}>
              <circleGeometry args={[0.55, 64]} />
            </mesh>
            {/* lens barrel + iridescent glass */}
            <mesh material={dark} position={[0, 0, 1.3]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.3, 0.32, 0.06, 48]} />
            </mesh>
            <mesh ref={lensRing} material={dark} position={[0, 0, 1.335]}>
              <ringGeometry args={[0.215, 0.285, 48, 1, 0, Math.PI * 1.7]} />
            </mesh>
            <mesh material={lens} position={[0, 0, 1.27]} scale={[1, 1, 0.55]}>
              <sphereGeometry args={[0.21, 48, 32, 0, Math.PI * 2, 0, Math.PI / 2]} />
            </mesh>
            {/* IR halo, visible at night */}
            <sprite ref={halo} position={[0, 0, 1.42]} scale={[2.6, 2.6, 1]} visible={false}>
              <spriteMaterial
                map={glow}
                transparent
                opacity={0}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
                toneMapped={false}
              />
            </sprite>
            {/* IR LEDs */}
            {ledPositions.map(([x, y], i) => (
              <mesh
                key={i}
                ref={i === 0 ? firstLed : undefined}
                position={[x, y, 1.282]}
                material={led}
              >
                <circleGeometry args={[0.026, 16]} />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </group>
  )
}

/** On wide, short canvases (tablet portrait) frame the camera head lower so the hero has no empty band below it. */
function Framing() {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  useEffect(() => {
    const wide = size.width / size.height > 1.4
    camera.position.set(0, wide ? 1.15 : 0.2, 9)
    camera.lookAt(0, wide ? 1.15 : 0, 0)
    camera.updateProjectionMatrix()
  }, [camera, size])
  return null
}

export default function CameraScene({
  className,
  night = false,
  onReady,
}: {
  className?: string
  night?: boolean
  onReady?: () => void
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const pointer = useRef<Pointer>({ x: 0, y: 0, active: false, lastMove: 0 })
  const scroll = useRef(0)
  const [visible, setVisible] = useState(true)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const coarse = useMediaQuery('(pointer: coarse)')

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches
    const onMove = (e: PointerEvent) => {
      const r = wrap.current?.getBoundingClientRect()
      if (!r) return
      // normalised relative to the camera's own position on screen
      const cx = r.left + r.width * 0.5
      const cy = r.top + r.height * 0.42
      pointer.current.x = THREE.MathUtils.clamp(
        (e.clientX - cx) / (window.innerWidth * 0.5),
        -1.4,
        1.4,
      )
      pointer.current.y = THREE.MathUtils.clamp(
        (e.clientY - cy) / (window.innerHeight * 0.5),
        -1.4,
        1.4,
      )
      pointer.current.active = fine || e.pointerType === 'touch'
      pointer.current.lastMove = performance.now()
    }
    const onScroll = () => {
      scroll.current = Math.min(1, window.scrollY / Math.max(1, window.innerHeight))
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), {
      rootMargin: '100px',
    })
    if (wrap.current) io.observe(wrap.current)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onMove)
      window.removeEventListener('scroll', onScroll)
      io.disconnect()
    }
  }, [])

  return (
    <div ref={wrap} className={className} aria-hidden>
      <Canvas
        frameloop={visible ? 'always' : 'never'}
        dpr={[1, coarse ? 1.5 : 1.75]}
        camera={{ position: [0, 0.2, 9], fov: 30 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.05
          // give the first frames a moment to render before the poster fades away
          setTimeout(() => onReady?.(), 250)
        }}
      >
        <Framing />
        <CameraModel pointer={pointer} reduced={reduced} scroll={scroll} night={night} />
        <Environment resolution={256} frames={1}>
          <Lightformer
            form="rect"
            intensity={2.2}
            position={[0, 5, 2]}
            scale={[10, 2.5, 1]}
            rotation-x={Math.PI / 2}
          />
          <Lightformer
            form="rect"
            intensity={1.4}
            position={[-5, 1, 3]}
            scale={[3, 6, 1]}
            rotation-y={Math.PI / 2.5}
          />
          <Lightformer
            form="rect"
            intensity={1.2}
            position={[5, 0, 4]}
            scale={[3, 5, 1]}
            rotation-y={-Math.PI / 2.5}
          />
          <Lightformer
            form="ring"
            intensity={1.8}
            color="#c9b8ff"
            position={[1.5, 1, 6]}
            scale={1.4}
          />
          <Lightformer
            form="rect"
            intensity={0.6}
            color="#9fd8ff"
            position={[0, -4, 3]}
            scale={[8, 1.5, 1]}
            rotation-x={-Math.PI / 2}
          />
        </Environment>
      </Canvas>
    </div>
  )
}
