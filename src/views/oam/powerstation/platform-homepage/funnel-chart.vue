<script lang="ts" setup>
import { computed } from 'vue';

const props = defineProps<{
  items: Array<{
    color: string;
    name: string;
    proportion: number;
    value: number;
  }>;
}>();

const CENTER_X = 62;
const TOP_Y = 14;
const ROW_HEIGHT = 22;
const TOP_HALF_WIDTH = 50;
const BOTTOM_HALF_WIDTH = 18;

const segments = computed(() => {
  const items = props.items ?? [];
  return items.map((item, index) => {
    const y0 = TOP_Y + index * ROW_HEIGHT;
    const y1 = y0 + ROW_HEIGHT;
    const w0 =
      TOP_HALF_WIDTH -
      ((TOP_HALF_WIDTH - BOTTOM_HALF_WIDTH) * index) / items.length;
    const w1 =
      TOP_HALF_WIDTH -
      ((TOP_HALF_WIDTH - BOTTOM_HALF_WIDTH) * (index + 1)) / items.length;
    return {
      ...item,
      centerY: y0 + ROW_HEIGHT / 2,
      label: `${'-'.repeat(index + 1)}${item.name} ${item.value}串`,
      path: `M ${CENTER_X - w0} ${y0} L ${CENTER_X + w0} ${y0} L ${CENTER_X + w1} ${y1} L ${CENTER_X - w1} ${y1} Z`,
      percent: `${Math.round(item.proportion * 10) / 10}%`,
      y0,
    };
  });
});

function shade(color: string, amount: number) {
  const value = color.replace('#', '');
  const red = Math.max(0, Number.parseInt(value.slice(0, 2), 16) - amount);
  const green = Math.max(0, Number.parseInt(value.slice(2, 4), 16) - amount);
  const blue = Math.max(0, Number.parseInt(value.slice(4, 6), 16) - amount);
  return `rgb(${red}, ${green}, ${blue})`;
}
</script>

<template>
  <svg
    class="funnel-cone"
    viewBox="0 0 230 140"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <linearGradient
        v-for="(segment, index) in segments"
        :id="`funnel-gradient-${index}`"
        :key="`gradient-${index}`"
        x1="0"
        x2="1"
        y1="0"
        y2="0"
      >
        <stop offset="0%" :stop-color="shade(segment.color, 18)" />
        <stop offset="55%" :stop-color="segment.color" />
        <stop offset="100%" :stop-color="shade(segment.color, 28)" />
      </linearGradient>
      <linearGradient id="funnel-top" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0%" stop-color="#7ce0c0" />
        <stop offset="55%" stop-color="#60D8AA" />
        <stop offset="100%" stop-color="#43c69a" />
      </linearGradient>
    </defs>

    <g transform="translate(0, 8)">
    <ellipse
      :cx="CENTER_X"
      :cy="TOP_Y"
      :rx="TOP_HALF_WIDTH"
      :ry="8"
      fill="url(#funnel-top)"
    />

    <g v-for="(segment, index) in segments" :key="segment.name">
      <path
        :d="segment.path"
        :fill="`url(#funnel-gradient-${index})`"
      />
      <path
        :d="`M ${CENTER_X + TOP_HALF_WIDTH - 8} ${segment.y0} L ${CENTER_X + TOP_HALF_WIDTH} ${segment.y0} L ${CENTER_X + TOP_HALF_WIDTH - 29} ${segment.y0 + ROW_HEIGHT} L ${CENTER_X + TOP_HALF_WIDTH - 37} ${segment.y0 + ROW_HEIGHT} Z`"
        fill="#ffffff"
        opacity="0.13"
      />
      <text
        :x="CENTER_X"
        :y="segment.centerY + 3"
        class="segment-percent"
        text-anchor="middle"
      >
        {{ segment.percent }}
      </text>
      <text
        :x="CENTER_X + TOP_HALF_WIDTH + 14"
        :y="segment.centerY + 3"
        class="segment-label"
      >
        {{ segment.label }}
      </text>
    </g>
    </g>
  </svg>
</template>

<style scoped>
.funnel-cone {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.segment-percent {
  font-size: 11px;
  font-weight: 600;
  fill: #ffffff;
}

.segment-label {
  font-size: 11px;
  fill: #424242;
}
</style>
