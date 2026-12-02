import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react'
import Matter from 'matter-js'
import { buildNotes } from './audio.js'

const { Engine, Bodies, Body, Composite, Events } = Matter

const MAX_BALLS = 140
const MIN_PLATFORM = 36
const MAX_PLATFORM = 520
const THICKNESS = 9
const MAX_SPEED = 15
const CAT = { wall: 0x0001, platform: 0x0002, ball: 0x0004 }

const hueFor = (idx, total) => 200 + (idx / Math.max(1, total - 1)) * 160 // blue -> pink -> orange

const Playground = forwardRef(function Playground({ settings, audio, onStats }, ref) {
  const canvasRef = useRef(null)
  const settingsRef = useRef(settings)
  const apiRef = useRef({})

  useEffect(() => {
    settingsRef.current = settings
    apiRef.current.applySettings?.()
  }, [settings])

  useImperativeHandle(ref, () => ({
    clear: () => apiRef.current.clear?.(),
    spawn: (n) => apiRef.current.spawnRandom?.(n),
    undo: () => apiRef.current.undo?.(),
  }))

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const engine = Engine.create({ gravity: { x: 0, y: 1, scale: 0.0012 } })
    const world = engine.world

    let W = 0
    let H = 0
    let dpr = 1
    let walls = []
    let notes = buildNotes(settingsRef.current.scale)
    let raf = 0
    let last = performance.now()
    let rainTimer = 0
    const platforms = [] // {body, a:{x,y}, b:{x,y}, idx, flash}
    const balls = [] // {body, hue, trail:[]}
    const particles = []
    const ripples = []
    let drag = null // {start, cur, pointerId}
    let hover = null
    let hitCount = 0

    const rand = (a, b) => a + Math.random() * (b - a)

    function makeWalls() {
      walls.forEach((w) => Composite.remove(world, w))
      const t = 80
      walls = [
        Bodies.rectangle(-t / 2, H / 2, t, H * 4, { isStatic: true, collisionFilter: { category: CAT.wall } }),
        Bodies.rectangle(W + t / 2, H / 2, t, H * 4, { isStatic: true, collisionFilter: { category: CAT.wall } }),
      ]
      Composite.add(world, walls)
    }

    function resize() {
      const r = canvas.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      W = r.width
      H = r.height
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.fillStyle = '#0b0b1a'
      ctx.fillRect(0, 0, W, H)
      makeWalls()
    }

    function noteIndexForLength(len) {
      const t = 1 - (Math.min(MAX_PLATFORM, Math.max(MIN_PLATFORM, len)) - MIN_PLATFORM) / (MAX_PLATFORM - MIN_PLATFORM)
      return Math.round(t * (notes.length - 1)) // short = high, long = low
    }

    function addPlatform(a, b) {
      const dx = b.x - a.x
      const dy = b.y - a.y
      const len = Math.hypot(dx, dy)
      if (len < MIN_PLATFORM) return false
      const body = Bodies.rectangle((a.x + b.x) / 2, (a.y + b.y) / 2, len, THICKNESS, {
        isStatic: true,
        angle: Math.atan2(dy, dx),
        restitution: settingsRef.current.bounce,
        friction: 0.02,
        chamfer: { radius: THICKNESS / 2 },
        collisionFilter: { category: CAT.platform },
      })
      body.plugin = { kind: 'platform' }
      const p = { body, a: { ...a }, b: { ...b }, len, idx: noteIndexForLength(len), flash: 0, lastHit: 0 }
      body.plugin.ref = p
      platforms.push(p)
      Composite.add(world, body)
      return true
    }

    function spawnBall(x, y, vx = 0, vy = 0) {
      if (balls.length >= MAX_BALLS) {
        const old = balls.shift()
        Composite.remove(world, old.body)
      }
      const r = rand(7, 11)
      const body = Bodies.circle(x, y, r, {
        restitution: settingsRef.current.bounce,
        friction: 0.005,
        frictionAir: 0.004,
        density: 0.0015,
        collisionFilter: { category: CAT.ball, mask: CAT.wall | CAT.platform },
      })
      body.plugin = { kind: 'ball' }
      Body.setVelocity(body, { x: vx, y: vy })
      const ball = { body, r, hue: rand(160, 340), trail: [] }
      body.plugin.ref = ball
      balls.push(ball)
      Composite.add(world, body)
    }

    function spawnRandom(n = 8) {
      for (let i = 0; i < n; i++) {
        setTimeout(() => spawnBall(rand(W * 0.15, W * 0.85), -20, rand(-1, 1), 0), i * 90)
      }
    }

    function clear() {
      platforms.splice(0).forEach((p) => Composite.remove(world, p.body))
      balls.splice(0).forEach((b) => Composite.remove(world, b.body))
      particles.length = 0
      ripples.length = 0
      ctx.fillStyle = '#0b0b1a'
      ctx.fillRect(0, 0, W, H)
      emitStats()
    }

    function undo() {
      const p = platforms.pop()
      if (p) Composite.remove(world, p.body)
      emitStats()
    }

    function removePlatformAt(x, y) {
      const hit = Matter.Query.point(
        platforms.map((p) => p.body),
        { x, y },
      )[0]
      if (hit) {
        const i = platforms.findIndex((p) => p.body === hit)
        if (i >= 0) {
          Composite.remove(world, hit)
          platforms.splice(i, 1)
          emitStats()
        }
        return true
      }
      return false
    }

    function emitStats() {
      onStats?.({ balls: balls.length, platforms: platforms.length, hits: hitCount })
    }

    function applySettings() {
      const s = settingsRef.current
      notes = buildNotes(s.scale)
      platforms.forEach((p) => {
        p.idx = noteIndexForLength(p.len)
        p.body.restitution = s.bounce
      })
      balls.forEach((b) => (b.body.restitution = s.bounce))
      engine.gravity.y = s.gravityFlip ? -1 : 1
    }

    // ---- collisions -> music ----
    Events.on(engine, 'collisionStart', (ev) => {
      const now = performance.now()
      for (const pair of ev.pairs) {
        const { bodyA, bodyB } = pair
        const kA = bodyA.plugin?.kind
        const kB = bodyB.plugin?.kind
        const plat = kA === 'platform' ? bodyA : kB === 'platform' ? bodyB : null
        const ball = kA === 'ball' ? bodyA : kB === 'ball' ? bodyB : null
        if (!ball) continue
        const speed = Math.hypot(ball.velocity.x, ball.velocity.y)
        if (!plat) continue
        const p = plat.plugin.ref
        if (speed < 1.2 || now - p.lastHit < 55) continue
        p.lastHit = now
        p.flash = 1
        hitCount++
        const vel = Math.min(1, speed / 14)
        audio.play(notes[Math.min(p.idx, notes.length - 1)], vel)
        const pt = pair.collision?.supports?.[0] ?? ball.position
        const hue = hueFor(p.idx, notes.length)
        ripples.push({ x: pt.x, y: pt.y, r: 4, life: 1, hue })
        const n = 4 + Math.floor(vel * 6)
        for (let i = 0; i < n; i++) {
          const ang = rand(0, Math.PI * 2)
          const sp = rand(0.6, 2.6) * (0.5 + vel)
          particles.push({ x: pt.x, y: pt.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 0.6, life: 1, hue })
        }
      }
    })

    // ---- pointer input ----
    const toLocal = (e) => {
      const r = canvas.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }

    function onDown(e) {
      e.preventDefault()
      audio.start()
      canvas.setPointerCapture(e.pointerId)
      const p = toLocal(e)
      if (settingsRef.current.tool === 'erase' || e.button === 2) {
        removePlatformAt(p.x, p.y)
        drag = { erase: true, pointerId: e.pointerId }
        return
      }
      drag = { start: p, cur: p, pointerId: e.pointerId }
    }
    function onMove(e) {
      const p = toLocal(e)
      hover = p
      if (!drag || drag.pointerId !== e.pointerId) return
      if (drag.erase) {
        removePlatformAt(p.x, p.y)
        return
      }
      let cur = p
      const dx = p.x - drag.start.x
      const dy = p.y - drag.start.y
      const len = Math.hypot(dx, dy)
      if (len > MAX_PLATFORM) cur = { x: drag.start.x + (dx / len) * MAX_PLATFORM, y: drag.start.y + (dy / len) * MAX_PLATFORM }
      drag.cur = cur
    }
    function onUp(e) {
      if (!drag || drag.pointerId !== e.pointerId) return
      const d = drag
      drag = null
      if (d.erase) return
      const len = Math.hypot(d.cur.x - d.start.x, d.cur.y - d.start.y)
      if (len < 14) {
        spawnBall(d.start.x, d.start.y, rand(-0.6, 0.6), 0)
      } else {
        addPlatform(d.start, d.cur)
      }
      emitStats()
    }
    function onLeave() {
      hover = null
    }

    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)
    canvas.addEventListener('pointerleave', onLeave)
    canvas.addEventListener('contextmenu', (e) => e.preventDefault())

    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    resize()

    // ---- render ----
    function drawPlatform(p, preview = false) {
      const hue = hueFor(p.idx, notes.length)
      ctx.save()
      ctx.lineCap = 'round'
      const a = p.a
      const b = p.b
      ctx.shadowColor = `hsla(${hue}, 100%, 65%, ${0.5 + p.flash * 0.5})`
      ctx.shadowBlur = 10 + p.flash * 24
      ctx.strokeStyle = `hsl(${hue}, 90%, ${60 + p.flash * 25}%)`
      ctx.globalAlpha = preview ? 0.55 : 1
      ctx.lineWidth = THICKNESS - 2 + p.flash * 3
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.stroke()
      ctx.restore()
    }

    function frame(now) {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(33, now - last)
      last = now
      const s = settingsRef.current

      if (!s.paused) {
        Engine.update(engine, dt)
        if (s.rain) {
          rainTimer -= dt
          if (rainTimer <= 0) {
            rainTimer = rand(220, 520)
            const fromBottom = s.gravityFlip
            spawnBall(rand(W * 0.1, W * 0.9), fromBottom ? H + 20 : -20, rand(-0.8, 0.8), 0)
          }
        }
      }

      // remove balls that left the screen
      for (let i = balls.length - 1; i >= 0; i--) {
        const y = balls[i].body.position.y
        if (y > H + 140 || y < -300) {
          Composite.remove(world, balls[i].body)
          balls.splice(i, 1)
        }
      }

      // fade previous frame for trails
      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = 'rgba(11, 11, 26, 0.22)'
      ctx.fillRect(0, 0, W, H)

      // soft grid
      ctx.save()
      ctx.globalAlpha = 0.04
      ctx.strokeStyle = '#8fa0ff'
      ctx.lineWidth = 1
      const g = 48
      ctx.beginPath()
      for (let x = 0; x < W; x += g) { ctx.moveTo(x, 0); ctx.lineTo(x, H) }
      for (let y = 0; y < H; y += g) { ctx.moveTo(0, y); ctx.lineTo(W, y) }
      ctx.stroke()
      ctx.restore()

      for (const p of platforms) {
        p.flash = Math.max(0, p.flash - dt / 260)
        drawPlatform(p)
      }

      if (drag && !drag.erase) {
        const len = Math.hypot(drag.cur.x - drag.start.x, drag.cur.y - drag.start.y)
        if (len >= 14) {
          const idx = noteIndexForLength(len)
          drawPlatform({ a: drag.start, b: drag.cur, idx, flash: 0 }, true)
        } else {
          ctx.save()
          ctx.strokeStyle = 'rgba(255,255,255,0.5)'
          ctx.setLineDash([4, 4])
          ctx.beginPath()
          ctx.arc(drag.start.x, drag.start.y, 10, 0, Math.PI * 2)
          ctx.stroke()
          ctx.restore()
        }
      }

      // ripples
      ctx.globalCompositeOperation = 'lighter'
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i]
        r.r += dt * 0.12
        r.life -= dt / 450
        if (r.life <= 0) { ripples.splice(i, 1); continue }
        ctx.strokeStyle = `hsla(${r.hue}, 100%, 70%, ${r.life * 0.7})`
        ctx.lineWidth = 2 * r.life
        ctx.beginPath()
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2)
        ctx.stroke()
      }

      // particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.x += p.vx * (dt / 16)
        p.y += p.vy * (dt / 16)
        p.vy += 0.04 * (dt / 16) * (s.gravityFlip ? -1 : 1)
        p.life -= dt / 600
        if (p.life <= 0) { particles.splice(i, 1); continue }
        ctx.fillStyle = `hsla(${p.hue}, 100%, 70%, ${p.life})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, 2 * p.life + 0.5, 0, Math.PI * 2)
        ctx.fill()
      }

      // balls
      for (const b of balls) {
        const { x, y } = b.body.position
        b.trail.push({ x, y })
        if (b.trail.length > 10) b.trail.shift()
        for (let i = 0; i < b.trail.length; i++) {
          const t = b.trail[i]
          const k = i / b.trail.length
          ctx.fillStyle = `hsla(${b.hue}, 100%, 65%, ${k * 0.25})`
          ctx.beginPath()
          ctx.arc(t.x, t.y, b.r * k, 0, Math.PI * 2)
          ctx.fill()
        }
        const grad = ctx.createRadialGradient(x - b.r * 0.3, y - b.r * 0.3, 1, x, y, b.r * 1.8)
        grad.addColorStop(0, `hsla(${b.hue}, 100%, 92%, 1)`)
        grad.addColorStop(0.45, `hsla(${b.hue}, 100%, 65%, 0.95)`)
        grad.addColorStop(1, `hsla(${b.hue}, 100%, 55%, 0)`)
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(x, y, b.r * 1.8, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalCompositeOperation = 'source-over'

      // erase cursor
      if (s.tool === 'erase' && hover) {
        ctx.strokeStyle = 'rgba(255,120,140,0.8)'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(hover.x, hover.y, 12, 0, Math.PI * 2)
        ctx.stroke()
      }

      if (Math.floor(now / 250) !== Math.floor((now - dt) / 250)) emitStats()
    }

    Events.on(engine, 'beforeUpdate', () => {
      for (const b of balls) {
        const v = b.body.velocity
        const sp = Math.hypot(v.x, v.y)
        if (sp > MAX_SPEED) Body.setVelocity(b.body, { x: (v.x / sp) * MAX_SPEED, y: (v.y / sp) * MAX_SPEED })
      }
    })

    apiRef.current = { clear, undo, spawnRandom, applySettings }
    applySettings()
    raf = requestAnimationFrame(frame)

    // a little starter composition so the first impression isn't an empty void
    const starter = () => {
      if (W < 10) return
      const cx = W / 2
      const y0 = H * 0.3
      const s = Math.min(1, W / 700)
      addPlatform({ x: cx - 200 * s, y: y0 }, { x: cx - 60 * s, y: y0 + 50 * s })
      addPlatform({ x: cx + 40 * s, y: y0 + 120 * s }, { x: cx + 220 * s, y: y0 + 60 * s })
      addPlatform({ x: cx - 220 * s, y: y0 + 230 * s }, { x: cx - 40 * s, y: y0 + 290 * s })
      addPlatform({ x: cx + 20 * s, y: y0 + 340 * s }, { x: cx + 110 * s, y: y0 + 320 * s })
      emitStats()
    }
    starter()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('pointerleave', onLeave)
      Events.off(engine)
      Composite.clear(world, false)
      Engine.clear(engine)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <canvas ref={canvasRef} className="stage" />
})

export default Playground
