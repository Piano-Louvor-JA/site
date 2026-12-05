<script setup lang="ts">
  import type { ApexOptions } from 'apexcharts'

  interface ChartProps {
    type: 'area' | 'bar' | 'donut' | 'line'
    series: Array<{ name?: string; data: number[] }>
    categories: string[]
    height?: number
    colors?: string[]
  }

  const props = withDefaults(defineProps<ChartProps>(), {
    height: 280,
    colors: () => ['#e0895a'],
  })

  const isLine = computed(() => props.type === 'line' || props.type === 'area')

  // Cores do chart derivadas dos tokens do tema (Ethereal/Luminous) —
  // sem hex hardcoded: acompanham o dark/light toggle do site.
  const { theme } = useTheme()
  const palette = computed(() =>
    theme.value === 'light'
      ? {
          fore: '#43474e',
          label: '#5f6670',
          grid: '#dfe3eb',
          axis: '#dfe3eb',
          tooltip: 'light' as const,
        }
      : {
          fore: '#bfc7d4',
          label: '#bfc7d4',
          grid: '#353534',
          axis: '#353534',
          tooltip: 'dark' as const,
        },
  )

  const chartOptions = computed<ApexOptions>(() => ({
    chart: {
      background: 'transparent',
      foreColor: palette.value.fore,
      toolbar: { show: false },
      fontFamily: 'system-ui, -apple-system, sans-serif',
      animations: { enabled: true, speed: 350 },
    },
    theme: { mode: 'dark' },
    colors: props.colors,
    grid: {
      borderColor: palette.value.grid,
      strokeDashArray: 3,
      padding: { left: 10, right: 10 },
    },
    xaxis: {
      categories: props.categories,
      labels: {
        style: { colors: palette.value.label, fontSize: '11px' },
        rotate: 0,
        hideOverlappingLabels: true,
      },
      axisBorder: { show: true, color: palette.value.axis },
      axisTicks: { show: true, color: palette.value.axis },
    },
    yaxis: {
      labels: { style: { colors: palette.value.label, fontSize: '11px' } },
      tickAmount: 5,
      axisBorder: { show: true, color: palette.value.axis },
      axisTicks: { show: true, color: palette.value.axis },
    },
    tooltip: { theme: palette.value.tooltip },
    dataLabels: { enabled: false },
    stroke: {
      curve: 'smooth',
      width: isLine.value ? 2 : 0,
    },
    fill:
      props.type === 'area'
        ? {
            type: 'gradient',
            gradient: { shadeIntensity: 1, opacityFrom: 0.35, opacityTo: 0.05, stops: [0, 100] },
          }
        : { opacity: 0.85 },
    markers: isLine.value
      ? { size: 4, colors: props.colors, strokeWidth: 0, hover: { size: 6 } }
      : { size: 0 },
    legend: {
      position: 'top',
      horizontalAlign: 'right',
      labels: { colors: palette.value.fore },
    },
    plotOptions: props.type === 'bar' ? { bar: { borderRadius: 6, columnWidth: '50%' } } : {},
    responsive: [
      {
        breakpoint: 640,
        options: { xaxis: { labels: { style: { fontSize: '10px' }, rotate: -45 } } },
      },
    ],
  }))
</script>

<template>
  <div class="chart-wrapper">
    <ClientOnly>
      <apexchart
        :key="categories.length"
        :type="type"
        :series="series"
        :options="chartOptions"
        :height="height"
      />
      <template #fallback>
        <div class="chart-fallback" :style="{ height: `${height}px` }">
          <i class="ti ti-chart-bar" />
          <span>Carregando grafico...</span>
        </div>
      </template>
    </ClientOnly>
  </div>
</template>

<style scoped>
  .chart-wrapper {
    width: 100%;
  }

  .chart-fallback {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    color: var(--site-text-secondary);
    font-size: 0.875rem;
  }

  .chart-fallback i {
    font-size: 2rem;
  }
</style>
