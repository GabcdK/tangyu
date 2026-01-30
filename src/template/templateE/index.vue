<template>
  <div class="resume-container" :style="resumeStyle">
    <!-- Header Section with Background -->
    <header class="resume-header">
      <div class="header-content">
        <h1 class="name">{{ resume.personalInfo.name }}</h1>
        <div class="job-title" v-if="resume.personalInfo.applicationPosition">
          {{ resume.personalInfo.applicationPosition }}
        </div>
        <div class="contact-info">
          <span v-if="resume.personalInfo.phone">{{
            resume.personalInfo.phone
          }}</span>
          <span v-if="resume.personalInfo.email">
            | {{ resume.personalInfo.email }}</span
          >
          <span v-if="resume.personalInfo.age">
            | {{ resume.personalInfo.age }}岁</span
          >
          <span v-if="resume.personalInfo.university">
            | {{ resume.personalInfo.university }}</span
          >
        </div>
      </div>
      <div class="header-avatar" v-if="resume.personalInfo.avatar">
        <img :src="resume.personalInfo.avatar" alt="Avatar" />
      </div>
    </header>

    <!-- Content Columns -->
    <div class="resume-body">
      <!-- Main Content -->
      <main class="main-column">
        <!-- Education -->
        <section class="section-block" v-if="resume.education.length">
          <h2 class="section-title">教育经历</h2>
          <div class="item" v-for="edu in resume.education" :key="edu.id">
            <div class="item-header">
              <span class="bold">{{ edu.school }}</span>
              <span>{{ edu.startDate }} - {{ edu.endDate || "至今" }}</span>
            </div>
            <div>{{ edu.major }} | {{ edu.degree }}</div>
          </div>
        </section>

        <!-- Work Experience -->
        <section class="section-block" v-if="resume.workExperience.length">
          <h2 class="section-title">工作经历</h2>
          <div
            class="item"
            v-for="work in resume.workExperience"
            :key="work.id"
          >
            <div class="item-header">
              <span class="bold">{{ work.company }}</span>
              <span>{{ work.startDate }} - {{ work.endDate || "至今" }}</span>
            </div>
            <div class="position">{{ work.position }}</div>
            <div class="description">
              <ul>
                <li
                  v-for="(desc, i) in work.description.split('\n')"
                  :key="i"
                  v-html="marked(desc)"
                ></li>
              </ul>
            </div>
          </div>
        </section>

        <!-- Projects -->
        <section class="section-block" v-if="resume.projects.length">
          <h2 class="section-title">项目经历</h2>
          <div class="item" v-for="proj in resume.projects" :key="proj.id">
            <div class="item-header">
              <span class="bold">{{ proj.projectName }}</span>
              <span>{{ proj.startDate }} - {{ proj.endDate || "至今" }}</span>
            </div>
            <div class="role">角色: {{ proj.role }}</div>
            <div
              class="project-brief"
              v-html="marked(proj.briefIntroduction)"
            ></div>
            <div class="description">
              <ul>
                <li
                  v-for="(desc, i) in proj.description.split('\n')"
                  :key="i"
                  v-html="marked(desc)"
                ></li>
              </ul>
            </div>
          </div>
        </section>
      </main>

      <!-- Sidebar (Right) -->
      <aside class="side-column">
        <!-- Skills -->
        <section class="section-block" v-if="resume.skills.length">
          <h2 class="section-title">技能特长</h2>
          <ul class="skill-list">
            <li
              v-for="skill in resume.skills"
              :key="skill.id"
              v-html="marked(skill.skillName)"
            ></li>
          </ul>
        </section>

        <!-- Honors -->
        <section class="section-block" v-if="resume.honors.length">
          <h2 class="section-title">荣誉奖项</h2>
          <ul class="honor-list">
            <li
              v-for="honor in resume.honors"
              :key="honor.id"
              v-html="marked(honor.honorName)"
            ></li>
          </ul>
        </section>

        <!-- Summary -->
        <section class="section-block" v-if="resume.summary">
          <h2 class="section-title">自我评价</h2>
          <div class="summary-text" v-html="marked(resume.summary)"></div>
        </section>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useResumeStore } from "../../store/useResumeStore";
import { computed, onMounted, watch } from "vue";
import { marked } from "marked";

const resumeStore = useResumeStore();
const resume = computed(() => resumeStore.$state);

const resumeStyle = computed(() => ({
  "--theme-color": resume.value.resumeSetting.themeColor1 || "#2c3e50",
  "--text-color": "#333",
  fontSize: `${resume.value.resumeSetting.fontSize}px`,
}));

onMounted(() => {
  document.documentElement.style.fontSize = `${resume.value.resumeSetting.fontSize}px`;
});

watch(
  () => resume.value.resumeSetting.fontSize,
  (newSize) => {
    document.documentElement.style.fontSize = `${newSize}px`;
  }
);
</script>

<style scoped>
ul,li,ol{
  padding: 0;
  margin: 0;
  list-style: none;
}

.resume-container {
  max-width: 960px;
  background: white;
  min-height: 1160px;
  font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
  color: #333;
}

.resume-header {
  background-color: var(--theme-color);
  color: white;
  padding: 40px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-content h1 {
  margin: 0;
  font-size: 2.5em;
  font-weight: 700;
  color: white;
}

.job-title {
  font-size: 1.2em;
  opacity: 0.9;
  margin-top: 5px;
}

.contact-info {
  margin-top: 15px;
  font-size: 0.9em;
  opacity: 0.8;
}

.header-avatar img {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  border: 4px solid rgba(255, 255, 255, 0.3);
  object-fit: cover;
}

.resume-body {
  display: flex;
  padding: 30px 40px;
  gap: 30px;
}

.main-column {
  flex: 2;
}

.side-column {
  flex: 1;
  padding-left: 30px;
  border-left: 1px solid #eee;
}

.section-block {
  margin-bottom: 30px;
}

.section-title {
  font-size: 1.2em;
  color: var(--theme-color);
  border-bottom: 2px solid var(--theme-color);
  padding-bottom: 5px;
  margin-bottom: 15px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.item {
  margin-bottom: 20px;
}

.item-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 5px;
}

.bold {
  font-weight: bold;
  font-size: 1.1em;
}

.position,
.role {
  font-style: italic;
  color: #666;
  margin-bottom: 5px;
}

.summary-text {
  line-height: 1.6;
}
</style>
