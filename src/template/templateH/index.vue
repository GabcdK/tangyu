<template>
  <div class="resume-container" :style="resumeStyle">
    <div class="left-col">
      <div class="profile-box">
        <div class="avatar-circle" v-if="resume.personalInfo.avatar">
          <img :src="resume.personalInfo.avatar" />
        </div>
        <h1 class="name">{{ resume.personalInfo.name }}</h1>
        <div class="position">{{ resume.personalInfo.applicationPosition }}</div>
      </div>

      <div class="contact-box">
        <div class="c-item" v-if="resume.personalInfo.phone">
          {{ resume.personalInfo.phone }}
        </div>
        <div class="c-item" v-if="resume.personalInfo.email">
          {{ resume.personalInfo.email }}
        </div>
        <div class="c-item" v-if="resume.personalInfo.university">
          {{ resume.personalInfo.university }}
        </div>
      </div>

      <div class="left-section" v-if="resume.skills.length">
        <div class="left-title">SKILLS</div>
        <div class="skills-cloud">
          <span
            class="skill-pill"
            v-for="skill in resume.skills"
            :key="skill.id"
            v-html="marked(skill.skillName)"
          ></span>
        </div>
      </div>

      <div class="left-section" v-if="resume.honors.length">
        <div class="left-title">HONORS</div>
        <ul class="left-list">
          <li
            v-for="honor in resume.honors"
            :key="honor.id"
            v-html="marked(honor.honorName)"
          ></li>
        </ul>
      </div>
    </div>

    <div class="right-col">
      <section class="section" v-if="resume.summary">
        <div class="icon-title">
          <span class="icon">💡</span>
          <h2>关于我</h2>
        </div>
        <p class="text-content" v-html="marked(resume.summary)"></p>
      </section>

      <section class="section" v-if="resume.workExperience.length">
        <div class="icon-title">
          <span class="icon">💼</span>
          <h2>工作经历</h2>
        </div>
        <div class="timeline">
          <div
            class="t-item"
            v-for="work in resume.workExperience"
            :key="work.id"
          >
            <div class="t-dot"></div>
            <div class="t-content">
              <div class="t-header">
                <span class="t-title">{{ work.company }}</span>
                <span class="t-date"
                  >{{ work.startDate }} - {{ work.endDate }}</span
                >
              </div>
              <div class="t-subtitle">{{ work.position }}</div>
              <div class="t-desc">
                <ul>
                  <li
                    v-for="(line, i) in work.description.split('\n')"
                    :key="i"
                    v-html="marked(line)"
                  ></li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="section" v-if="resume.projects.length">
        <div class="icon-title">
          <span class="icon">🚀</span>
          <h2>项目经验</h2>
        </div>
        <div class="timeline">
          <div class="t-item" v-for="proj in resume.projects" :key="proj.id">
            <div class="t-dot"></div>
            <div class="t-content">
              <div class="t-header">
                <span class="t-title">{{ proj.projectName }}</span>
                <span class="t-date"
                  >{{ proj.startDate }} - {{ proj.endDate }}</span
                >
              </div>
              <div class="t-subtitle">{{ proj.role }}</div>
              <div
                class="t-text"
                v-if="proj.briefIntroduction"
                v-html="marked(proj.briefIntroduction)"
              ></div>
              <div class="t-desc">
                <ul>
                  <li
                    v-for="(line, i) in proj.description.split('\n')"
                    :key="i"
                    v-html="marked(line)"
                  ></li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="section" v-if="resume.education.length">
        <div class="icon-title">
          <span class="icon">🎓</span>
          <h2>教育背景</h2>
        </div>
        <div class="edu-item" v-for="edu in resume.education" :key="edu.id">
          <div class="edu-head">
            <strong>{{ edu.school }}</strong>
            <span>{{ edu.startDate }} - {{ edu.endDate }}</span>
          </div>
          <div>{{ edu.major }} | {{ edu.degree }}</div>
        </div>
      </section>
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
  '--theme-color': resume.value.resumeSetting.themeColor1 || '#ff6b6b',
  '--sub-theme': resume.value.resumeSetting.themeColor2 || '#4ecdc4',
  fontSize: `${resume.value.resumeSetting.fontSize}px`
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
li {
  list-style-type: none;
}
.resume-container {
  display: flex;
  max-width: 960px;
  min-height: 1160px;
  background: white;
  font-family: "Poppins", sans-serif;
  overflow: hidden;
}

.left-col {
  width: 35%;
  background: #2d2d2d; /* Dark background */
  color: white;
  padding: 40px 30px;
  position: relative;
}

.left-col::after {
  content: "";
  position: absolute;
  top: 0;
  right: 0;
  width: 10px;
  height: 100%;
  background: linear-gradient(to bottom, var(--theme-color), var(--sub-theme));
}

.profile-box {
  text-align: center;
  margin-bottom: 40px;
}

.avatar-circle img {
  width: 130px;
  height: 130px;
  border-radius: 50%;
  border: 5px solid var(--theme-color);
  object-fit: cover;
  margin-bottom: 20px;
}

.name {
  font-size: 1.8em;
  margin: 10px 0;
  font-weight: 700;
  letter-spacing: 1px;
}

.position {
  color: var(--sub-theme);
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 2px;
  font-size: 0.9em;
}

.contact-box {
  margin-bottom: 40px;
  text-align: center;
  font-size: 0.9em;
  opacity: 0.9;
}

.c-item {
  margin-bottom: 8px;
}

.left-title {
  font-weight: bold;
  letter-spacing: 2px;
  margin-bottom: 15px;
  border-bottom: 2px solid #555;
  padding-bottom: 5px;
  color: var(--theme-color);
}

.skill-pill {
  display: inline-block;
  background: rgba(255, 255, 255, 0.1);
  padding: 4px 10px;
  margin: 3px;
  border-radius: 12px;
  font-size: 0.85em;
}

.left-list {
  padding-left: 15px;
  font-size: 0.9em;
  line-height: 1.6;
  list-style-type: disc;
}

.right-col {
  flex: 1;
  padding: 40px;
  color: #333;
}

.icon-title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
  color: #2d2d2d;
}

.icon {
  font-size: 1.5em;
}

.icon-title h2 {
  margin: 0;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.section {
  margin-bottom: 40px;
}

.text-content {
  line-height: 1.7;
  color: #555;
}

.t-item {
  position: relative;
  border-left: 2px solid #eee;
  padding-left: 20px;
  margin-bottom: 25px;
}

.t-dot {
  position: absolute;
  left: -6px;
  top: 5px;
  width: 10px;
  height: 10px;
  background: var(--sub-theme);
  border-radius: 50%;
}

.t-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 5px;
}

.t-title {
  font-weight: bold;
  font-size: 1.1em;
}

.t-date {
  color: #888;
  font-size: 0.9em;
}

.t-subtitle {
  color: var(--theme-color);
  font-weight: 600;
  margin-bottom: 8px;
  font-size: 0.95em;
}

.t-desc ul {
  margin: 5px 0;
  padding-left: 18px;
  color: #555;
}

.edu-item {
  margin-bottom: 15px;
  padding-bottom: 15px;
  border-bottom: 1px solid #f9f9f9;
}

.edu-head {
  display: flex;
  justify-content: space-between;
  margin-bottom: 5px;
}
</style>
