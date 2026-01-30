<template>
  <div class="psych-container">
    <a-card title="智能导测" class="psych-card">
      <a-form layout="vertical">

        
        <a-form-item label="我想测...">
          <a-textarea 
            v-model:value="userInput" 
            placeholder="例如：我最近学习状态不好，想做个职业规划；或者我觉得最近压力很大，想测测心理健康..." 
            :rows="5" 
          />
        </a-form-item>

        <a-form-item>
          <a-button type="primary" block size="large" :loading="isAnalyzing" @click="handleAnalyze">
            开始分析
          </a-button>
        </a-form-item>
      </a-form>

      <div v-if="isAnalyzing" class="loading-state">
        <a-spin size="large" />
        <div style="margin-top: 8px">{{ analysisProgress }}</div>
      </div>

      <div class="test-list">
        <div class="list-title">支持的测试项目：</div>
        <div class="tags-container">
          <a-tag 
            v-for="item in list" 
            :key="item.path" 
            color="blue" 
            class="item-tag"
            @click="handleTagClick(item)"
          >
            {{ item.name }}
          </a-tag>
        </div>
      </div>
    </a-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { message, Modal } from 'ant-design-vue';
import axios from 'axios';
import { analyzeIntent } from '@/utils/llm';
import { useSettingsStore } from '@/store/useSettingsStore';

interface ListItem {
  name: string;
  path: string;
  introduction: string[];
}

const router = useRouter();
const settingsStore = useSettingsStore();

const list = ref<ListItem[]>([]);
const userInput = ref('');
// apiKey is now managed by settingsStore
const isAnalyzing = ref(false);
const analysisProgress = ref('');

onMounted(async () => {
  try {
    // 获取列表数据
    const res = await axios.get(import.meta.env.BASE_URL + 'api/list.json');
    if (res.data) {
      list.value = res.data;
    }
  } catch (error) {
    message.error('无法获取测试列表数据');
    console.error(error);
  }
});

const handleTagClick = (item: ListItem) => {
  router.push(`/psych/scale/${item.path}`);
};

const handleAnalyze = async () => {
  const apiKey = settingsStore.aliApiKey;
  
  if (!apiKey) {
    message.warning('请先在“网站配置”中设置阿里云 API Key');
    router.push('/setting'); // Redirect to settings if missing
    return;
  }
  if (!userInput.value) {
    message.warning('请输入你想测试的内容');
    return;
  }
  if (list.value.length === 0) {
    message.warning('正在加载数据，请稍后...');
    return;
  }

  // localStorage handling is done by store, but llm util might need it or we pass it directly
  // The original code set it to localStorage, which the store also does.
  
  isAnalyzing.value = true;
  analysisProgress.value = '正在分析...';

  try {
    const path = await analyzeIntent(userInput.value, list.value, apiKey, (text: string) => {
      analysisProgress.value = text;
    });

    if (path) {
      localStorage.setItem('user_intent', userInput.value);
      message.success('找到匹配的测试！');
      setTimeout(() => {
        router.push(`/psych/scale/${path}`);
      }, 1000);
    } else {
      message.error('未找到匹配的测试，请尝试更详细的描述。');
    }
  } catch (error: any) {
    console.error(error);
    Modal.error({
      title: '错误',
      content: error.message || '分析过程中出错',
    });
  } finally {
    isAnalyzing.value = false;
  }
};
</script>

<style scoped>
.psych-container {
  padding: 40px 20px;
  min-height: calc(100vh - 64px);
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.psych-card {
  max-width: 800px;
  width: 100%;
  margin: 0 auto;
  border-radius: 12px;
  box-shadow: 0 8px 30px rgba(0,0,0,0.1);
  :deep(.ant-card-head) {
    border-bottom: 1px solid #f0f0f0;
    padding: 24px;
    font-size: 18px;
    font-weight: 600;
  }
}
.loading-state {
  margin-top: 30px;
  text-align: center;
  color: #666;
  display: flex;
  flex-direction: column;
  align-items: center;
  background: rgba(255,255,255,0.5);
  padding: 40px;
  border-radius: 8px;
}
.test-list {
  margin-top: 40px;
}
.list-title {
  margin-bottom: 16px;
  color: #666;
  font-size: 14px;
  font-weight: 500;
}
.tags-container {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.item-tag {
  cursor: pointer;
  padding: 6px 16px;
  border-radius: 20px;
  transition: all 0.3s;
  font-size: 14px;
  border: none;
  background: #e6f7ff;
  color: #1890ff;
}
.item-tag:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(24, 144, 255, 0.2);
  background: #1890ff;
  color: white;
}
</style>
