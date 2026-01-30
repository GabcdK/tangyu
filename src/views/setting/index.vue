<template>
  <div class="settings-container">
    <a-card class="settings-card" :bordered="false">
      <h2 class="title">必要设置</h2>

      <!-- 说明文字 -->
      <p class="tips">
        注意：此处调用接口使用的是 OpenAI 的接口格式
        （换言之，只要你的大模型接口厂商使用的是 OpenAI 格式，你填入都能正常调用接口）
        <span style="color:red">默认值不会改请不要动！！要是完全不会，就只填apikey就行了，点击链接前往获取key，填入即可</span>
      </p>

      <div class="input-group">
        <label>外观设置</label>
        <div class="theme-switch-wrapper">
          <span>{{ settingsStore.isDark ? '深色模式' : '浅色模式' }}</span>
          <a-switch 
            :checked="settingsStore.isDark" 
            checked-children="黑" 
            un-checked-children="白"
            @change="settingsStore.toggleTheme" 
          />
        </div>
      </div>

      <div class="input-group">
        <label for="api-url">大模型名称<span style="color:red">（不懂勿改）</span></label>
        <a-input id="api-url" v-model:value="settingsStore.modelName" placeholder="请输入模型名称" />
        <p class="tips">
          如果不会配置，请勿修改，默认为"qwen-turbo" 
          <a href="https://bailian.console.aliyun.com/#/model-market" target="_blank">
            查看阿里百炼模型大全
          </a>。
        </p>
      </div>

      <div class="input-group">
        <label for="api-key">API Key（使用大模型）</label>
        <a-input id="api-key" v-model:value="settingsStore.aliApiKey" placeholder="请输入 API Key" />
        <p class="tips">
          请填写 API Key 用于调用 AI 模型。如果下面使用的默认地址，请前往阿里云获取
          <a href="https://bailian.console.aliyun.com/?apiKey=1#/api-key" target="_blank">阿里云百炼 API Key</a>。
        </p>
      </div>

      <div class="input-group">
        <label for="api-url">API URL<span style="color:red">（不懂勿改）</span></label>
        <a-input id="api-url" v-model:value="settingsStore.aliApiUrl" placeholder="请输入 API URL" />
        <p class="tips">
          请填写 API URL，用于调用 AI 模型。
          https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions
          （阿里云百炼 API Key）。
          <a href="https://help.aliyun.com/zh/model-studio/developer-reference/use-qwen-by-calling-api" target="_blank">
            查看阿里百炼官方文档
          </a>。
        </p>
      </div>
    </a-card>
  </div>
</template>

<script setup lang="ts">
import { useSettingsStore } from '../../store/useSettingsStore';
const settingsStore = useSettingsStore();
</script>

<style scoped>
.settings-container {
  display: flex;
  justify-content: center;
  padding: 40px 20px;
}

.settings-card {
  width: 100%;
  max-width: 600px;
  background: var(--card-color);
  padding: 24px;
  border-radius: 12px;
  box-shadow: 0 6px 15px rgba(0, 0, 0, 0.1);
  color: var(--text-color);
}

.title {
  font-size: 22px;
  font-weight: bold;
  margin-bottom: 24px;
  text-align: center;
  color: var(--primary-color);
}

.input-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 20px;
}

label {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 4px;
  color: var(--text-color);
}

.tips {
  font-size: 13px;
  background: rgba(0, 0, 0, 0.05);
  padding: 10px;
  border-radius: 8px;
  color: var(--text-color-secondary);
  line-height: 1.5;
  text-align: justify;
}

.tips a {
  color: var(--primary-color);
  font-weight: 600;
  text-decoration: none;
  transition: color 0.3s;
}

.tips a:hover {
  color: var(--primary-color-hover);
  text-decoration: underline;
}

.theme-switch-wrapper {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
  background: rgba(0,0,0,0.02);
  border-radius: 8px;
  border: 1px solid rgba(0,0,0,0.05);
}
</style>
