<template>
  <div class="ybocs-result">
    <div class="circle-container" v-if="resultScore">
      <div class="circle-box" :style="{ borderColor: statusColor }">
        <div class="circle-content">
           <div class="circle-score" :style="{ color: statusColor }">{{ resultScore.total }}</div>
           <div class="circle-label">{{ currentInterpretation?.label }}</div>
        </div>
      </div>
    </div>

    <div v-if="currentInterpretation">
       <div v-if="currentInterpretation.description" class="section">
         <div class="section-title">症状描述</div>
         <div class="text-box">
            <div v-for="(desc, idx) in currentInterpretation.description" :key="idx" class="indent">
               {{ desc }}
            </div>
         </div>
       </div>

       <div v-if="currentInterpretation.advice" class="section">
         <div class="section-title">建议</div>
         <div class="text-box">
            <div v-for="(adv, idx) in currentInterpretation.advice" :key="idx" class="indent">
               {{ adv }}
            </div>
         </div>
       </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  resultScore: any; // YBocsResult
  interpretation: any; // YBocsInterpretation[]
}>();

const currentInterpretation = computed(() => {
   if (!props.interpretation || !props.resultScore) return null;
   
   // Logic from original: find item where total in range OR (behavior/thinking max match)
   const r = props.resultScore;
   
   return props.interpretation.find((item: any) => {
      // Check total range
      const totalMatch = r.total >= item.range.total[0] && r.total <= item.range.total[1];
      if (totalMatch) return true;
      
      // Fallback check (behavior vs thinking)
      // This part appears in original code OR condition.
      // Logic: if behavior > thinking check behavior range, else check thinking range
      const targetVal = r.behavior > r.thinking ? r.behavior : r.thinking;
      if (targetVal >= item.range.any[0] && targetVal <= item.range.any[1]) return true;
      
      return false;
   });
});

const statusColor = computed(() => {
   const status = currentInterpretation.value?.status;
   if (status === 'success') return '#52c41a';
   if (status === 'warning') return '#faad14';
   if (status === 'danger') return '#ff4d4f';
   return '#1890ff';
});
</script>

<style scoped>
.ybocs-result {
  background: white;
  padding: 30px;
  border-radius: 8px;
  text-align: center;
}
.circle-container {
  display: flex;
  justify-content: center;
  margin-bottom: 30px;
}
.circle-box {
  width: 150px;
  height: 150px;
  border: 8px solid #1890ff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 10px rgba(0,0,0,0.1);
}
.circle-score {
  font-size: 40px;
  font-weight: bold;
}
.circle-label {
  font-size: 16px;
  color: #666;
  margin-top: 5px;
}
.section {
  margin-top: 30px;
  text-align: left;
}
.section-title {
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 15px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.section-title::before, .section-title::after {
  content: '';
  display: inline-block;
  width: 30px;
  height: 1px;
  background: #eee;
  margin: 0 10px;
}
.text-box {
  background: #f9f9f9;
  padding: 20px;
  border-radius: 8px;
}
.indent {
  text-indent: 2em;
  margin-bottom: 10px;
  line-height: 1.6;
  color: #555;
}
</style>
