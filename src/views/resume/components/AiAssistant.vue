<script setup lang="ts">
import { ref, nextTick } from "vue";
import {
  CloseOutlined,
  SendOutlined,
  RobotOutlined,
} from "@ant-design/icons-vue";
import { useResumeStore } from "../../../store/useResumeStore";
import { sendToQwenAIDialogue } from "../../../api/qwenAPI";
import type { DialogueHistory } from "../../../types/aiDialogue";
import { marked } from "marked";
import { message } from "ant-design-vue";

const isOpen = ref(false);
const isLoading = ref(false);
const inputContent = ref("");
const chatContainer = ref<HTMLElement>();
const resumeStore = useResumeStore();

const messages = ref<DialogueHistory>([
  {
    role: "assistant",
    content:
      '你好！我是你的简历AI助手。你可以直接告诉我你想如何修改简历，例如："把我的邮箱改为 example@email.com" 或 "帮我润色一下自我评价"。',
  },
]);

const toggleChat = () => {
  isOpen.value = !isOpen.value;
  if (isOpen.value) {
    scrollToBottom();
  }
};

const scrollToBottom = async () => {
  await nextTick();
  if (chatContainer.value) {
    chatContainer.value.scrollTop = chatContainer.value.scrollHeight;
  }
};

const formatMessage = (content: string) => {
  // Hide JSON blocks in the UI to keep it clean, or keep them?
  // Let's keep a sanitized version or just render markdown
  return marked(content);
};

const handleSend = async () => {
  if (!inputContent.value.trim() || isLoading.value) return;

  const userMsg = inputContent.value.trim();
  messages.value.push({ role: "user", content: userMsg });
  inputContent.value = "";

  // Immediately show "Changing..." status
  messages.value.push({ role: "assistant", content: "正在更改..." });

  await scrollToBottom();
  isLoading.value = true;

  const currentResume = JSON.stringify(resumeStore.$state);
  const systemPrompt = `你是一个专业的简历修改助手。用户会告诉你如何修改简历。
当前简历的JSON数据如下：
${currentResume}

请根据用户的指令修改上述JSON数据。
IMPORTANT:
1. 如果用户请求修改数据，请返回修改后的 **完整** JSON数据。
2. 必须将JSON数据包裹在 \`\`\`json ... \`\`\` 代码块中。
3. 如果用户只是提问或闲聊，正常回答即可，不需要返回JSON。
4. 只修改用户提到的部分，保持其他部分不变。
5. 请使用中文回答。
`;

  const apiMessages: DialogueHistory = [
    { role: "system", content: systemPrompt },
    ...messages.value.filter(
      (m) =>
        m.role !== "system" &&
        m.content !== "正在更改..." &&
        m.content !== "好了"
    ),
  ];

  // We need to track the index of the "Changing..." message to update it later
  const processingMsgIndex = messages.value.length - 1;
  let fullResponseBuffer = "";

  try {
    await sendToQwenAIDialogue(apiMessages, (responseText, isComplete) => {
      // Buffer the response instead of updating UI immediately
      // Note: responseText from qwenAPI might be the *accumulated* text or delta.
      // Checking api implementation:
      // "self.postMessage({ ..., result: currentText })" -> It sends accumulated text.
      fullResponseBuffer = responseText;

      if (isComplete) {
        const jsonMatch = fullResponseBuffer.match(/```json\s*([\s\S]*?)```/);

        if (jsonMatch) {
          try {
            const jsonStr = jsonMatch[1];
            const newResumeData = JSON.parse(jsonStr);
            resumeStore.setResumeData(newResumeData);
            message.success("简历已更新！");

            // Update the message to "Done"
            messages.value[processingMsgIndex].content = "好了";
          } catch (e) {
            console.error("JSON Parse Error", e);
            // If JSON parse fails, maybe show the raw text or error?
            // Letting it fall through might be better or show error.
            messages.value[processingMsgIndex].content =
              "抱歉，修改失败 (JSON格式错误)。";
          }
        } else {
          // No JSON found, just a normal text reply.
          // Update the placeholder with the actual text.
          messages.value[processingMsgIndex].content = fullResponseBuffer;
        }
        scrollToBottom();
      }
    });
  } catch (error) {
    console.error("AI Error", error);
    messages.value[processingMsgIndex].content = "抱歉，出错了，请稍后再试。";
  } finally {
    isLoading.value = false;
    scrollToBottom();
  }
};
</script>

<template>
  <div class="ai-assistant-container">
    <!-- Floating Button -->
    <div class="fab" @click="toggleChat" :class="{ active: isOpen }">
      <close-outlined v-if="isOpen" />
      <robot-outlined v-else />
    </div>

    <!-- Chat Window -->
    <div class="chat-window" v-show="isOpen">
      <div class="chat-header">
        <span>AI 简历助手</span>
        <close-outlined class="close-icon" @click="toggleChat" />
      </div>

      <div class="chat-messages" ref="chatContainer">
        <div
          v-for="(msg, index) in messages"
          :key="index"
          :class="['message', msg.role]"
        >
          <div class="avatar" v-if="msg.role === 'assistant'">
            <robot-outlined />
          </div>
          <div class="content">
            <div v-html="formatMessage(msg.content)"></div>
          </div>
        </div>
        <div v-if="isLoading" class="message assistant">
          <div class="avatar"><robot-outlined /></div>
          <div class="content typing">
            <span>.</span><span>.</span><span>.</span>
          </div>
        </div>
      </div>

      <div class="chat-input-area">
        <a-textarea
          v-model:value="inputContent"
          placeholder="输入指令，如：'把我的电话改为 13800000000'"
          :auto-size="{ minRows: 1, maxRows: 4 }"
          @pressEnter.prevent="handleSend"
          :disabled="isLoading"
        />
        <a-button
          type="primary"
          shape="circle"
          @click="handleSend"
          :loading="isLoading"
          :disabled="!inputContent.trim()"
        >
          <template #icon><send-outlined /></template>
        </a-button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ai-assistant-container {
  position: fixed;
  bottom: 20px;
  right: 20px;
  z-index: 1000;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
    "Helvetica Neue", Arial, sans-serif;
}

.fab {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  background-color: var(--primary-color, #1890ff);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  transition: all 0.3s;
}

.fab:hover {
  transform: scale(1.1);
}

.fab.active {
  display: none; /* Hide FAB when chat is open, or maybe keep it as a toggle? Let's hide it and use window close button */
}

/* Actually, let's keep FAB hidden when open, relying on window X to close. 
   Or effectively transfrom FAB into the window origin. 
   Simple approach: Hide FAB when open. */

.chat-window {
  position: absolute;
  bottom: 60px; /* Above FAB position */
  right: 0;
  width: 350px;
  height: 500px;
  background-color: white;
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid #f0f0f0;
  animation: slideUp 0.3s ease-out;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.chat-header {
  height: 50px;
  background-color: var(--primary-color, #1890ff);
  color: white;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  font-weight: 600;
}

.close-icon {
  cursor: pointer;
  opacity: 0.8;
  transition: opacity 0.2s;
}

.close-icon:hover {
  opacity: 1;
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  background-color: #f5f7fa;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.message {
  display: flex;
  gap: 8px;
  max-width: 85%;
}

.message.user {
  align-self: flex-end;
  flex-direction: row-reverse;
}

.message.assistant {
  align-self: flex-start;
}

.avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: #e6f7ff;
  color: #1890ff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
}

.message.user .content {
  background-color: var(--primary-color, #1890ff);
  color: white;
  border-top-right-radius: 2px;
}

.message.assistant .content {
  background-color: white;
  color: #333;
  border-top-left-radius: 2px;
  border: 1px solid #e8e8e8;
}

.content {
  padding: 8px 12px;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.5;
  word-wrap: break-word;
}

.content :deep(p) {
  margin: 0;
}

.content :deep(pre) {
  background: #f0f0f0;
  padding: 8px;
  border-radius: 4px;
  overflow-x: auto;
  font-size: 12px;
}

.typing span {
  animation: blink 1.4s infinite both;
  font-size: 24px;
  line-height: 10px;
  margin: 0 1px;
}

.typing span:nth-child(2) {
  animation-delay: 0.2s;
}
.typing span:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes blink {
  0% {
    opacity: 0.2;
  }
  20% {
    opacity: 1;
  }
  100% {
    opacity: 0.2;
  }
}

.chat-input-area {
  padding: 12px;
  background-color: white;
  border-top: 1px solid #f0f0f0;
  display: flex;
  align-items: flex-end;
  gap: 8px;
}
</style>
