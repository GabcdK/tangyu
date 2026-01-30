<template>
  <div class="holland-result">
    <div class="result-analysis">
      <div class="main-code" v-if="hollandCode">
        <div class="code-label">职业兴趣代码：<span class="highlight-code">{{ hollandCode }}</span></div>
        <div class="code-desc" v-if="careerInfo">
          <div class="info-title">【推荐职业】</div>
          <div class="info-content">{{ careerInfo }}</div>
        </div>
        <div class="code-desc" v-else>
          <!-- Fallback if no specific code match found, rely on single dimension interpretation -->
          <div class="info-content">
            您的得分组合较为独特，未匹配到特定的标准职业代码。建议重点参考下方您的 **主要兴趣类型** 及对应的 **职业特征** 进行规划。
          </div>
        </div>
      </div>

      <div class="charts-container">
        <div ref="chartRef" class="echarts-box"></div>
      </div>

      <!-- Top Dimension Details -->
      <div class="dimension-details" v-if="topDimensions.length">
        <div class="info-title" style="margin-top: 20px">职业兴趣解读（Top 3）</div>
        <div v-for="dim in topDimensions" :key="dim.key" class="dim-card">
          <div class="dim-header" :style="{ color: getCategoryColor(dim.key) }">
            {{ getCategoryName(dim.key) }} ({{ dim.key }}) - {{ dim.score }}分
          </div>
          <div class="dim-body" v-if="dim.trait">
            <div class="trait-block"><strong>【人格特征】</strong> {{ dim.trait }}</div>
            <div class="trait-block"><strong>【职业特征】</strong> {{ dim.job }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, watch, onUnmounted } from 'vue';
import * as echarts from 'echarts';

const props = defineProps<{
  resultScore: Record<string, number>;
  interpretation: any;
}>();

const chartRef = ref<HTMLElement | null>(null);
let myChart: echarts.ECharts | null = null;

// Holland specific mapping if needed fallback
const CATEGORY_MAP: Record<string, string> = {
  R: '现实型', 
  I: '研究型', 
  A: '艺术型', 
  S: '社会型', 
  E: '企业型', 
  C: '常规型'
};

const getCategoryName = (key: string) => {
  if (props.interpretation && props.interpretation.capacity_category_interpretations) {
    const found = props.interpretation.capacity_category_interpretations.find(
      (item: any) => item.capacity_category === key
    );
    if (found && found.name) return found.name;
  }
  return CATEGORY_MAP[key] || key;
};

const getCategoryColor = (key: string) => {
  const colors = ['#ff4d4f', '#40a9ff', '#73d13d', '#ffc53d', '#9254de', '#f759ab', '#fa8c16', '#13c2c2'];
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = key.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % colors.length;
  return colors[index];
};

const maxInterestCode = computed(() => {
  const scores = props.resultScore;
  if (!scores) return '';
  const sorted = Object.keys(scores).sort((a, b) => scores[b] - scores[a]);
  return sorted.slice(0, 3).join('');
});

const hollandCode = computed(() => maxInterestCode.value);

const careerInfo = computed(() => {
  if (!props.interpretation || !props.interpretation.career_information) return null;
  const scores = props.resultScore;
  const sortedKeys = Object.keys(scores).sort((a, b) => scores[b] - scores[a]);
  
  if (sortedKeys.length < 3) return null;

  // Strategy 1: Exact Match of Top 3
  const code3 = sortedKeys.slice(0, 3).join('');
  let match = props.interpretation.career_information.find((c: any) => c.code === code3);
  if (match) return match.information;

  // Strategy 2: Permutations of Top 3 (fallback to Top 2 prefix)
  const code2 = sortedKeys.slice(0, 2).join('');
  match = props.interpretation.career_information.find((c: any) => c.code.startsWith(code2) && c.code.length === 3);
  if (match) return match.information;

  // Strategy 3: Just the Top 1
  const code1 = sortedKeys[0];
  match = props.interpretation.career_information.find((c: any) => c.code.startsWith(code1));
  if (match) return match.information;
  
  return null;
});

const topDimensions = computed(() => {
  const scores = props.resultScore;
  if (!scores) return [];
  const sortedKeys = Object.keys(scores).sort((a, b) => scores[b] - scores[a]).slice(0, 3);
  
  return sortedKeys.map(key => {
    let trait = '';
    let job = '';
    
    if (props.interpretation && props.interpretation.capacity_category_interpretations) {
      const dimInfo = props.interpretation.capacity_category_interpretations.find((d: any) => d.capacity_category === key);
      if (dimInfo) {
        trait = dimInfo.personality_trait;
        job = dimInfo.occupational_stigma;
      }
    }
    
    return {
      key,
      score: scores[key],
      trait,
      job
    };
  });
});

const initChart = () => {
  if (!chartRef.value) return;
  
  if (myChart) myChart.dispose();
  myChart = echarts.init(chartRef.value);

  const scores = props.resultScore;
  
  let indicators: any[] = [];
  let dataValues: number[] = [];
  
  // Specific order for Holland to ensure Hexagon shape matches theory (R-I-A-S-E-C usually)
  // Check if interpretation provides order, otherwise default to RIASEC
  let orderedKeys = ['R', 'I', 'A', 'S', 'E', 'C'];
  
  if (props.interpretation && props.interpretation.capacity_category_interpretations) {
     orderedKeys = props.interpretation.capacity_category_interpretations.map((i:any) => i.capacity_category);
  }
  
  // Max value logic
  let maxVal = 50;
  const maxScore = Math.max(...Object.values(scores));
  if (maxScore > 50) maxVal = Math.ceil(maxScore * 1.1);
  
  indicators = orderedKeys.map(key => ({
    name: getCategoryName(key),
    max: maxVal
  }));
  
  dataValues = orderedKeys.map(key => scores[key] || 0);

  const option = {
    radar: {
      indicator: indicators,
      radius: '65%',
      splitNumber: 5,
      axisName: {
        color: '#666',
        fontSize: 14,
        fontWeight: 'bold'
      },
      splitArea: {
        areaStyle: {
          color: ['#f8f9fa', '#e9ecef', '#dee2e6', '#ced4da', '#adb5bd'],
          shadowColor: 'rgba(0, 0, 0, 0.1)',
          shadowBlur: 10
        }
      }
    },
    tooltip: { trigger: 'item' },
    series: [
      {
        type: 'radar',
        data: [
          {
            value: dataValues,
            name: '职业兴趣',
            symbol: 'circle',
            symbolSize: 6,
            lineStyle: { width: 3, color: '#1890ff' },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: 'rgba(24, 144, 255, 0.4)' },
                { offset: 1, color: 'rgba(24, 144, 255, 0.1)' }
              ])
            },
            itemStyle: { color: '#1890ff' }
          }
        ]
      }
    ]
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
.holland-result {
  background: white;
  padding: 30px;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.05);
  margin-bottom: 30px;
}
.charts-container {
  margin: 20px 0;
  display: flex;
  justify-content: center;
}
.echarts-box {
  width: 100%;
  height: 400px;
}
.result-analysis {
  margin-top: 10px;
}
.main-code {
  margin-bottom: 30px;
  text-align: center;
}
.code-label {
  font-size: 18px;
  font-weight: bold;
  margin-bottom: 10px;
}
.highlight-code {
  color: #1890ff;
  font-size: 24px;
  margin-left: 10px;
}
.code-desc {
  background: #f9f9f9;
  padding: 15px;
  border-radius: 8px;
  text-align: left;
}
.info-title {
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 8px;
  color: #333;
  border-left: 4px solid #1890ff;
  padding-left: 10px;
}
.dim-card {
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.02);
}
.dim-header {
  font-size: 18px;
  font-weight: bold;
  margin-bottom: 12px;
  border-bottom: 1px dashed #eee;
  padding-bottom: 8px;
}
.trait-block {
  margin-bottom: 10px;
  line-height: 1.6;
  color: #666;
}
.trait-block strong {
  color: #333;
}
</style>
