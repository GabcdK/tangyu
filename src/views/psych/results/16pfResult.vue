<template>
  <div class="result-16pf">
    <div class="intro-alert">
      <a-alert
        message="说明"
        description="本测试旨在评估您的根源特质水平。虽然人人都有共同特质，但在每个人身上的强度各不相同。请关注根源特质的水平，而非表面行为。"
        type="info"
        show-icon
      />
    </div>

    <!-- Skeleton Map (Horizontal Bar Chart) -->
    <div class="chart-container" ref="chartRef"></div>

    <a-tabs v-model:activeKey="activeTab">
      <a-tab-pane key="first" tab="一阶因素">
         <a-collapse accordion>
            <a-collapse-panel v-for="(item, idx) in firstFactors" :key="idx" :header="`${item.label} (${item.factor}) - ${item.total}分`">
                <div v-if="isMiddle(item.total)">
                   <a-alert message="您的得分处于中间水平，可能同时具有部分低分特征和部分高分特征。" type="info" show-icon style="margin-bottom: 10px" />
                   <div class="trait-box">
                      <strong>【低分特征】</strong>
                      <p>{{ item.interpretation.characteristic.low }}</p>
                   </div>
                   <div class="trait-box">
                      <strong>【高分特征】</strong>
                      <p>{{ item.interpretation.characteristic.high }}</p>
                   </div>
                </div>
                <div v-else>
                   <div class="trait-box">
                      <strong>{{ isLow(item.total) ? '【低分特征】' : '【高分特征】' }}</strong>
                      <p>{{ isLow(item.total) ? item.interpretation.characteristic.low : item.interpretation.characteristic.high }}</p>
                   </div>
                </div>
                
                <div class="trait-box" style="margin-top: 15px">
                   <strong>【职业建议】</strong>
                   <p>{{ item.interpretation.occupations }}</p>
                </div>
            </a-collapse-panel>
         </a-collapse>
      </a-tab-pane>
      
      <a-tab-pane key="second" tab="二阶因素">
         <a-collapse accordion>
            <a-collapse-panel v-for="item in secondFactors" :key="item.key" :header="`${item.name} (${item.key}) - ${item.score}分`">
               <div v-if="typeof item.characteristic === 'string'">
                  <div class="trait-box">
                      <strong>【特征】</strong>
                      <p>{{ item.characteristic }}</p>
                  </div>
               </div>
               <div v-else>
                   <a-alert message="您的得分处于中间水平，可能同时具有部分低分特征和部分高分特征。" type="info" show-icon style="margin-bottom: 10px" />
                   <div class="trait-box">
                      <strong>【低分特征】</strong>
                      <p>{{ item.characteristic.low }}</p>
                   </div>
                   <div class="trait-box">
                      <strong>【高分特征】</strong>
                      <p>{{ item.characteristic.high }}</p>
                   </div>
               </div>
            </a-collapse-panel>
         </a-collapse>
      </a-tab-pane>
    </a-tabs>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue';
import * as echarts from 'echarts';
import { ExpressionCalculator } from '@/utils/math';

const props = defineProps<{
  resultScore: any; // SPFResult (Record<string, number>)
  interpretation: any; // SPFInterpretation
}>();

const chartRef = ref<HTMLElement | null>(null);
let myChart: echarts.ECharts | null = null;
const activeTab = ref('first');

const getStandardScore = (ranges: any[], score: number): number => {
  for (let i = 0; i < 10; i++) {
    const range = ranges[i];
    if (typeof range === 'number') {
      if (range === score) return i + 1;
    } else {
      if (score >= range[0] && score <= range[1]) return i + 1;
    }
  }
  return -1;
};

// Interpretation Helpers
const isMiddle = (score: number, range?: [number, number]) => {
   const finalRange = range ?? props.interpretation?.normal_range;
   if (!finalRange) return false;
   return score > finalRange[0] && score < finalRange[1];
};

const isLow = (score: number, range?: [number, number]) => {
   const finalRange = range ?? props.interpretation?.normal_range;
   if (!finalRange) return false;
   return score <= finalRange[0];
};

// Computed First Factors
const firstFactors = computed(() => {
   if (!props.interpretation || !props.resultScore) return [];
   return props.interpretation.first_personality_factor.map((f: any) => {
      const rawScore = props.resultScore[f.factor];
      const ranges = props.interpretation.norm[f.factor].ranges;
      const total = getStandardScore(ranges, rawScore);
      
      return {
         factor: f.factor,
         label: f.name,
         total,
         interpretation: f
      };
   });
});

// Computed Second Factors
const secondFactors = computed(() => {
   if (!props.interpretation || !firstFactors.value.length) return [];
   
   // Create map of Factor -> Standard Score
   const factorMap: Record<string, number> = {};
   firstFactors.value.forEach((f: any) => {
      factorMap[f.factor] = f.total;
   });
   
   return props.interpretation.second_personality_factor.map((f: any) => {
      const expressionCalculator = new ExpressionCalculator(f.expression, factorMap);
      const score = expressionCalculator.calculate();
      
      let characteristic = f.characteristic;
      if (typeof characteristic === 'object' && characteristic.low && characteristic.high) {
          if (isMiddle(score)) {
             // Keep object to render split view
          } else if (isLow(score)) {
             characteristic = characteristic.low;
          } else {
             characteristic = characteristic.high;
          }
      }
      
      return {
         key: f.key,
         name: f.name,
         score: Math.round(score * 100) / 100, // Round to 2 decimals
         characteristic
      };
   });
});

// Chart
const initChart = () => {
  if (!chartRef.value || !firstFactors.value.length) return;
  
  if (myChart) myChart.dispose();
  myChart = echarts.init(chartRef.value);

  // Inverted Y axis for factors (A to Q4)
  // X axis 1-10
  const categories = firstFactors.value.map((f: any) => f.label);
  const data = firstFactors.value.map((f: any) => f.total);

  const option = {
    tooltip: {
       trigger: 'axis',
       axisPointer: { type: 'shadow' }
    },
    grid: {
       left: '3%',
       right: '4%',
       bottom: '3%',
       containLabel: true
    },
    xAxis: {
       type: 'value',
       min: 0,
       max: 10,
       interval: 1
    },
    yAxis: {
       type: 'category',
       data: categories,
       inverse: true // Top to bottom
    },
    series: [
       {
          name: '标准分',
          type: 'bar',
          data: data,
          itemStyle: {
             color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                { offset: 0, color: '#83bff6' },
                { offset: 0.5, color: '#188df0' },
                { offset: 1, color: '#188df0' }
             ])
          },
          label: {
             show: true,
             position: 'right'
          }
       }
    ]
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
.result-16pf {
  background: white;
  padding: 20px;
  border-radius: 8px;
}
.intro-alert {
  margin-bottom: 20px;
}
.chart-container {
  height: 500px; /* Taller for 16 factors */
  width: 100%;
  margin-bottom: 30px;
}
.trait-box {
  background: #fafafa;
  padding: 10px;
  border-radius: 4px;
  margin-bottom: 10px;
}
.trait-box strong {
  color: #333;
  display: block;
  margin-bottom: 4px;
}
.trait-box p {
  color: #666;
  margin: 0;
  line-height: 1.5;
}
</style>
