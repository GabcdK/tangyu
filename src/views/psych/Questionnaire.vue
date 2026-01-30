<template>
  <div class="questionnaire-container" v-if="scale">
    <!-- Instruction Card -->
    <a-card v-if="!isStarted" :title="scale.name" class="questionnaire-card instruction-card">
      <template #extra>
         <a-button type="link" @click="router.push('/psych')">返回</a-button>
      </template>
      
      <div class="instruction-content">
        <div class="intro-text" v-html="instructionText.replace(/\n/g, '<br/>')"></div>
        
        <div v-if="ideaText" class="idea-text" v-html="ideaText.replace(/\n/g, '<br/>')"></div>

        <div class="start-action">
           <a-button type="primary" size="large" @click="startTest">开始测试</a-button>
        </div>
      </div>
    </a-card>

    <!-- Question Card -->
    <a-card v-else :title="scale.name" class="questionnaire-card">
      <template #extra>
        <a-space>
          <a-button v-if="isDev" type="dashed" danger size="small" @click="handleRandomTest">🎲 随机测试 (Dev)</a-button>
          <a-button type="link" @click="router.push('/psych')">返回</a-button>
        </a-space>
      </template>

      <div class="progress-bar">
        <div class="progress" :style="{ width: progress + '%' }"></div>
      </div>

      <div v-if="currentQuestion" class="question-content">
        <h3 class="question-title">{{ currentIndex + 1 }}. {{ currentQuestion.title }}</h3>
        
        <div class="options-list">
          <div 
            v-for="(option, index) in currentQuestion.options" 
            :key="index"
            class="option-item"
            :class="{ active: currentAnswer === option.point }"
            @click="handleSelect(option.point)"
          >
            {{ option.text }}
          </div>
        </div>

        <div class="actions">
          <a-button @click="toPrev" :disabled="currentIndex === 0">上一题</a-button>
          <div class="counter">{{ currentIndex + 1 }} / {{ scale.questions.length }}</div>
          <a-button type="primary" @click="toNext" :disabled="currentAnswer === undefined || isSubmitting" :loading="isSubmitting">
            {{ isLastQuestion ? '查看结果' : '下一题' }}
          </a-button>
        </div>
      </div>
    </a-card>
  </div>
  <div v-else-if="loading" class="loading-container">
    <a-spin size="large" tip="加载问卷中..." />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { message } from 'ant-design-vue';
import axios from 'axios';
import { calculate } from '@/utils';
import type { ScaleData } from '@/types/scale';

const route = useRoute();
const router = useRouter();
const scale = ref<ScaleData | null>(null);
const loading = ref(true);
const isStarted = ref(false); // New state to control instruction vs questions
const currentIndex = ref(0);
const answers = ref<number[]>([]);

const id = route.params.id as string;
const isDev = import.meta.env.DEV;

// Convert instruction to string if array (common in JSONs)
const instructionText = computed(() => {
  if (!scale.value?.instruction) return '';
  if (Array.isArray(scale.value.instruction)) {
    return scale.value.instruction.map(line => {
      if (Array.isArray(line)) {
        return line.map(part => typeof part === 'string' ? part : part.text).join('');
      }
      return line;
    }).join('\n\n');
  }
  return scale.value.instruction;
});

const ideaText = computed(() => {
  if (!scale.value?.idea) return '';
  if (Array.isArray(scale.value.idea)) {
    return scale.value.idea.map(line => {
      if (Array.isArray(line)) {
        return line.map(part => typeof part === 'string' ? part : part.text).join('');
      }
      return line;
    }).join('\n\n');
  }
  return scale.value.idea;
});

const startTest = () => {
  isStarted.value = true;
};

const handleRandomTest = async () => {
  if (!scale.value) return;
  message.loading('正在随机填写并提交...', 0.5);
  
  // Fill all answers randomly
  answers.value = scale.value.questions.map(q => {
    const randomIndex = Math.floor(Math.random() * q.options.length);
    return q.options[randomIndex].point;
  });

  // Wait a bit for UI update then submit
  setTimeout(async () => {
    await submit();
  }, 500);
};

onMounted(async () => {
  try {
    const res = await axios.get(`${import.meta.env.BASE_URL}api/${id}.json`);
    if (res.data) {
      scale.value = res.data;
      // Initialize answers array
      answers.value = new Array(res.data.questions.length).fill(undefined);
    }
  } catch (error) {
    message.error('加载问卷失败');
    console.error(error);
  } finally {
    loading.value = false;
  }
});

const currentQuestion = computed(() => scale.value?.questions[currentIndex.value]);
const currentAnswer = computed(() => answers.value[currentIndex.value]);
const isLastQuestion = computed(() => scale.value && currentIndex.value === scale.value.questions.length - 1);
const progress = computed(() => {
  if (!scale.value) return 0;
  return ((currentIndex.value + 1) / scale.value.questions.length) * 100;
});

const handleSelect = (point: number) => {
  answers.value[currentIndex.value] = point;
  // Auto next with small delay
  if (!isLastQuestion.value) {
    setTimeout(() => {
      toNext();
    }, 200);
  }
};

const toPrev = () => {
  if (currentIndex.value > 0) {
    currentIndex.value--;
  }
};

const toNext = () => {
  if (currentAnswer.value === undefined) return;
  
  if (isLastQuestion.value) {
    submit();
  } else {
    currentIndex.value++;
  }
};

const isSubmitting = ref(false);

const submit = async () => {
  if (!scale.value || isSubmitting.value) return;
  isSubmitting.value = true;
  
  try {
    let resultScore: any = 0;
    
    // Check if the scale has dimensions/factors
    const questions = scale.value.questions;
    // Keys to check for dimensions: capacity_category (Holland), symptom (SCL-90), factor (16PF), dimension (EPQ)
    const dimensionKey = questions[0].capacity_category ? 'capacity_category' : 
                        questions[0].symptom ? 'symptom' : 
                        questions[0].factor ? 'factor' : 
                        questions[0].dimension ? 'dimension' : 
                        questions[0].type ? 'type' : null;

    let interpretation = null;
    let counts: Record<string, number> | null = null;

    if (dimensionKey) {
      // Calculate scores per dimension
      const scores: Record<string, number> = {};
      counts = {};
      
      scale.value.questions.forEach((q: any, index) => {
        const answerPoint = answers.value[index];
        const key = q[dimensionKey];
        
        if (answerPoint !== undefined && key) {
           scores[key] = (scores[key] || 0) + answerPoint;
           if (counts) counts[key] = (counts[key] || 0) + 1;
        }
      });
      resultScore = scores;
    } else {
      // Default calculation (Total Score)
      resultScore = calculate(answers.value, scale.value.formula_mode);
    }
    
    // Find interpretation
    if (typeof resultScore === 'number') {
      if (Array.isArray(scale.value.interpretation)) {
        interpretation = scale.value.interpretation.find(
          (v: any) => resultScore >= v.range[0] && resultScore <= v.range[1]
        );
      } else {
        interpretation = scale.value.interpretation;
      }
    } else {
      interpretation = scale.value.interpretation;
    }

    // Save to localStorage
    const resultData = {
      result: resultScore,
      answers: answers.value,
      counts: counts,
      interpretation: interpretation,
      name: scale.value.name,
      // Pass the dimension key so Result.vue knows how to label/find names if needed
      dimensionKey: dimensionKey
    };
    localStorage.setItem('psych_result_' + id, JSON.stringify(resultData));

    // Use replace to prevent going back to submitted questionnaire
    await router.replace({
      path: `/psych/result/${id}`,
      state: resultData
    });
  } catch (e) {
    console.error(e);
    isSubmitting.value = false;
  }
};
</script>

<style scoped>
.questionnaire-container {
  padding: 40px 20px;
  min-height: calc(100vh - 64px);
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  display: flex;
  justify-content: center;
  align-items: center;
}
.questionnaire-card {
  width: 100%;
  max-width: 800px;
  border-radius: 12px;
  box-shadow: 0 8px 30px rgba(0,0,0,0.1);
}
.loading-container {
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
}
.progress-bar {
  height: 6px;
  background: #f0f0f0;
  margin-bottom: 32px;
  border-radius: 3px;
  overflow: hidden;
}
.progress {
  height: 100%;
  background: linear-gradient(90deg, #1890ff, #36cfc9);
  transition: width 0.3s ease;
  border-radius: 3px;
}
.question-title {
  margin-bottom: 32px;
  font-size: 20px;
  font-weight: 600;
  color: #333;
  line-height: 1.5;
}
.options-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 40px;
}
.option-item {
  padding: 16px 24px;
  border: 2px solid #e8e8e8;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s;
  font-size: 16px;
  color: #555;
  background: white;
}
.option-item:hover {
  border-color: #1890ff;
  color: #1890ff;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(24, 144, 255, 0.1);
}
.option-item.active {
  background: #e6f7ff;
  border-color: #1890ff;
  color: #1890ff;
  font-weight: 600;
}
.actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 20px;
  border-top: 1px solid #f0f0f0;
  padding-top: 24px;
}
.counter {
  color: #999;
  font-size: 14px;
  background: #f5f5f5;
  padding: 4px 12px;
  border-radius: 12px;
}
.instruction-content {
  padding: 20px;
}
.intro-text {
  font-size: 16px;
  line-height: 1.8;
  color: #333;
  margin-bottom: 40px;
  white-space: pre-wrap;
}
.idea-text {
  font-size: 15px;
  line-height: 1.8;
  color: #555;
  background: #fffbe6;
  border-left: 4px solid #fa8c16;
  padding: 15px;
  margin-bottom: 40px;
  border-radius: 4px;
}
.start-action {
  text-align: center;
}
</style>
