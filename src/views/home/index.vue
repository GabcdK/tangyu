<template>
  <div class="home-container">
    <div class="hero-section">
      <div class="content-wrapper">
        <h1 class="title">AI 智能简历生成器</h1>
        <p class="subtitle">一句话描述你的经历，AI 帮你生成专业简历</p>
        
        <div class="input-area">
          <a-textarea
            v-model:value="userDescription"
            placeholder="例如：我是一名数字媒体技术专业的学生，担任班级助教，积极参与学生会工作及各类校园实践活动..."
            :auto-size="{ minRows: 4, maxRows: 8 }"
            class="description-input"
            @pressEnter="handleGenerate"
          />
          
          <div class="action-bar">
             <a-button type="primary" size="large" class="generate-btn" :loading="isGenerating" @click="handleGenerate">
              <template #icon>
                 <thunderbolt-outlined />
              </template>
              立即生成简历
            </a-button>
          </div>
        </div>

        <div class="features">
          <div class="feature-item">
            <rocket-outlined class="icon" />
            <span>智能解析经历</span>
          </div>
          <div class="feature-item">
            <file-done-outlined class="icon" />
            <span>自动填充排版</span>
          </div>
          <div class="feature-item">
            <edit-outlined class="icon" />
            <span>支持二次编辑</span>
          </div>
        </div>
      </div>
    </div>
    
    <!-- Loading Overlay -->
    <div v-if="isGenerating" class="loading-overlay">
      <div class="loading-content">
        <a-spin size="large" />
        <p class="loading-text">{{ progressText }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { message } from 'ant-design-vue';
import { ThunderboltOutlined, RocketOutlined, FileDoneOutlined, EditOutlined } from '@ant-design/icons-vue';
import { useResumeStore } from '@/store/useResumeStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { generateResume } from '@/utils/llm';
import { resumeTemplate } from '@/data/resumeDataTemplate';
import { initWeChatShare } from '@/utils/wechat';

onMounted(() => {
  initWeChatShare()
})

const router = useRouter();
const resumeStore = useResumeStore();
const settingsStore = useSettingsStore();

const userDescription = ref('');
const isGenerating = ref(false);
const progressText = ref('AI 正在思考中...');

const handleGenerate = async () => {
  const apiKey = settingsStore.aliApiKey;
  if (!apiKey) {
    message.warning('请先配置 API Key');
    router.push('/setting');
    return;
  }

  if (!userDescription.value.trim()) {
    message.warning('请描述你的经历');
    return;
  }

  isGenerating.value = true;
  progressText.value = '正在连接 AI 大脑...';

  try {
    const generatedData = await generateResume(
      userDescription.value,
      resumeTemplate,
      apiKey,
      (_text: string) => {
        // Simple progress update, maybe just show dots or a specific message
        // Since we are waiting for JSON, the text chunk might be partial JSON, which isn't very readable.
        // So we might just update a status indicator or keep it simple.
        progressText.value = '正在生成简历内容...';
      }
    );

    resumeStore.setResumeData(generatedData);
    message.success('简历生成成功！');
    router.push('/editor');
  } catch (error: any) {
    console.error(error);
    message.error(error.message || '生成失败，请重试');
  } finally {
    isGenerating.value = false;
  }
};
</script>

<style scoped>
.home-container {
  height: calc(100vh - 106px); /* Subtract header height */
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  position: relative;
  overflow: hidden; /* Hide overflow to prevent scrollbars */
  box-sizing: border-box; /* Ensure padding doesn't affect width */
}

.hero-section {
  width: 100%;
  max-width: 900px;
  text-align: center;
  z-index: 1;
}

.title {
  font-size: 3.5rem;
  font-weight: 800;
  color: #2c3e50;
  margin-bottom: 1rem;
  letter-spacing: -1px;
  background: linear-gradient(to right, #2c3e50, #3498db);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: fadeInDown 0.8s ease-out;
}

.subtitle {
  font-size: 1.5rem;
  color: #57606f;
  margin-bottom: 3rem;
  animation: fadeInUp 0.8s ease-out 0.2s backwards;
}

.input-area {
  background: rgba(255, 255, 255, 0.9);
  padding: 30px;
  border-radius: 20px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.1);
  backdrop-filter: blur(10px);
  animation: fadeInUp 0.8s ease-out 0.4s backwards;
  transition: transform 0.3s ease;
}

.input-area:hover {
  transform: translateY(-5px);
}

.description-input {
  border: 2px solid #e1e8ed;
  border-radius: 12px;
  font-size: 1.1rem;
  padding: 15px;
  margin-bottom: 20px;
  transition: all 0.3s;
}

.description-input:focus {
  border-color: #3498db;
  box-shadow: 0 0 0 3px rgba(52, 152, 219, 0.1);
}

.action-bar {
  display: flex;
  justify-content: flex-end;
}

.generate-btn {
  height: 50px;
  padding: 0 40px;
  font-size: 1.2rem;
  border-radius: 25px;
  background: linear-gradient(to right, #3498db, #2980b9);
  border: none;
  box-shadow: 0 4px 15px rgba(52, 152, 219, 0.3);
  transition: all 0.3s;
}

.generate-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(52, 152, 219, 0.4);
}

.features {
  display: flex;
  justify-content: center;
  gap: 40px;
  margin-top: 50px;
  animation: fadeInUp 0.8s ease-out 0.6s backwards;
}

.feature-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: #57606f;
  font-weight: 500;
}

.icon {
  font-size: 24px;
  color: #3498db;
  background: #fff;
  padding: 15px;
  border-radius: 50%;
  box-shadow: 0 4px 10px rgba(0,0,0,0.05);
}

.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.9);
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(5px);
}

.loading-content {
  text-align: center;
}

.loading-text {
  margin-top: 20px;
  font-size: 1.2rem;
  color: #2c3e50;
  font-weight: 500;
}

@keyframes fadeInDown {
  from { opacity: 0; transform: translateY(-30px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(30px); }
  to { opacity: 1; transform: translateY(0); }
}

/* Mobile Adaptation */
@media (max-width: 768px) {
  .title { font-size: 2.5rem; }
  .subtitle { font-size: 1.2rem; }
  /* Keep features in a row, reduce gap and font size */
  .features { 
    flex-direction: row; 
    gap: 10px; 
    margin-top: 30px;
    flex-wrap: wrap; /* allow wrap if screen is extremely small, or just nowrap */
    justify-content: space-around;
  }
  .feature-item {
    font-size: 12px; /* Smaller text */
    flex: 1;
    text-align: center;
  }
  .icon {
    font-size: 20px;
    padding: 10px;
  }
  .input-area { padding: 20px; }
}
</style>
