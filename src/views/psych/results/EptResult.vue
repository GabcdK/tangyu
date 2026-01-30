<template>
  <div class="ept-result">
    <div class="chart-container" ref="chartRef"></div>

    <div class="result-content" v-if="matchTypes.length">
       <a-alert
         v-if="matchTypes.length > 1"
         type="warning"
         description="本测试通常不会有两个或以上结果，但您的测试结果存在多个匹配的人格类型，故本次测试可能不具参考性，请重新认真测试。"
         show-icon
         style="margin-bottom: 20px"
       />

       <!-- Types display -->
       <!-- Types display -->
       <div v-for="type in matchTypes" :key="type.type" class="type-card">
          <div class="type-header">
             <div class="type-name">{{ type.name }} ({{ type.label }})</div>
             <a-tag color="blue">{{ type.desire_trait }}</a-tag>
          </div>
          
          <div class="detail-grid">
             <div class="detail-item">
                <span class="label">基本渴望：</span>
                <span class="value">{{ type.basic_desire }}</span>
             </div>
             <div class="detail-item">
                <span class="label">基本恐惧：</span>
                <span class="value">{{ type.basic_fear }}</span>
             </div>
             <div class="detail-item full">
                <span class="label">基本困思：</span>
                <span class="value">{{ type.basic_confusion }}</span>
             </div>
          </div>

          <a-divider style="margin: 15px 0" />
          
          <div class="section-title">主要特征</div>
          <div class="text-content">{{ type.main_features }}</div>

          <div class="section-title">主要特质</div>
          <div class="text-content">{{ type.main_traits }}</div>

          <div class="section-title">生活风格</div>
          <div class="text-content">{{ type.lifestyle }}</div>

          <div class="section-title">人际关系</div>
          <div class="text-content">{{ type.relationships }}</div>
          
          <a-divider style="margin: 15px 0" />

          <div class="section-title">性格详解</div>
          <div v-for="(char, idx) in type.characters" :key="idx" class="char-item">
             <div class="char-keyword">{{ char.keyword }}</div>
             <div class="char-desc">{{ char.description }}</div>
          </div>
       </div>

       <a-alert
         message="必读"
         type="info"
         show-icon
       >
         <template #description>
           <p v-for="(line, idx) in interpretation.dialog" :key="idx">{{ line }}</p>
           <p>如果你觉得测试结果与你严重不相符，请重新测试并认真审视每道题目，如果多次测试的结果相同，那可能你需要重新认识自己。</p>
         </template>
       </a-alert>

    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue';
import * as echarts from 'echarts';

const props = defineProps<{
  resultScore: any; // EptResult array OR raw object { TYPE: score }
  interpretation: any; // EptInterpretation
  counts?: Record<string, number>;
}>();

const chartRef = ref<HTMLElement | null>(null);
let myChart: echarts.ECharts | null = null;

// Map JSON types to Internal types
const TYPE_MAPPING: Record<string, string> = {
  'REFORMER': 'perfect',
  'HELPER': 'giver',
  'ACHIEVER': 'performer', // Map ACHIEVER to performer
  'INDIVIDUALIST': 'romantic',
  'INVESTIGATOR': 'observer',
  'LOYALIST': 'skeptic',
  'ENTHUSIAST': 'epicure',
  'CHALLENGER': 'protector',
  'PEACEMAKER': 'mediator'
};

// EPT Type Labels (1-9) matching internal types
const TYPES = [
  { label: '1号', type: 'perfect', name: '完美型' },
  { label: '2号', type: 'giver', name: '助人型' },
  { label: '3号', type: 'performer', name: '成就型' },
  { label: '4号', type: 'romantic', name: '自我型' },
  { label: '5号', type: 'observer', name: '理智型' },
  { label: '6号', type: 'skeptic', name: '疑惑型' },
  { label: '7号', type: 'epicure', name: '活跃型' },
  { label: '8号', type: 'protector', name: '领袖型' },
  { label: '9号', type: 'mediator', name: '和平型' }
];

// Normalize Result into expected Array format
const normalizedResult = computed(() => {
   // If already array, return as is
   if (Array.isArray(props.resultScore)) {
      return props.resultScore;
   }
   
   // If object (raw scores), transform
   const raw = props.resultScore || {};
   const counts = props.counts || {};
   
   return TYPES.map(t => {
      // Find the JSON key that maps to this internal type
      const jsonKey = Object.keys(TYPE_MAPPING).find(k => TYPE_MAPPING[k] === t.type);
      
      let yes = 0;
      let no = 0;
      
      if (jsonKey) {
         yes = raw[jsonKey] || 0;
         const total = counts[jsonKey] || 0; 
         // If count is 0 (shouldn't happen if answered), assume some max? 
         // Or just 0.
         no = total > 0 ? total - yes : 0;
      }
      
      return {
         ...t,
         total: { yes, no },
         characteristics: [] // Populated later if needed? Existing logic doesn't seem to use it for initial map
      };
   });
});

// Logic from original: find max "yes" score. If tie, use min "no" score.
const matchTypes = computed(() => {
   const scores = normalizedResult.value;
   if (!scores || scores.length === 0) return [];
   
   // 1. Find max 'yes'
   let maxYes = -1;
   scores.forEach((item: any) => {
      if (item.total.yes > maxYes) maxYes = item.total.yes;
   });
   
   let maxIndexes: number[] = [];
   scores.forEach((item: any, idx: number) => {
      if (item.total.yes === maxYes) maxIndexes.push(idx);
   });
   
   // 2. If multiple, find min 'no' among them
   let finalIndexes = maxIndexes;
   if (maxIndexes.length > 1) {
      let minNo = 9999;
      maxIndexes.forEach(idx => {
         if (scores[idx].total.no < minNo) minNo = scores[idx].total.no;
      });
      finalIndexes = maxIndexes.filter(idx => scores[idx].total.no === minNo);
   }
   
   // Map back to Intepretation
   const typeInts = props.interpretation.type_interpretations;
   
   return finalIndexes.map(idx => {
      const typeInfo = TYPES[idx];
      
      // Find the JSON Key (e.g., 'REFORMER') that corresponds to the internal type (e.g., 'perfect')
      const jsonKey = Object.keys(TYPE_MAPPING).find(key => TYPE_MAPPING[key] === typeInfo.type);
      
      // Find explanation using the JSON Key
      const exp = typeInts.find((t: any) => t.type === jsonKey);
      
      return {
         ...typeInfo,
         ...exp
      };
   });
});



// Chart
const initChart = () => {
  if (!chartRef.value || !normalizedResult.value) return;
  
  if (myChart) myChart.dispose();
  myChart = echarts.init(chartRef.value);

  const scores = normalizedResult.value;
  const rawMax = Math.max(...scores.map((i: any) => i.total.yes)) || 10;
  // Round up to nearest 5 to fit splitNumber: 5 nicely
  const niceMax = Math.ceil((rawMax + 2) / 5) * 5;

  const indicators = scores.map((item: any) => ({
     name: item.name,
     max: niceMax
  }));
  
  const dataValues = scores.map((item: any) => item.total.yes);

  const option = {
    radar: {
      indicator: indicators,
      radius: '65%',
      splitNumber: 5,
    },
    tooltip: {},
    series: [{
      type: 'radar',
      data: [{
        value: dataValues,
        name: '九型人格得分',
        areaStyle: {
          color: 'rgba(238, 177, 86, 0.4)'
        },
        itemStyle: { color: '#fa8c16' }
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
</script>

<style scoped>
.ept-result {
  background: white;
  padding: 20px;
  border-radius: 8px;
}
.chart-container {
  height: 350px;
  width: 100%;
}
.type-card {
  border: 1px solid #eee;
  padding: 20px;
  border-radius: 8px;
  margin-bottom: 20px;
  box-shadow: 0 4px 10px rgba(0,0,0,0.05);
}
.type-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  border-bottom: 1px dashed #eee;
  padding-bottom: 10px;
}
.type-name {
  font-size: 20px;
  font-weight: bold;
  color: #fa8c16;
}
.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
  background: #fffbe6;
  padding: 15px;
  border-radius: 6px;
}
.detail-item {
  display: flex;
  flex-direction: column;
}
.detail-item.full {
  grid-column: span 2;
}
.label {
  font-size: 12px;
  color: #8c8c8c;
  margin-bottom: 4px;
}
.value {
  font-weight: 500;
  color: #262626;
}
.section-title {
  font-size: 15px;
  font-weight: bold;
  color: #d46b08;
  border-left: 3px solid #fa8c16;
  padding-left: 10px;
  margin: 20px 0 10px 0;
}
.text-content {
  color: #434343;
  line-height: 1.8;
  text-align: justify;
}
.char-item {
  margin-bottom: 15px;
}
.char-keyword {
  font-weight: bold;
  color: #d4380d;
  margin-bottom: 5px;
}
.char-desc {
  color: #595959;
  line-height: 1.6;
}
</style>
