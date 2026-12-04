'use client'
import { Environment, Lightformer } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useMediaQuery } from '@/lib/useMediaQuery'

type Pointer = { x: number; y: number; active: boolean; lastMove: number }

/** Revolve an (r, z) profile around the camera axis (+Z). */
function lathe(points: [number, number][], segments = 72) {
  const g = new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
  )
  g.rotateX(Math.PI / 2)
  return g
}

/** Revolve an (r, y) profile around the vertical axis (mount parts). */
function latheY(points: [number, number][], segments = 64) {
  return new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
  )
}

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r)
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  return s
}

/** All geometry of a modern outdoor bullet camera, built once. */
function useGeometry() {
  return useMemo(() => {
    // housing: rounded rear cap, a seam groove, straight barrel, chamfered front
    const body = lathe([
      [0, -1.3],
      [0.2, -1.292],
      [0.35, -1.262],
      [0.46, -1.21],
      [0.54, -1.14],
      [0.585, -1.06],
      [0.6, -0.98],
      [0.6, -0.935],
      [0.584, -0.928],
      [0.584, -0.906],
      [0.6, -0.9],
      [0.6, 1.02],
      [0.596, 1.06],
      [0.584, 1.09],
      [0.56, 1.108],
      [0.5, 1.115],
      [0, 1.115],
    ])
    // dark front bezel with a soft rounded lip
    const bezel = lathe([
      [0.548, 1.1],
      [0.556, 1.13],
      [0.548, 1.158],
      [0.522, 1.172],
      [0.496, 1.168],
      [0.488, 1.15],
    ])
    // lens barrel and its glass
    const barrel = lathe(
      [
        [0.262, 1.148],
        [0.268, 1.178],
        [0.258, 1.196],
        [0.214, 1.202],
        [0.2, 1.19],
        [0.196, 1.16],
      ],
      56,
    )
    // sunshield: a curved shell with real thickness, open at the bottom, overhanging the front
    const sector = new THREE.Shape()
    const a0 = THREE.MathUtils.degToRad(-14)
    const a1 = THREE.MathUtils.degToRad(194)
    sector.absarc(0, 0, 0.668, a0, a1, false)
    sector.absarc(0, 0, 0.628, a1, a0, true)
    const shield = new THREE.ExtrudeGeometry(sector, {
      depth: 2.42,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.014,
      bevelSegments: 4,
      curveSegments: 64,
    })
    // saddle that joins the shield to the ball joint
    const saddle = latheY([
      [0, 0.64],
      [0.27, 0.64],
      [0.275, 0.665],
      [0.24, 0.7],
      [0.175, 0.74],
      [0.152, 0.8],
      [0.15, 1.0],
      [0, 1.0],
    ])
    // ceiling plate and stem
    const plate = latheY([
      [0, 2.04],
      [0.86, 2.04],
      [0.93, 2.06],
      [0.955, 2.1],
      [0.955, 2.16],
      [0.92, 2.2],
      [0, 2.2],
    ])
    const stem = latheY([
      [0.125, 0.2],
      [0.135, 0.3],
      [0.14, 1.66],
      [0.16, 1.8],
      [0.24, 1.94],
      [0.3, 2.04],
    ])
    const irPanel = new THREE.ShapeGeometry(roundedRect(0.15, 0.3, 0.05), 6)
    return { body, bezel, barrel, shield, saddle, plate, stem, irPanel }
  }, [])
}

/** Small logo decal for the side of the sunshield. */
function useDecal() {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 96
    const g = c.getContext('2d')!
    g.clearRect(0, 0, c.width, c.height)
    g.fillStyle = '#7d8793'
    g.font = '600 60px system-ui, -apple-system, "Segoe UI", sans-serif'
    g.textBaseline = 'middle'
    g.fillText('Smart KG', 8, 50)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    return t
  }, [])
}

/** Soft round glow used for the IR halo around the illuminators at night. */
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

const IR_X = 0.345
const IR_LEDS: [number, number][] = [-0.09, 0, 0.09].flatMap((y) => [
  [-0.036, y] as [number, number],
  [0.036, y] as [number, number],
])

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
  const halos = useRef<THREE.Group>(null)
  const nightMix = useRef(0)
  const switchedAt = useRef(-10)
  const wasNight = useRef(night)
  const glow = useGlowTexture()
  const decal = useDecal()
  const lensRing = useRef<THREE.Mesh>(null)
  const firstLed = useRef<THREE.Mesh>(null)
  const geo = useGeometry()
  const start = useRef<number | null>(null)
  const yaw = useRef(-0.35)
  const pitch = useRef(0.12)

  const mats = useMemo(
    () => ({
      housing: new THREE.MeshPhysicalMaterial({
        color: '#f1f3f5',
        roughness: 0.36,
        metalness: 0,
        clearcoat: 0.55,
        clearcoatRoughness: 0.22,
      }),
      graphite: new THREE.MeshPhysicalMaterial({
        color: '#232a33',
        roughness: 0.34,
        metalness: 0.25,
        clearcoat: 0.4,
      }),
      glass: new THREE.MeshPhysicalMaterial({
        color: '#05080d',
        roughness: 0.04,
        metalness: 0.15,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        envMapIntensity: 1.6,
      }),
      metal: new THREE.MeshStandardMaterial({ color: '#30363f', roughness: 0.26, metalness: 0.85 }),
      ring: new THREE.MeshStandardMaterial({ color: '#59616d', roughness: 0.3, metalness: 0.8 }),
      lens: new THREE.MeshPhysicalMaterial({
        color: '#0b1226',
        roughness: 0.02,
        metalness: 0.3,
        clearcoat: 1,
        iridescence: 1,
        iridescenceIOR: 1.7,
        iridescenceThicknessRange: [180, 720],
      }),
      pupil: new THREE.MeshStandardMaterial({ color: '#020306', roughness: 0.6 }),
      panel: new THREE.MeshPhysicalMaterial({
        color: '#1a0c10',
        roughness: 0.12,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
      }),
      led: new THREE.MeshStandardMaterial({
        color: '#1c0a0d',
        emissive: '#c8121c',
        emissiveIntensity: 0.1,
        roughness: 0.22,
      }),
      sensor: new THREE.MeshStandardMaterial({ color: '#3a4250', roughness: 0.3 }),
      decal: new THREE.MeshStandardMaterial({
        map: decal,
        transparent: true,
        roughness: 0.5,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    }),
    [decal],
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
    if (ambient.current) ambient.current.intensity = THREE.MathUtils.lerp(0.3, 0.08, n) * click
    if (key.current) key.current.intensity = THREE.MathUtils.lerp(1.5, 0.35, n) * click
    if (fill.current) fill.current.intensity = THREE.MathUtils.lerp(0.4, 0.05, n)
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
      since < 1.4 ? (Math.sin(since * 38) > 0.2 ? 2.2 : 0.04) : 0.1 + Math.sin(t * 2) * 0.03
    // all LEDs share one material, so updating it through the first LED lights them all
    const ledMat = firstLed.current?.material as THREE.MeshStandardMaterial | undefined
    const nightGlow = 2.8 + Math.sin(t * 3.1) * 0.25
    if (ledMat)
      ledMat.emissiveIntensity = THREE.MathUtils.lerp(reduced ? 0.1 : flicker, nightGlow, n)
    if (halos.current) {
      halos.current.visible = n > 0.01
      for (const s of halos.current.children)
        ((s as THREE.Sprite).material as THREE.SpriteMaterial).opacity =
          n * (0.8 + Math.sin(t * 3.1) * 0.08)
    }
    if (lensRing.current) lensRing.current.rotation.z = Math.sin(t * 0.6) * 0.4
  })

  return (
    <group ref={root}>
      <ambientLight ref={ambient} intensity={0.3} />
      <directionalLight ref={key} position={[4, 6, 6]} intensity={1.5} />
      <directionalLight ref={fill} position={[-6, -2, 3]} intensity={0.4} color="#cfd8e6" />
      {/* cool moonlight rim that outlines the white housing against the night background */}
      <directionalLight ref={rim} position={[-5, 4, -4]} intensity={0} color="#8fb4ff" />
      <group position={[0.15, 0.45, 0]} scale={1.08}>
        {/* ceiling mount: plate, stem and the ball joint with its locking ring */}
        <group position={[0, 1.12, 0]}>
          <mesh geometry={geo.plate} material={mats.housing} />
          <mesh geometry={geo.stem} material={mats.housing} />
          <mesh material={mats.housing}>
            <sphereGeometry args={[0.3, 48, 32]} />
          </mesh>
          <mesh material={mats.housing} position={[0, 0.17, 0]} rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.235, 0.05, 20, 64]} />
          </mesh>
        </group>

        <group ref={head} position={[0, 1.12, 0]} rotation-order="YXZ">
          <group position={[0, -1.0, 0.2]}>
            <mesh geometry={geo.saddle} material={mats.housing} position={[0, 0, -0.12]} />
            <mesh geometry={geo.body} material={mats.housing} />
            <mesh geometry={geo.shield} material={mats.housing} position={[0, 0, -0.94]} />
            {/* logo on both sides of the shield */}
            <mesh material={mats.decal} position={[0.689, 0.02, 0.15]} rotation-y={Math.PI / 2}>
              <planeGeometry args={[0.6, 0.1125]} />
            </mesh>
            <mesh material={mats.decal} position={[-0.689, 0.02, 0.15]} rotation-y={-Math.PI / 2}>
              <planeGeometry args={[0.6, 0.1125]} />
            </mesh>

            {/* front: bezel, black glass, lens, IR illuminators, light sensor */}
            <mesh geometry={geo.bezel} material={mats.graphite} />
            <mesh material={mats.glass} position={[0, 0, 1.15]}>
              <circleGeometry args={[0.495, 72]} />
            </mesh>
            <mesh geometry={geo.barrel} material={mats.metal} />
            <mesh material={mats.pupil} position={[0, 0, 1.152]}>
              <circleGeometry args={[0.2, 48]} />
            </mesh>
            <mesh ref={lensRing} material={mats.ring} position={[0, 0, 1.2]}>
              <ringGeometry args={[0.212, 0.232, 48, 1, 0, Math.PI * 1.7]} />
            </mesh>
            <mesh material={mats.lens} position={[0, 0, 1.155]} scale={[1, 1, 0.5]}>
              <sphereGeometry args={[0.17, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
            </mesh>
            <mesh material={mats.sensor} position={[0, 0.37, 1.153]}>
              <circleGeometry args={[0.02, 20]} />
            </mesh>
            {[-IR_X, IR_X].map((x, side) => (
              <group key={side} position={[x, 0, 1.152]}>
                <mesh geometry={geo.irPanel} material={mats.panel} />
                {IR_LEDS.map(([lx, ly], i) => (
                  <mesh
                    key={i}
                    ref={side === 0 && i === 0 ? firstLed : undefined}
                    material={mats.led}
                    position={[lx, ly, 0.002]}
                    scale={[1, 1, 0.55]}
                  >
                    <sphereGeometry args={[0.024, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
                  </mesh>
                ))}
              </group>
            ))}
            {/* IR halos, visible at night */}
            <group ref={halos} visible={false}>
              {[-IR_X, IR_X].map((x) => (
                <sprite key={x} position={[x, 0, 1.3]} scale={[1.7, 1.7, 1]}>
                  <spriteMaterial
                    map={glow}
                    transparent
                    opacity={0}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                    toneMapped={false}
                  />
                </sprite>
              ))}
            </group>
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
    camera.position.set(0, wide ? 1.15 : 0.5, 9)
    camera.lookAt(0, wide ? 1.15 : 0.42, 0)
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
        camera={{ position: [0, 0.5, 9], fov: 27 }}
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
          {/* soft window behind the viewer: gives the black front glass its reflection */}
          <Lightformer
            form="rect"
            intensity={0.9}
            position={[-2.5, 2.5, 8]}
            scale={[5, 1.6, 1]}
            rotation-y={Math.PI}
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
