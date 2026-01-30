<template>
  <div class="common-result">
    <!-- Score Section (if single number) -->
    <div v-if="typeof resultScore === 'number'" class="score-section">
      <div class="score-title">测试得分</div>
      <div class="score-value">{{ resultScore }}</div>
      <div class="score-desc" v-if="interpretation && interpretation.description">
        {{ interpretation.description }}
      </div>
    </div>



    <!-- Detailed Interpretation -->
    <div class="detail-section" v-if="interpretation">
      <a-alert
        v-if="interpretation.description && typeof resultScore !== 'number'"
        message="结果说明"
        :description="interpretation.description"
        type="info"
        show-icon
        style="margin-bottom: 20px"
      />

      <div v-if="interpretation.symptom && interpretation.symptom.length" class="detail-block">
        <h4>特征表现</h4>
        <ul>
          <li v-for="(s, index) in interpretation.symptom" :key="index">{{ s }}</li>
        </ul>
      </div>

      <div v-if="interpretation.advice && interpretation.advice.length" class="detail-block">
        <h4>建议指导</h4>
        <ul>
          <li v-for="(a, index) in interpretation.advice" :key="index">{{ a }}</li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick, watch, onUnmounted } from 'vue';
import * as echarts from 'echarts';

const props = defineProps<{
  resultScore: any;
  interpretation: any;
  resultName?: string;
}>();

const chartRef = ref<HTMLElement | null>(null);
let myChart: echarts.ECharts | null = null;

// Generic category mapper if needed
const CATEGORY_MAP: Record<string, string> = {
  P: '精神质', E: '内外向', N: '神经质', L: '掩饰性', // EPQ
  A: '乐群性', B: '聪慧性', C: '稳定性', E_: '恃强性', F: '兴奋性', G: '有恒性', // 16PF
  H: '敢为性', I_: '敏感性', L_: '怀疑性', M: '幻想性', N_: '世故性', O: '忧虑性',
  Q1: '实验性', Q2: '独立性', Q3: '自律性', Q4: '紧张性'
};

const getCategoryName = (key: string) => {
  // Check interpretation for name
  if (props.interpretation && typeof props.interpretation === 'object') {
     if (props.interpretation[key] && props.interpretation[key].name) {
       return props.interpretation[key].name;
     }
  }
  // Check map
  if (CATEGORY_MAP[key]) return CATEGORY_MAP[key];
  if (CATEGORY_MAP[key + '_']) return CATEGORY_MAP[key + '_'];
  return key;
};

const initChart = () => {
  if (!chartRef.value) return;
  if (typeof props.resultScore !== 'object') return; // Don't show radar for single number score unless we fake it
  
  if (myChart) myChart.dispose();
  myChart = echarts.init(chartRef.value);

  const scores = props.resultScore;
  const keys = Object.keys(scores);
  
  // Determine Max
  let maxVal = 0;
  keys.forEach(k => { if(scores[k] > maxVal) maxVal = scores[k] });
  maxVal = Math.ceil(maxVal * 1.2) || 10;

  const indicators = keys.map(key => ({
    name: getCategoryName(key),
    max: maxVal
  }));
  const dataValues = keys.map(key => scores[key]);

  const option = {
    radar: {
      indicator: indicators,
      radius: '65%'
    },
    tooltip: { trigger: 'item' },
    series: [{
      type: 'radar',
      data: [{
        value: dataValues,
        name: props.resultName || '测试结果',
        areaStyle: { opacity: 0.2 },
        itemStyle: { color: '#722ed1' }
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
.common-result {
  padding: 20px;
}
.score-section {
  text-align: center;
  margin-bottom: 30px;
  background: #f0f2f5;
  padding: 30px;
  border-radius: 8px;
}
.score-value {
  font-size: 48px;
  font-weight: bold;
  color: #1890ff;
}
.charts-container {
  height: 350px;
  display: flex;
  justify-content: center;
}
.echarts-box {
  width: 100%;
  height: 100%;
}
.detail-block {
  margin-bottom: 20px;
}
.detail-block h4 {
  border-left: 4px solid #1890ff;
  padding-left: 10px;
  margin-bottom: 10px;
  font-weight: bold;
}
.detail-block ul {
  padding-left: 20px;
}
.detail-block li {
  margin-bottom: 8px;
  color: #666;
}
</style>
