<template>
  <div class="scl90-result">
    <!-- Overall Status Alert -->
    <a-alert
      v-if="hasPositiveSymptoms"
      message="您存在一些阳性症状"
      description="本测试仅适用于初步的症状筛选，存在一定的误差。如果您的测试结果中有某些因子为阳性，则需要选择对应症状的专用测试或去寻找心理医生进行进一步评估。"
      type="warning"
      show-icon
      class="status-alert"
    />
    <a-alert
      v-else
      message="您没有任何阳性症状"
      description="您的心理健康状况良好，继续保持。"
      type="success"
      show-icon
      class="status-alert"
    />

    <!-- Radar Chart -->
    <div class="charts-container">
      <div ref="chartRef" class="echarts-box"></div>
    </div>

    <a-divider>各个因子分</a-divider>
    
    <a-alert
      message="下面的各因子症状描述为普适性描述，并非针对您个人，其中可能存在您不具有的行为表现或症状。"
      type="info"
      show-icon
      style="margin-bottom: 20px"
    />

    <!-- Factor Details -->
    <a-collapse v-model:activeKey="activeKey" accordion>
      <a-collapse-panel v-for="key in factorKeys" :key="key" :header="getFactorHeader(key)">
         <template #extra>
            <a-tag :color="getFactorStatusColor(key)">{{ getFactorScore(key).toFixed(2) }}</a-tag>
         </template>
         <div class="factor-desc">
            {{ getFactorDesc(key) }}
         </div>
      </a-collapse-panel>
    </a-collapse>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, watch, onUnmounted } from 'vue';
import * as echarts from 'echarts';

const props = defineProps<{
  resultScore: any; // SCL-90 result object (total, positiveAmount, symptomsAverage) or raw factor totals
  interpretation: any; // SCL-90 interpretation (symptoms map)
  answers?: any[]; // Raw answers
  counts?: Record<string, number>; // Item counts per factor
}>();

const activeKey = ref<string[]>([]);
const chartRef = ref<HTMLElement | null>(null);
let myChart: echarts.ECharts | null = null;

// Normalize Result Data
const normalizedResult = computed(() => {
   // Case 1: Already processed
   if (props.resultScore && props.resultScore.symptomsAverage) {
      return props.resultScore;
   }
   
   // Case 2: Calculate from raw data
   const rawTotals = props.resultScore || {};
   const symptomsAverage: Record<string, number> = {};
   let total = 0;
   
   // Calculate Average per factor
   if (props.counts) {
      Object.keys(rawTotals).forEach(key => {
         const sum = rawTotals[key];
         const count = props.counts![key] || 1;
         symptomsAverage[key] = sum / count;
      });
   } else {
      // Fallback: Use raw totals as average (Incorrect but prevents crash) 
      // OR try to guess count if standard SCL90 (but factors vary)
      Object.assign(symptomsAverage, rawTotals);
   }
   
   // Calculate Total Score
   if (props.answers && props.answers.length > 0) {
      total = props.answers.reduce((acc, cur) => acc + (Number(cur) || 0), 0);
   } else {
      // Approximate total from factor sums (might miss 'Other' items)
      total = Object.values(rawTotals).reduce((acc: number, cur: any) => acc + Number(cur), 0);
   }
   
   // Calculate Positive Items (Score >= 2)
   // Assuming scale 1-5 where 2 is threshold, or 0-4 where 1 is threshold? 
   // Usually SCL-90 is 1-5. Threshold >= 2.
   let positiveAmount = 0;
   if (props.answers) {
      positiveAmount = props.answers.filter(a => Number(a) >= 2).length;
   }
   
   return {
      total,
      positiveAmount,
      symptomsAverage
   };
});

const factorKeys = computed(() => {
  const avg = normalizedResult.value.symptomsAverage;
  if (!avg) return [];
  return Object.keys(avg);
});

const hasPositiveSymptoms = computed(() => {
  const r = normalizedResult.value;
  if (!r) return false;
  // Criteria: Total > 160 OR Positive items > 43 OR Any factor average > 2
  const factorPositive = Object.values(r.symptomsAverage).some((v: any) => v > 2);
  return r.total >= 160 || r.positiveAmount > 43 || factorPositive;
});

const getFactorHeader = (key: string) => {
  const name = props.interpretation.symptoms[key]?.name || key;
  const val = getFactorScore(key);
  const status = val >= 2 ? ' (阳性)' : ' (阴性)'; 
  return name + status;
};

const getFactorScore = (key: string) => {
  return normalizedResult.value.symptomsAverage[key] || 0;
};

const getFactorStatusColor = (key: string) => {
  if (key === 'OTHER') return 'default';
  return getFactorScore(key) >= 2 ? 'red' : 'green';
};

const getFactorDesc = (key: string) => {
  return props.interpretation.symptoms[key]?.symptom || '暂无描述';
};

// Chart Logic
const initChart = () => {
  if (!chartRef.value || !normalizedResult.value) return;
  
  if (myChart) myChart.dispose();
  myChart = echarts.init(chartRef.value);

  const avgObj = normalizedResult.value.symptomsAverage;
  const keys = Object.keys(avgObj);
  if (keys.length === 0) return;
  
  const indicators = keys.map(key => ({
    name: props.interpretation.symptoms[key]?.name || key,
    max: 5 
  }));
  
  const dataValues = keys.map(key => avgObj[key]);

  const option = {
    radar: {
      indicator: indicators,
      radius: '65%',
      splitNumber: 5,
      axisName: { color: '#666', fontSize: 12 },
      splitArea: {
          areaStyle: {
              color: ['#f8f9fa', '#e9ecef', '#dee2e6', '#ced4da', '#adb5bd']
          }
      }
    },
    tooltip: { trigger: 'item' },
    series: [{
      type: 'radar',
      data: [{
        value: dataValues,
        name: '因子分',
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(255, 143, 31, 0.4)' }, 
            { offset: 1, color: 'rgba(255, 143, 31, 0.1)' }
          ])
        },
        itemStyle: { color: '#ff8f1f' },
        lineStyle: { color: '#ff8f1f' }
      }]
    }]
  };

  myChart.setOption(option);
};

const handleResize = () => {
  myChart?.resize();
};

onMounted(() => {
  nextTick(() => {
    initChart();
    window.addEventListener('resize', handleResize);
  });
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
  myChart?.dispose();
});

watch(() => props.resultScore, () => {
  nextTick(() => initChart());
}, { deep: true });
</script>

<style scoped>
.scl90-result {
  background: white;
  padding: 20px;
  border-radius: 8px;
}
.status-alert {
  margin-bottom: 30px;
}
.charts-container {
  display: flex; 
  justify-content: center;
  height: 350px;
  margin-bottom: 20px;
}
.echarts-box {
  width: 100%;
  height: 100%;
}
.factor-desc {
  color: #666;
  line-height: 1.6;
}
</style>
