<template>
  <div class="neopir-result">
    <div class="radar-container">
      <div ref="chartRef" class="echarts-box"></div>
    </div>

    <div class="notice-bar">
      <info-circle-outlined />
      <span style="margin-left: 8px">不同的颜色不代表好坏程度，只是为了告诉您您的得分倾向于哪一侧。</span>
    </div>

    <div v-for="dim in dimensions" :key="dim.dimension" class="dim-card">
      <div class="dim-header">
        <span class="dim-title">{{ dim.name }} ({{ dim.dimension }})</span>
        <a-button size="small" @click="openSubDimensions(dim)" class="sub-btn">查看子维度</a-button>
      </div>
      
      <div class="dim-desc">{{ dim.description }}</div>
      
      <a-divider style="margin: 12px 0; font-size: 14px; color: #999">得分</a-divider>
      
      <!-- Gradient Line -->
      <div class="gradient-line-wrapper">
         <div class="left-action">
            <a-button size="small" :type="dim.showLow ? 'primary' : 'default'" @click="setShowDetail(dim.dimension, 'low')">低</a-button>
         </div>
         <div class="gradient-track" :style="{ background: getGradientStyle() }">
            <div class="marker" :style="getMarkerStyle(dim.dimension)"></div>
         </div>
         <div class="right-action">
            <a-button size="small" :type="dim.showHigh ? 'primary' : 'default'" @click="setShowDetail(dim.dimension, 'high')">高</a-button>
         </div>
      </div>

      <div class="detail-box">
         <div class="detail-title">{{ dim.currentDetailKey }}分数的特点：</div>
         <div class="detail-text">{{ dim.currentDetailText }}</div>
      </div>
    </div>

    <!-- Subdimension Modal -->
    <a-modal
      v-model:open="subVisible"
      :title="currentDim?.name + ' 子维度'"
      footer=""
      width="600px"
    >
      <a-collapse accordion>
        <a-collapse-panel v-for="sub in currentSubDimensions" :key="sub.dimension" :header="`${sub.name} (${sub.dimension})`">
           <div style="margin-bottom: 15px; color: #666">{{ sub.description }}</div>
           <a-divider style="margin: 10px 0">得分</a-divider>
           
           <div class="gradient-line-wrapper">
             <div class="left-action">
                <a-tag>低</a-tag>
             </div>
             <div class="gradient-track" :style="{ background: 'linear-gradient(to right, hsl(150, 50%, 40%), hsl(150, 50%, 80%), hsl(270, 50%, 80%), hsl(270, 50%, 40%))' }">
                <div class="marker" :style="getSubMarkerStyle(sub)"></div>
             </div>
             <div class="right-action">
                <a-tag>高</a-tag>
             </div>
           </div>
           
           <div class="sub-detail-grid">
              <div class="sub-detail-item">
                 <strong>低分特点：</strong>
                 <p>{{ sub.low }}</p>
              </div>
              <div class="sub-detail-item">
                 <strong>高分特点：</strong>
                 <p>{{ sub.high }}</p>
              </div>
           </div>
        </a-collapse-panel>
      </a-collapse>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, watch, reactive } from 'vue';
import * as echarts from 'echarts';
import { InfoCircleOutlined } from '@ant-design/icons-vue';
import { ExpressionCalculator, compare } from '@/utils/math';

const props = defineProps<{
  // Support both pre-calculated structure and raw scores
  resultScore: any; 
  interpretation: any; // NEOPiRInterpretation
}>();

const chartRef = ref<HTMLElement | null>(null);
let myChart: echarts.ECharts | null = null;

const subVisible = ref(false);
const currentDim = ref<any>(null);

// Calculation Helper
const calculateStandardScore = (rawScore: number, normData: { M: number, SD: number }, rule: any): number => {
  if (!normData || !rule) return 5;
  
  // Rule structure: { range: {start, end}, low: [...], middle: [...], high: [...] }
  // Flatten rules
  const allRules = [...(rule.low || []), ...(rule.middle || []), ...(rule.high || [])];
  
  // Variables for expression
  const vars = { M: normData.M, SD: normData.SD };

  for (const item of allRules) {
     if (!item.comparisons) continue;
     
     // strict compare 
     let match = true;
     for (const comp of item.comparisons) {
        if (!comp) continue;
        
        // Calculate expression value
        const calculator = new ExpressionCalculator(comp.expression, vars);
        const threshold = calculator.calculate();
        
        // Compare rawScore with threshold using operator
        // operators: L (<), LE (<=), G (>), GE (>=)
        // compare(value, { value: threshold, operator: comp.operator })
        if (!compare(rawScore, { value: threshold, operator: comp.operator })) {
           match = false;
           break;
        }
     }
     
     if (match) return item.value;
  }
  
  // Fallback if no match (should not happen if ranges cover all)
  return 5; 
};

// Transform data for view
const dimensions = computed(() => {
  if (!props.interpretation || !props.resultScore) return [];
  
  return props.interpretation.dimensions.map((d: any) => {
    let score = 5;
    
    // Check if resultScore is already processed (has dimensions property)
    if (props.resultScore.dimensions && props.resultScore.dimensions[d.dimension]) {
       score = props.resultScore.dimensions[d.dimension].transformRule.value;
    } else {
       // Calculate from raw score
       const raw = props.resultScore[d.dimension] ?? 0;
       // Find norm
       const normList = props.interpretation.norm?.dimension_norm || [];
       const normData = normList.find((n: any) => n.dimension === d.dimension)?.data;
       const rule = props.interpretation.scoring_rule;
       
       if (normData && rule) {
          score = calculateStandardScore(raw, normData, rule);
       }
    }
    
    // Determine initial detail view based on score (1-10 scale usually)
    // 1-5 Low, 6-10 High
    const isHigh = score > 5.5; 
    
    return reactive({
      ...d,
      score,
      showLow: !isHigh,
      showHigh: isHigh,
      currentDetailKey: isHigh ? '高' : '低',
      currentDetailText: isHigh ? d.high : d.low
    });
  });
});

const currentSubDimensions = computed(() => {
  if (!currentDim.value) return [];
  
  return currentDim.value.subdimension_interpretations.map((sub: any) => {
     let score = 5;
     
     if (props.resultScore.subdimensions && props.resultScore.subdimensions[sub.dimension]) {
         score = props.resultScore.subdimensions[sub.dimension].transformRule.value;
     } else {
         const raw = props.resultScore[sub.dimension] ?? 0;
         const normList = props.interpretation.norm?.subdimension_norm || [];
         const normData = normList.find((n: any) => n.dimension === sub.dimension)?.data;
         const rule = props.interpretation.scoring_rule;
         
         if (normData && rule) {
            score = calculateStandardScore(raw, normData, rule);
         }
     }
     
     return {
        ...sub,
        score
     };
  });
});

const setShowDetail = (dimKey: string, type: 'low' | 'high') => {
  const dim = dimensions.value.find((d: any) => d.dimension === dimKey);
  if (dim) {
    if (type === 'low') {
      dim.showLow = true;
      dim.showHigh = false;
      dim.currentDetailKey = '低';
      dim.currentDetailText = dim.low;
    } else {
      dim.showLow = false;
      dim.showHigh = true;
      dim.currentDetailKey = '高';
      dim.currentDetailText = dim.high;
    }
  }
};

const openSubDimensions = (dim: any) => {
  currentDim.value = dim;
  subVisible.value = true;
  // Chart inside modal? Original didn't have chart inside modal but the code viewed earlier didn't show modal content fully
  // The template renders gradient lines for subdimensions.
};

// Gradient Logic
const getGradientStyle = () => {
   // Generate linear gradient
   // Using approximate HSL for green to purple/pink scale often used in NeoPI
   // Or just generic colors. Let's use a nice Green -> Blue -> Purple
   return 'linear-gradient(to right, #52c41a, #1890ff, #722ed1)';
};

const getMarkerStyle = (dimKey: string) => {
  const dim = dimensions.value.find((d: any) => d.dimension === dimKey) || { score: 5 };
  const min = 1; 
  const max = 10; // Standard Ten score usually
  const pct = Math.min(Math.max((dim.score - min) / (max - min) * 100, 0), 100);
  
  return {
    left: `${pct}%`,
    backgroundColor: '#fff',
    border: '4px solid #333'
  };
};

const getSubMarkerStyle = (sub: any) => {
  const score = sub.score; // Used calculated score from computed
  const min = 1; 
  const max = 10;
  const pct = Math.min(Math.max((score - min) / (max - min) * 100, 0), 100);
  return {
    left: `${pct}%`,
    backgroundColor: '#fff',
    border: '3px solid #666'
  };
};

// Chart
const initChart = () => {
  if (!chartRef.value || !dimensions.value.length) return;
  
  if (myChart) myChart.dispose();
  myChart = echarts.init(chartRef.value);

  const indicators = dimensions.value.map((d: any) => ({
    name: d.name.split('/')[0], // often N/神经质
    max: 10,
    min: 0
  }));
  
  const dataValues = dimensions.value.map((d: any) => d.score);

  const option = {
    radar: {
      indicator: indicators,
      radius: '65%',
      splitNumber: 5,
    },
    series: [{
      type: 'radar',
      data: [{
        value: dataValues,
        name: '大五人格',
        areaStyle: {
          color: 'rgba(24, 144, 255, 0.2)'
        },
        itemStyle: { color: '#1890ff' }
      }]
    }]
  };

  myChart.setOption(option);
};

onMounted(() => {
  nextTick(() => {
    initChart();
  });
});

watch(() => props.resultScore, () => {
  nextTick(() => initChart());
}, { deep: true });
</script>

<style scoped>
.neopir-result {
  background: white;
  padding: 20px;
  border-radius: 8px;
}
.radar-container {
  height: 300px;
  margin-bottom: 20px;
}
.echarts-box {
  width: 100%;
  height: 100%;
}
.notice-bar {
  background: #e6f7ff;
  border: 1px solid #91d5ff;
  padding: 10px 15px;
  border-radius: 4px;
  color: #1890ff;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
}
.dim-card {
  border: 1px solid #eee;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.02);
}
.dim-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}
.dim-title {
  font-size: 16px;
  font-weight: bold;
}
.dim-desc {
  color: #666;
  font-size: 14px;
  margin-bottom: 15px;
  line-height: 1.5;
}
.gradient-line-wrapper {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 15px;
}
.left-action, .right-action {
  width: 50px;
  text-align: center;
}
.gradient-track {
  flex: 1;
  height: 12px;
  border-radius: 6px;
  position: relative;
}
.marker {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
  transition: left 0.3s ease;
}
.detail-box {
  background: #f9f9f9;
  padding: 15px;
  border-radius: 6px;
}
.detail-title {
  font-weight: bold;
  margin-bottom: 6px;
}
.detail-text {
  color: #555;
  line-height: 1.6;
}
.sub-detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
  margin-top: 15px;
}
.sub-detail-item {
  background: #fafafa;
  padding: 10px;
  border-radius: 4px;
}
.sub-detail-item strong {
  display: block;
  margin-bottom: 5px;
  color: #333;
}
.sub-detail-item p {
  color: #666;
  margin: 0;
  font-size: 13px;
}
</style>
