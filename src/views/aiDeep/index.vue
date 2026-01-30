<script setup lang="ts">
// import { ref } from 'vue';
import { ref, provide, onMounted, onUnmounted } from "vue";
import userInput from './components/userInput.vue';
import AIChat from './components/AIChat.vue';

//子组件之间通信 jd 以及 简历数据
const resumeProject = ref<string>("");
const jd = ref<string>("");

defineOptions({
  name: "aiDeep"  // keep-alive需要
});


provide("resumeProject", resumeProject);
provide("jd", jd);

const aiChatRef = ref<InstanceType<typeof AIChat> | null>(null);
const inputRef = ref<InstanceType<typeof userInput> | null>(null);

// Mobile optimization
const isMobile = ref(false);
const activeTab = ref<'chat' | 'input'>('input'); // Default to input on mobile so user sees form first? Or chat? Maybe input is better to start.

const checkMobile = () => {
  isMobile.value = window.innerWidth <= 768;
};

onMounted(() => {
  checkMobile();
  window.addEventListener('resize', checkMobile);
});

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile);
});

</script>

<template>
  <div class="ai-deep-page">
    <!-- Mobile Tab Switcher -->
    <div class="mobile-tabs" v-if="isMobile">
      <div 
        class="tab-item" 
        :class="{ active: activeTab === 'input' }"
        @click="activeTab = 'input'"
      >
        <span>1.信息输入</span>
      </div>
      <div 
        class="tab-item" 
        :class="{ active: activeTab === 'chat' }"
        @click="activeTab = 'chat'"
      >
        <span>2.AI对话</span>
      </div>
    </div>

    <div class="main-box">
      <!-- Chat Section -->
      <div class="left" ref="left" v-show="!isMobile || activeTab === 'chat'">
        <AIChat ref="aiChatRef" />
      </div>
      
      <!-- Input Section -->
      <div class="right" ref="right" v-show="!isMobile || activeTab === 'input'">
        <userInput ref="inputRef" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.ai-deep-page {
  height: calc(100vh - 64px); /* Subtract header */
  display: flex;
  flex-direction: column;
}

.main-box {
  border-radius: 20px;
  background-color: var(--bg-card-color);
  margin: 30px auto;
  box-shadow: 0 2px 17px 0 rgba(53, 53, 53, 0.1);
  padding: 5px;
  display: flex;
  max-width: 80vw;
  height: 85vh; /* Standard height on desktop */
}

.left {
  flex: 1;
  padding: 10px;
  overflow: hidden; /* Ensure chat doesn't overflow container */
}

.right {
  width: 30%;
  min-width: 250px;
}

/* Mobile Tabs Styles */
.mobile-tabs {
  display: flex;
  width: 100%;
  height: 40px;
  background-color: var(--bg-card-color);
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
  margin-bottom: 10px;
  flex-shrink: 0;
}

.tab-item {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  font-weight: 500;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  color: var(--text-color);
  transition: all 0.3s;
}

.tab-item.active {
  color: var(--primary-color);
  border-bottom-color: var(--primary-color);
  background-color: rgba(22, 119, 255, 0.05);
}

@media (max-width: 768px) {
  .ai-deep-page {
    height: calc(100vh - 100px); /* Adjust for header and padding, rough estimate */
  }

  .main-box {
    flex-direction: column;
    height: 100%; /* Take remaining height */
    min-height: 0; /* Remove min-height */
    margin: 0;
    max-width: 100vw;
    border-radius: 0; /* Full width */
    width: 100%;
    box-shadow: none; /* Cleaner look on mobile */
    background: transparent;
  }

  .left, .right {
    width: 100%;
    flex: 1; /* Take full height */
    height: 100%;
    
    /* Ensure internal components scroll, not the page */
    display: flex;
    flex-direction: column; 
    overflow: hidden;
    padding: 0;
  }

  .right {
    margin-top: 0;
  }
}
</style>
