<template>
  <div class="result-container">
    <a-card :title="resultName + ' 结果'" class="result-card">
      <template #extra>
        <a-button type="link" @click="router.push('/psych')">返回首页</a-button>
      </template>

      <div v-if="hasResult">
        <!-- Dynamic Result Component -->
        <component 
          :is="activeComponent" 
          :resultScore="resultScore" 
          :interpretation="interpretation"
          :resultName="resultName"
          :answers="answers"
          :counts="counts"
        />

        <!-- Common AI Analysis Section -->
        <div class="ai-section">
          <a-divider>AI 智能分析</a-divider>
          <div v-if="!summary && !isGenerating">
            <a-button type="primary" block @click="handleGenerateSummary">生成个性化分析报告</a-button>
          </div>
          <div v-else class="ai-content">
            <div v-if="isGenerating" class="generating">
              <a-spin />
              <span style="margin-left: 10px">AI 正在深入分析您的情况...</span>
            </div>
            <div v-else class="summary-text">
              <p v-html="formattedSummary"></p>
            </div>
          </div>
        </div>
      </div>

      <div v-else class="no-result">
        <a-result status="warning" title="未找到测试结果" sub-title="请先完成测试">
          <template #extra>
            <a-button type="primary" @click="router.push('/psych')">去测试</a-button>
          </template>
        </a-result>
      </div>

      <div class="disclaimer">
        <p>⚠️ 免责声明：本测试结果仅供参考，不构成医疗诊断建议。如果您感到严重不适，请寻求专业医生的帮助。</p>
      </div>
    </a-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, defineAsyncComponent } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { message } from 'ant-design-vue';
import { generateSummary } from '@/utils/llm';
import { marked } from 'marked';

// Dynamic Components
const HollandResult = defineAsyncComponent(() => import('./results/HollandResult.vue'));
const Scl90Result = defineAsyncComponent(() => import('./results/Scl90Result.vue'));
const NeoPirResult = defineAsyncComponent(() => import('./results/NeoPirResult.vue'));
const Pf16Result = defineAsyncComponent(() => import('./results/16pfResult.vue'));
const EpqResult = defineAsyncComponent(() => import('./results/EpqResult.vue'));
const EptResult = defineAsyncComponent(() => import('./results/EptResult.vue'));
const YbocsResult = defineAsyncComponent(() => import('./results/YbocsResult.vue'));
const CommonResult = defineAsyncComponent(() => import('./results/CommonResult.vue'));

const router = useRouter();
const route = useRoute();

const resultName = ref('');
const resultScore = ref<any>(0);
const interpretation = ref<any>(null);
const answers = ref<any[]>([]); // New
const counts = ref<Record<string, number> | null>(null); // New
const summary = ref('');
const isGenerating = ref(false);
const hasResult = ref(false);

const formattedSummary = computed(() => {
  return summary.value ? marked(summary.value) : '';
});

// Determine active component based on route param 'id'
const activeComponent = computed(() => {
  const testId = route.params.id as string;
  if (testId === 'h_sds') return HollandResult;
  if (testId === 'scl90') return Scl90Result;
  if (testId === 'neo_pi_r') return NeoPirResult;
  if (testId === '16pf') return Pf16Result;
  if (testId === 'epq_rsc') return EpqResult;
  if (testId === 'ept') return EptResult;
  if (testId === 'y_bocs') return YbocsResult;
  return CommonResult;
});

// Initialize data
const initData = () => {
  const state = history.state;
  const id = route.params.id as string;
  
  if (state && state.name && state.result !== undefined) {
    resultName.value = state.name;
    resultScore.value = state.result;
    interpretation.value = state.interpretation;
    answers.value = state.answers || [];
    counts.value = state.counts || null;
    hasResult.value = true;
  } else {
    // Fallback to localStorage
    const saved = localStorage.getItem('psych_result_' + id);
    if (saved) {
      try {
        const data = JSON.parse(saved);
        resultName.value = data.name;
        resultScore.value = data.result;
        interpretation.value = data.interpretation;
        answers.value = data.answers || [];
        counts.value = data.counts || null;
        hasResult.value = true;
      } catch (e) {
        console.error('Failed to parse saved result', e);
      }
    }
  }
};

initData();

const handleGenerateSummary = async () => {
  const userIntent = localStorage.getItem('user_intent');
  const apiKey = localStorage.getItem('ali_api_key');

  if (!userIntent || !apiKey) {
    message.warning('缺少必要信息（用户意图或 API Key），无法生成总结');
    return;
  }

  isGenerating.value = true;
  try {
    await generateSummary(
      userIntent,
      {
        name: resultName.value,
        score: resultScore.value,
        result: interpretation.value,
      },
      apiKey,
      (text) => {
        summary.value = text;
      }
    );
  } catch (error) {
    console.error(error);
    message.error('生成总结失败');
  } finally {
    isGenerating.value = false;
  }
};
</script>

<style scoped>
.result-container {
  padding: 40px 20px;
  min-height: calc(100vh - 64px);
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  display: flex;
  justify-content: center;
  align-items: flex-start;
}
.result-card {
  width: 100%;
  max-width: 900px;
  border-radius: 12px;
  box-shadow: 0 8px 30px rgba(0,0,0,0.1);
  :deep(.ant-card-head) {
    border-bottom: 1px solid #f0f0f0;
    padding: 24px;
    font-size: 20px;
    font-weight: 600;
  }
}
.ai-section {
  margin-top: 40px;
}
.ai-content {
  background: #f0f7ff;
  padding: 30px;
  border-radius: 12px;
  border: 1px solid #bae7ff;
  box-shadow: 0 4px 12px rgba(24, 144, 255, 0.05);
}
.generating {
  text-align: center;
  padding: 40px;
  color: #1890ff;
  font-size: 16px;
}
.summary-text {
  line-height: 1.8;
  color: #2c3e50;
  font-size: 16px;
}
.disclaimer {
  margin-top: 40px;
  padding: 24px;
  background: #fffbe6;
  border: 1px solid #ffe58f;
  border-radius: 8px;
  color: #d48806;
  font-size: 13px;
  text-align: center;
  line-height: 1.5;
}
</style>
