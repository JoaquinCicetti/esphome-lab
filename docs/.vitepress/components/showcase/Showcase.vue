<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { withBase } from 'vitepress'
import schematicUrl from '../../../../devices/water-tank-filler/hardware/schematic.svg'
import perfboardUrl from '../../../../devices/water-tank-filler/hardware/perfboard-top.svg'
import type { LabelPosition, ShowcaseScene } from './scene'
import { STOPS } from './stops'

const canvas = ref<HTMLCanvasElement | null>(null)
const tabs = ref<HTMLElement | null>(null)
const index = ref(0)
const labels = shallowRef<Array<LabelPosition>>([])
const status = ref<'loading' | 'ready' | 'failed'>('loading')

const stop = computed(() => STOPS[index.value])
const showsSchematic = computed(() => stop.value.id === 'schematic')

let scene: ShowcaseScene | null = null
let isGone = false

function indexFromAddress() {
  const id = location.hash.slice(1)
  return Math.max(
    0,
    STOPS.findIndex((candidate) => candidate.id === id)
  )
}

function show(next: number) {
  index.value = next
  scene?.show(
    STOPS[next].id,
    STOPS[next].parts.map((part) => part.ref)
  )
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
  const strip = tabs.value
  const tab = strip?.children[next]
  if (strip && tab instanceof HTMLElement) {
    const left = tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2
    strip.scrollTo({ left, behavior: reducedMotion ? 'auto' : 'smooth' })
  }
}

function go(next: number) {
  if (next < 0 || next >= STOPS.length) {
    return
  }
  history.replaceState(history.state, '', `#${STOPS[next].id}`)
  show(next)
}

function onKey(event: KeyboardEvent) {
  const isTyping = event.target instanceof Element && event.target.closest('input, textarea, [role="dialog"], .VPLocalSearchBox')
  if (isTyping || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    return
  }
  if (event.key === 'ArrowRight') {
    go(index.value + 1)
  }
  if (event.key === 'ArrowLeft') {
    go(index.value - 1)
  }
}

function onHashChange() {
  show(indexFromAddress())
}

onMounted(async () => {
  window.addEventListener('keydown', onKey)
  window.addEventListener('hashchange', onHashChange)
  show(indexFromAddress())
  try {
    const { createShowcaseScene } = await import('./scene')
    if (!canvas.value) {
      return
    }
    const created = await createShowcaseScene({
      canvas: canvas.value,
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      onLabels: (next) => {
        labels.value = next
      },
    })
    if (isGone) {
      created.dispose()
      return
    }
    scene = created
    status.value = 'ready'
    show(index.value)
  } catch {
    status.value = 'failed'
  }
})

onBeforeUnmount(() => {
  isGone = true
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('hashchange', onHashChange)
  scene?.dispose()
})
</script>

<template>
  <div class="showcase">
    <div class="stage">
      <canvas
        v-show="status !== 'failed'"
        ref="canvas"
        :class="{ dimmed: showsSchematic }"
        role="img"
        :aria-label="`3D model of the water tank filler: ${stop.label}. Drag to rotate.`"
      />
      <template v-if="!showsSchematic">
        <span
          v-for="label in labels"
          :key="label.ref"
          class="label"
          aria-hidden="true"
          :style="{ left: `${label.x}px`, top: `${label.y - label.stem}px`, '--stem': `${label.stem}px` }"
        >
          {{ label.ref }}
        </span>
      </template>
      <p v-if="status === 'loading' && !showsSchematic" class="notice">Loading the 3D model</p>
      <img v-if="status === 'failed' && !showsSchematic" class="sheet" :src="perfboardUrl" alt="Perfboard layout, component side" />
      <img v-if="showsSchematic" class="sheet" :src="schematicUrl" alt="Water tank filler schematic" />
    </div>

    <section class="caption" aria-live="polite">
      <h1>{{ stop.title }}</h1>
      <p>{{ stop.text }}</p>
      <p v-if="status === 'failed' && !showsSchematic">This browser can't draw the 3D model, so here is the board layout instead.</p>
      <dl v-if="stop.parts.length > 0">
        <div v-for="part in stop.parts" :key="part.ref">
          <dt>
            <b>{{ part.ref }}</b> {{ part.name }}
          </dt>
          <dd>{{ part.role }}</dd>
        </div>
      </dl>
      <a :href="withBase('/devices/water-tank-filler.html')">Read the build guide</a>
    </section>

    <nav class="tour" aria-label="Showcase">
      <button type="button" class="step" :disabled="index === 0" @click="go(index - 1)">Previous</button>
      <div ref="tabs" class="stops">
        <button
          v-for="(item, position) in STOPS"
          :key="item.id"
          type="button"
          :aria-current="position === index ? 'step' : undefined"
          @click="go(position)"
        >
          {{ item.label }}
        </button>
      </div>
      <button type="button" class="step" :disabled="index === STOPS.length - 1" @click="go(index + 1)">Next</button>
    </nav>
  </div>
</template>

<style scoped>
.showcase {
  --mat: #1d5a57;
  --mat-deep: #123f3d;
  --chalk: #f4f1e6;
  --lid: #f0a23a;
  position: relative;
  height: calc(100dvh - var(--vp-nav-height));
  min-height: 34rem;
  overflow: hidden;
  background: var(--mat);
  color: var(--chalk);
}

.stage {
  position: absolute;
  inset: 0 0 4rem;
}

/* Quiets the mat's lines behind the text. */
.stage::after {
  position: absolute;
  inset: 0 auto 0 0;
  width: 34rem;
  background: linear-gradient(to right, var(--mat) 55%, transparent);
  content: '';
  opacity: 0.85;
  pointer-events: none;
}

canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: none;
}

canvas:active {
  cursor: grabbing;
}

canvas.dimmed {
  opacity: 0.25;
  pointer-events: none;
}

.label {
  position: absolute;
  z-index: 1;
  padding: 0.1rem 0.5rem;
  border-radius: 0.25rem;
  background: var(--chalk);
  color: var(--mat-deep);
  font-size: 0.8125rem;
  font-weight: 700;
  line-height: 1.4;
  pointer-events: none;
  transform: translate(-50%, -100%);
}

.label::after {
  position: absolute;
  top: 100%;
  left: 50%;
  width: 2px;
  height: var(--stem);
  margin-left: -1px;
  background: var(--chalk);
  content: '';
}

.notice {
  position: absolute;
  top: 50%;
  left: 50%;
}

.sheet {
  position: absolute;
  z-index: 1;
  top: 50%;
  right: 3rem;
  width: calc(100% - 30rem);
  max-height: calc(100% - 4rem);
  padding: 1rem;
  background: #fff;
  object-fit: contain;
  transform: translateY(-50%);
}

.caption {
  position: absolute;
  top: 3rem;
  left: 3rem;
  width: 21rem;
  pointer-events: none;
}

.caption h1 {
  margin-bottom: 1rem;
  font-size: 2.25rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.1;
  text-wrap: balance;
}

.caption p {
  margin-bottom: 1rem;
  line-height: 1.6;
}

.caption dl {
  margin-bottom: 1rem;
}

.caption dl > div {
  margin-bottom: 0.625rem;
  line-height: 1.4;
}

.caption dt b {
  color: var(--lid);
}

.caption dd {
  margin: 0;
  font-size: 0.875rem;
}

.caption a {
  color: var(--chalk);
  font-weight: 600;
  pointer-events: auto;
  text-decoration: underline;
  text-underline-offset: 0.25em;
}

.tour {
  position: absolute;
  inset: auto 0 0;
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  height: 4rem;
  background: var(--mat-deep);
}

.tour button {
  padding: 0 1.125rem;
  color: var(--chalk);
  font-size: 0.9375rem;
  font-weight: 500;
  white-space: nowrap;
}

.tour .step {
  font-weight: 700;
}

.tour button:disabled {
  cursor: default;
  opacity: 0.35;
}

.tour button:hover:not(:disabled) {
  background: var(--mat);
}

.tour button[aria-current] {
  box-shadow: inset 0 4px var(--lid);
  color: var(--lid);
}

.showcase :is(a, button):focus-visible {
  outline: 2px solid var(--lid);
  outline-offset: -4px;
}

.stops {
  position: relative;
  display: flex;
  overflow-x: auto;
  scrollbar-width: none;
}

@media (max-width: 899px) {
  .showcase {
    display: flex;
    flex-direction: column;
    height: auto;
    min-height: calc(100dvh - var(--vp-nav-height));
    overflow: visible;
  }

  .stage {
    position: relative;
    inset: auto;
    flex: none;
    height: 46dvh;
    overflow: hidden;
  }

  .stage::after {
    display: none;
  }

  .sheet {
    right: 1rem;
    width: calc(100% - 2rem);
    padding: 0.5rem;
  }

  .caption {
    position: static;
    flex: 1;
    width: auto;
    padding: 1.5rem;
    background: var(--mat);
  }

  .caption h1 {
    font-size: 1.75rem;
  }

  .tour {
    position: sticky;
    bottom: 0;
    inset-inline: auto;
    height: 3.5rem;
  }

  .tour button {
    padding: 0 0.875rem;
  }
}
</style>
