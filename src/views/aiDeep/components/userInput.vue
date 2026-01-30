<script lang="ts" setup>
import { inject, type Ref, ref, watch, computed } from "vue";
import { useResumeStore } from "../../../store";
import { toRef } from "vue";
import type { Project, WorkExperience } from "../../../types/resume";

const resumeStore = useResumeStore();
const resume = toRef(resumeStore, "$state");

interface ExperienceOption {
  label: string;
  value: string;
}

// Build options with IDs
const experienceOptions = computed(() => {
  const options: ExperienceOption[] = [];
  resume.value.projects.forEach((item) => {
    options.push({
      label: "项目: " + item.projectName,
      value: `project_${item.id}`,
    });
  });
  resume.value.workExperience.forEach((item) => {
    options.push({
      label: "工作: " + item.company,
      value: `work_${item.id}`,
    });
  });
  return options;
});

const selectedExperience = ref<string>();
const jd = inject<Ref<string>>("jd");
const resumeProject = inject<Ref<string>>("resumeProject");

// Helper to get current item
const currentItem = computed(() => {
  if (!selectedExperience.value) return null;
  const [type, idStr] = selectedExperience.value.split("_");
  const id = Number(idStr);

  if (type === "project") {
    return resume.value.projects.find((p) => p.id === id) || null;
  } else if (type === "work") {
    return resume.value.workExperience.find((w) => w.id === id) || null;
  }
  return null;
});

// Update resumeProject text when selection changes or store updates
const updateTextFromStore = () => {
  if (!currentItem.value || !resumeProject) return;

  let text = "";
  if ("projectName" in currentItem.value) {
    // Project
    const p = currentItem.value as Project;
    text = `项目简介：${p.briefIntroduction || ""}\n项目描述：${
      p.description || ""
    }`;
  } else {
    // Work
    const w = currentItem.value as WorkExperience;
    text = `公司名称：${w.company || ""}\n职位：${
      w.position || ""
    }\n工作内容：${w.description || ""}`;
  }

  // Only update if different to avoid cursor jumps or loops
  if (resumeProject.value !== text) {
    resumeProject.value = text;
  }
};

// Watch for selection change
watch(selectedExperience, () => {
  updateTextFromStore();
});

// Watch for store changes (deep) to keep text in sync
watch(
  () => currentItem.value,
  () => {
    updateTextFromStore();
  },
  { deep: true }
);

// Parse text and update store
const handleTextChange = () => {
  if (!currentItem.value || !resumeProject) return;

  const text = resumeProject.value;

  if ("projectName" in currentItem.value) {
    // Project
    // Simple parsing based on prefixes
    const introMatch = text.match(/项目简介：(.*?)(?=\n项目描述：|$)/s);
    const descMatch = text.match(/项目描述：(.*)/s);

    const newIntro = introMatch ? introMatch[1].trim() : "";
    const newDesc = descMatch ? descMatch[1].trim() : "";

    const p = currentItem.value as Project;
    if (p.briefIntroduction !== newIntro || p.description !== newDesc) {
      p.briefIntroduction = newIntro;
      p.description = newDesc;
      resumeStore.saveToLocalStorage();
    }
  } else {
    // Work
    // Work parsing
    const companyMatch = text.match(/公司名称：(.*?)(?=\n职位：|$)/s);
    const posMatch = text.match(/职位：(.*?)(?=\n工作内容：|$)/s);
    const descMatch = text.match(/工作内容：(.*)/s);

    // Note: Company and Position are usually short inputs, but if edited here we sync them.
    // However, userInput text area might be mainly for description.
    // But let's support what we display.

    const w = currentItem.value as WorkExperience;
    if (companyMatch) w.company = companyMatch[1].trim();
    if (posMatch) w.position = posMatch[1].trim();
    if (descMatch) w.description = descMatch[1].trim();
    resumeStore.saveToLocalStorage();
  }
};

// Watch existing resumeProject for user edits
// We use a watch here because a-textarea v-model updates the ref directly.
if (resumeProject) {
  watch(resumeProject, () => {
    // Debounce could be good, but for now direct sync
    handleTextChange();
  });
}

// Initial sync if possible
// We might want to auto-select the first one if available?
// Leave as is for now.
</script>

<template>
  <div class="data-input">
    <div class="input-section">
      <div class="input-header">
        岗位 JD<span style="font-size: 12px">（岗位要求）</span>
      </div>
      <a-textarea
        v-model:value="jd"
        placeholder="请输入岗位 JD..."
        class="custom-textarea"
      />
    </div>
    <!-- 选项框-用户可以选择一段经历来进行问答 -->
    <div class="select-section">
      <div class="input-header">
        选择经历<span style="font-size: 12px">（选择一段经历拷打）</span>
      </div>
      <a-select
        v-model:value="selectedExperience"
        placeholder="请选择经历"
        :options="experienceOptions"
      />
    </div>
    <div class="input-section" id="input-value">
      <div class="input-header">
        经历<span style="font-size: 12px">（建议一次深挖一段经历即可）</span>
      </div>
      <a-textarea
        v-model:value="resumeProject"
        placeholder="请输入项目/实习/工作经历..."
        class="custom-textarea"
      />
    </div>
  </div>
</template>

<style scoped>
.data-input {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px;
  background: var(--bg-card-color);
}

.select-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
}

.input-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
}

.input-header {
  font-size: 16px;
  font-weight: 500;
  color: var(--text-color);
  padding: 0 4px;
}

:deep(.custom-textarea) {
  flex: 1;
  display: flex;
  background: var(--chat-input-bg);
  border-color: var(--chat-border);
  border-radius: 8px;
  transition: all 0.3s;
}

:deep(.custom-textarea:hover) {
  border-color: var(--color-4);
}

:deep(.custom-textarea:focus) {
  border-color: var(--color-4);
  box-shadow: 0 0 0 2px rgba(var(--color-4-rgb), 0.1);
}

:deep(.ant-input) {
  background: var(--chat-input-bg);
  color: var(--text-color);
  font-size: 14px;
  line-height: 1.6;
  resize: none;
  overflow-y: auto;
  height: 100% !important;
  min-height: unset !important;
}

:deep(.ant-input::placeholder) {
  color: var(--chat-placeholder);
}

:deep(.ant-input::-webkit-scrollbar) {
  width: 6px;
}

:deep(.ant-input::-webkit-scrollbar-track) {
  background: transparent;
}

:deep(.ant-input::-webkit-scrollbar-thumb) {
  background: var(--chat-border);
  border-radius: 3px;
}

:deep(.ant-input::-webkit-scrollbar-thumb:hover) {
  background: var(--color-6);
}
</style>
