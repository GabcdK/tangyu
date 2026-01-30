<template>
  <div class="epq-result">
    <div class="control-panel">
      <a-space>
         <span>性别：</span>
         <a-radio-group v-model:value="userGender">
            <a-radio-button value="male">男</a-radio-button>
            <a-radio-button value="female">女</a-radio-button>
         </a-radio-group>
         <span style="margin-left: 20px">年龄：</span>
         <a-input-number v-model:value="userAge" :min="16" :max="100" />
      </a-space>
      <div class="info-tip">
         <info-circle-outlined /> 请选择真实性别和年龄以获取准确的常模参照（默认20岁/男性）。
      </div>
    </div>

    <a-collapse v-model:activeKey="activeKey" accordion>
      <!-- Individual Dimensions -->
      <a-collapse-panel v-for="key in Object.keys(displayResult)" :key="key" :header="getHeader(key)">
          <div v-if="getDimensionNotice(key)" class="notice-bar">
             {{ getDimensionNotice(key) }}
          </div>
          
          <div class="indent-text" v-for="(line, idx) in getDimensionInterpretation(key)" :key="idx">
             {{ line }}
          </div>

          <div class="indent-text" v-for="(supp, idx) in getDimensionSupplementary(key)" :key="'s'+idx">
             {{ supp }}
          </div>
      </a-collapse-panel>

      <!-- Coordinate System -->
      <a-collapse-panel key="coordinate" header="内外向与神经质的十字坐标图">
         <div class="chart-container" ref="chartRef"></div>
         
         <div v-if="temperamentInfo" class="temperament-desc">
            <div class="result-title">
               您的气质类型为：<span class="highlight">{{ temperamentInfo.name }}</span>
            </div>
            
            <div class="detail-section">
               <div class="section-header">类型特点</div>
               <div class="indent-text">{{ temperamentInfo.desc }}</div>
            </div>

            <div class="detail-section">
               <div class="section-header">典型表现</div>
               <div class="indent-text">{{ temperamentInfo.traits }}</div>
            </div>

            <div class="detail-section">
               <div class="section-header">适合职业</div>
               <div class="indent-text">{{ temperamentInfo.careers }}</div>
            </div>
         </div>
      </a-collapse-panel>
    </a-collapse>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, watch } from 'vue';
import * as echarts from 'echarts';

const props = defineProps<{
  // Support both pre-calculated structure and raw scores
  resultScore: any; 
  interpretation: any; // EpqRscInterpretation (contains norm, dimensions, temperaments)
}>();

const activeKey = ref<string[]>(['coordinate']);
const userGender = ref<'male' | 'female'>('male'); // Default
const userAge = ref<number>(20); // Default
const chartRef = ref<HTMLElement | null>(null);
let myChart: echarts.ECharts | null = null;

// Calculations
const getNorm = (gender: 'male' | 'female', age: number) => {
   if (!props.interpretation?.norm) return null;
   const genderNorms = props.interpretation.norm[gender];
   if (!genderNorms) return null;
   
   // Find age range
   // range: [min, max] or [min, null]
   return genderNorms.find((n: any) => {
      const min = n.range[0];
      const max = n.range[1];
      if (max === null) return age >= min;
      return age >= min && age <= max;
   });
};

const calculateTScore = (raw: number, M: number, SD: number) => {
   if (!SD) return 50;
   return 50 + 10 * (raw - M) / SD;
};

const getLevel = (tScore: number) => {
   if (tScore < 38.5) return { level: -2, label: '典型低分', color: '#1890ff' }; // Blue
   if (tScore < 43.3) return { level: -1, label: '倾向低分', color: '#69c0ff' }; // Light Blue
   if (tScore <= 56.7) return { level: 0, label: '中间', color: '#8c8c8c' };   // Grey
   if (tScore <= 61.5) return { level: 1, label: '倾向高分', color: '#ff7875' }; // Light Red
   return { level: 2, label: '典型高分', color: '#ff4d4f' }; // Red
};

// Computed Result (Normalized structure)
const processedResult = computed(() => {
   // If already processed (has kind property on children), return as is
   if (props.resultScore?.E?.kind) return props.resultScore;
   
   // Handle raw scores
   const raw = props.resultScore || {};
   const normData = getNorm(userGender.value, userAge.value);
   
   const keys = ['E', 'N', 'P', 'L'];
   const result: any = {};
   
   keys.forEach(key => {
      const rawScore = raw[key] ?? 0;
      let tScore = 50;
      
      if (normData && normData[key]) { // normData[key] has { M, SD }
         tScore = calculateTScore(rawScore, normData[key].M, normData[key].SD);
      }
      
      const kind = getLevel(tScore);
      
      result[key] = {
         score: tScore,
         raw: rawScore, // Keep raw if needed
         kind
      };
   });
   
   return result;
});

// Use processedResult for display
const displayResult = computed(() => {
  return processedResult.value;
});

const getHeader = (key: string) => {
   const item = processedResult.value[key];
   const label = props.interpretation.dimensions[key]?.label || key;
   const levelLabel = item.kind?.label || '';
   return `${label} (T分: ${item.score.toFixed(1)}) - ${levelLabel}`;
};

const getDimensionNotice = (key: string) => {
   return props.interpretation.dimensions[key]?.notice;
};

const getDimensionInterpretation = (key: string) => {
   const item = processedResult.value[key];
   const dimInt = props.interpretation.dimensions[key]?.dimension;
   if (!dimInt) return [];
   
   const level = item.kind?.level || 0;
   
   if (level === 0) return dimInt.osculant;
   if (level === 1) return dimInt.inclined.high;
   if (level === 2) return dimInt.typical.high;
   if (level === -1) return dimInt.inclined.low;
   if (level === -2) return dimInt.typical.low;
   
   return [];
};

const getDimensionSupplementary = (key: string) => {
   return props.interpretation.dimensions[key]?.supplementary || [];
};

// Temperament Info
const temperamentInfo = computed(() => {
   const r = processedResult.value;
   if (!r.E || !r.N || !props.interpretation) return null;
   const E = r.E.score;
   const N = r.N.score;
   const temps = props.interpretation.temperaments;
   
   // Map to correct keys and Chinese names
   let tempRaw = [];
   let name = '';
   
   if (E > 50 && N > 50) { name = '胆汁质'; tempRaw = temps.choleric; }
   else if (E > 50 && N <= 50) { name = '多血质'; tempRaw = temps.sanguine; }
   else if (E <= 50 && N > 50) { name = '抑郁质'; tempRaw = temps.melancholic; }
   else { name = '粘液质'; tempRaw = temps.phlegmatic; }

   // Normalize structure
   // Phlegmatic has only 2 items: [Desc, Careers]
   // Others have 3 items: [Desc, Traits, Careers]
   let descText = tempRaw[0] || '';
   let traitsText = '';
   let careersText = '';

   if (tempRaw.length === 2) {
      // Case for Phlegmatic
      careersText = tempRaw[1];
      // Try to split Traits from Desc or just leave empty?
      // Phlegmatic desc includes traits.
      traitsText = '（详见类型特点）'; 
   } else {
      traitsText = tempRaw[1] || '';
      careersText = tempRaw[2] || '';
   }

   return { 
      name, 
      desc: descText,
      traits: traitsText,
      careers: careersText
   };
});

// Chart Logic
const initChart = () => {
   if (!chartRef.value || !processedResult.value.E) return;
   
   if (myChart) myChart.dispose();
   myChart = echarts.init(chartRef.value);
   
   const E = processedResult.value.E.score;
   const N = processedResult.value.N.score;

   const option = {
      grid: {
         top: 30, right: 30, bottom: 30, left: 30,
         containLabel: true
      },
      xAxis: {
         type: 'value',
         min: 0,
         max: 100,
         interval: 10,
         name: 'E (外向)',
         nameLocation: 'end',
         splitLine: {
            show: true,
            lineStyle: { type: 'dashed' }
         },
         axisLine: { onZero: false } // axis not at zero, but at middle? ECharts axis usually at bottom.
         // We want specific cross at 50, 50.
      },
      yAxis: {
         type: 'value',
         min: 0,
         max: 100,
         interval: 10,
         name: 'N (情绪)',
         splitLine: {
            show: true,
            lineStyle: { type: 'dashed' }
         }
      },
      series: [
         {
            type: 'scatter',
            symbolSize: 15,
            data: [[E, N]],
            itemStyle: {
               color: '#f5222d',
               shadowBlur: 10,
               shadowColor: 'rgba(0, 0, 0, 0.5)'
            },
            label: {
               show: true,
               formatter: '您',
               position: 'top'
            },
            markLine: {
               symbol: 'none',
               silent: true,
               lineStyle: {
                  color: '#333',
                  width: 2
               },
               data: [
                  { xAxis: 50 }, // Vertical at 50
                  { yAxis: 50 }, // Horizontal at 50
               ]
            },
            markArea: {
               silent: true,
               itemStyle: {
                   color: 'transparent',
                   borderWidth: 0
               },
               label: {
                   color: '#999',
                   fontSize: 12,
                   position: 'inside'
               },
               data: [
                  [{ name: '由内向外', xAxis: 0, yAxis: 50 }, { xAxis: 50, yAxis: 100 }], // Top Left: Melancholic
                  [{ name: '胆汁质', xAxis: 50, yAxis: 50 }, { xAxis: 100, yAxis: 100 }], // Top Right: Choleric
                  [{ name: '粘液质', xAxis: 0, yAxis: 0 }, { xAxis: 50, yAxis: 50 }], // Bottom Left: Phlegmatic
                  [{ name: '多血质', xAxis: 50, yAxis: 0 }, { xAxis: 100, yAxis: 50 }] // Bottom Right: Sanguine
               ]
            }
         }
      ]
   };
   
   // Add markArea labels better
   // Actually markArea labels are good.
   // Let's refine labels to match EPQ regions
   // TL: 抑郁质 (Introverted Unstable)
   // TR: 胆汁质 (Extroverted Unstable)
   // BL: 粘液质 (Introverted Stable)
   // BR: 多血质 (Extroverted Stable)
   
   option.series[0].markArea.data = [
      [{ name: '抑郁质\n(内向-不稳定)', xAxis: 0, yAxis: 50 }, { xAxis: 50, yAxis: 100 }], 
      [{ name: '胆汁质\n(外向-不稳定)', xAxis: 50, yAxis: 50 }, { xAxis: 100, yAxis: 100 }], 
      [{ name: '粘液质\n(内向-稳定)', xAxis: 0, yAxis: 0 }, { xAxis: 50, yAxis: 50 }], 
      [{ name: '多血质\n(外向-稳定)', xAxis: 50, yAxis: 0 }, { xAxis: 100, yAxis: 50 }]
   ];

   myChart.setOption(option);
};

watch(() => props.resultScore, () => {
   nextTick(initChart);
}, { deep: true });

onMounted(() => {
   nextTick(initChart);
});
</script>

<style scoped>
.epq-result {
  background: white;
  padding: 20px;
  border-radius: 8px;
}
.notice-bar {
  background: #e6f7ff;
  border: 1px solid #91d5ff;
  padding: 8px 12px;
  color: #0050b3;
  margin-bottom: 10px;
  border-radius: 4px;
}
.indent-text {
  text-indent: 2em;
  line-height: 1.6;
  margin-bottom: 8px;
  color: #333;
}
.chart-container {
  width: 100%;
  height: 400px;
  margin: 0 auto;
  border: 1px solid #eee;
  padding: 10px;
}
.result-title {
   font-size: 18px;
   font-weight: bold;
   margin-top: 20px;
   margin-bottom: 15px;
   text-align: center;
}
.detail-section {
   margin-top: 15px;
   background: #fff;
}
.section-header {
   font-weight: bold;
   color: #fa8c16;
   margin-bottom: 8px;
   border-left: 4px solid #fa8c16;
   padding-left: 8px;
   font-size: 15px;
}
.highlight {
  color: #cf1322;
  font-weight: bold;
}

.control-panel {
  background: #fafafa;
  padding: 15px;
  border-radius: 6px;
  margin-bottom: 20px;
  border: 1px dashed #d9d9d9;
}
.info-tip {
  margin-top: 8px;
  color: #8c8c8c;
  font-size: 13px;
}
</style>

