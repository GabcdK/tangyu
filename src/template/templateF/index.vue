<template>
  <div class="resume-container" :style="resumeStyle">
    <!-- Left Sidebar -->
    <aside class="sidebar">
      <div class="avatar-container" v-if="resume.personalInfo.avatar">
        <img :src="resume.personalInfo.avatar" alt="Profile" />
      </div>

      <h1 class="name">{{ resume.personalInfo.name }}</h1>
      <div class="job" v-if="resume.personalInfo.applicationPosition">
        {{ resume.personalInfo.applicationPosition }}
      </div>

      <div class="contact-section">
        <div class="contact-item" v-if="resume.personalInfo.phone">
          <span class="icon">📞</span> {{ resume.personalInfo.phone }}
        </div>
        <div class="contact-item" v-if="resume.personalInfo.email">
          <span class="icon">✉️</span> {{ resume.personalInfo.email }}
        </div>
        <div class="contact-item" v-if="resume.personalInfo.website">
          <span class="icon">🌐</span> {{ resume.personalInfo.website }}
        </div>
        <div class="contact-item" v-if="resume.personalInfo.university">
          <span class="icon">🎓</span> {{ resume.personalInfo.university }}
        </div>
      </div>

      <section class="side-block" v-if="resume.skills.length">
        <h3 class="side-title">技能</h3>
        <div class="skill-tags">
          <span class="tag" v-for="skill in resume.skills" :key="skill.id">{{
            stripHtml(skill.skillName)
          }}</span>
        </div>
      </section>

      <section class="side-block" v-if="resume.honors.length">
        <h3 class="side-title">荣誉</h3>
        <ul class="side-list">
          <li
            v-for="honor in resume.honors"
            :key="honor.id"
            v-html="marked(honor.honorName)"
          ></li>
        </ul>
      </section>
    </aside>

    <!-- Main Content -->
    <main class="main-content">
      <section class="main-block" v-if="resume.summary">
        <h2 class="main-title">关于我</h2>
        <div class="summary" v-html="marked(resume.summary)"></div>
      </section>

      <section class="main-block" v-if="resume.workExperience.length">
        <h2 class="main-title">工作经历</h2>
        <div class="timeline">
          <div
            class="timeline-item"
            v-for="work in resume.workExperience"
            :key="work.id"
          >
            <div class="time">
              {{ work.startDate }} - {{ work.endDate || "Present" }}
            </div>
            <div class="content">
              <h3 class="title">{{ work.company }}</h3>
              <div class="subtitle">{{ work.position }}</div>
              <div class="desc">
                <ul>
                  <li
                    v-for="(desc, i) in work.description.split('\n')"
                    :key="i"
                    v-html="marked(desc)"
                  ></li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="main-block" v-if="resume.projects.length">
        <h2 class="main-title">项目经验</h2>
        <div class="timeline">
          <div
            class="timeline-item"
            v-for="proj in resume.projects"
            :key="proj.id"
          >
            <div class="time">
              {{ proj.startDate }} - {{ proj.endDate || "Present" }}
            </div>
            <div class="content">
              <h3 class="title">{{ proj.projectName }}</h3>
              <div class="subtitle">{{ proj.role }}</div>
              <div class="desc" v-html="marked(proj.briefIntroduction)"></div>
              <div class="desc">
                <ul>
                  <li
                    v-for="(desc, i) in proj.description.split('\n')"
                    :key="i"
                    v-html="marked(desc)"
                  ></li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="main-block" v-if="resume.education.length">
        <h2 class="main-title">教育背景</h2>
        <div class="timeline">
          <div
            class="timeline-item"
            v-for="edu in resume.education"
            :key="edu.id"
          >
            <div class="time">
              {{ edu.startDate }} - {{ edu.endDate || "Present" }}
            </div>
            <div class="content">
              <h3 class="title">{{ edu.school }}</h3>
              <div class="subtitle">{{ edu.major }} | {{ edu.degree }}</div>
            </div>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { useResumeStore } from "../../store/useResumeStore";
import { computed, onMounted, watch } from "vue";
import { marked } from "marked";

const resumeStore = useResumeStore();
const resume = computed(() => resumeStore.$state);

const stripHtml = (html: string) => {
  const tmp = document.createElement("DIV");
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || "";
};

const resumeStyle = computed(() => ({
  '--theme-color': resume.value.resumeSetting.themeColor1 || '#333',
  '--sub-theme': resume.value.resumeSetting.themeColor2 || '#666',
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
  font-family: "Open Sans", sans-serif;
}


.sidebar {
  width: 30%;
  background-color: #f4f4f4;
  padding: 30px 20px;
  text-align: center;
  border-right: 1px solid #e0e0e0;
}

.avatar-container img {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  object-fit: cover;
  margin-bottom: 20px;
}

.name {
  font-size: 1.8em;
  margin: 10px 0 5px;
  color: #333;
}

.job {
  color: var(--sub-theme);
  margin-bottom: 25px;
  font-weight: 600;
}

.contact-section {
  text-align: left;
  margin-bottom: 30px;
}

.contact-item {
  margin-bottom: 8px;
  font-size: 0.9em;
  color: #555;
  display: flex;
  align-items: center;
  gap: 8px;
}

.side-block {
  text-align: left;
  margin-bottom: 25px;
}

.side-title {
  font-size: 1.1em;
  border-bottom: 2px solid var(--theme-color);
  padding-bottom: 5px;
  margin-bottom: 15px;
  color: var(--theme-color);
}

.skill-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.tag {
  background: #e0e0e0;
  padding: 3px 8px;
  border-radius: 4px;
  font-size: 0.85em;
  color: #555;
}

.main-content {
  width: 70%;
  padding: 40px;
}

.main-title {
  font-size: 1.5em;
  color: var(--theme-color);
  margin-bottom: 20px;
  font-weight: 700;
  border-left: 4px solid var(--theme-color);
  padding-left: 10px;
}

.main-block {
  margin-bottom: 35px;
}

.timeline-item {
  display: flex;
  margin-bottom: 20px;
}

.timeline-item .time {
  width: 150px;
  flex-shrink: 0;
  color: #888;
  font-size: 0.85em;
  padding-top: 3px;
  white-space: nowrap;
}

.timeline-item .content {
  flex: 1;
}

.title {
  font-size: 1.1em;
  font-weight: bold;
  margin: 0 0 3px;
  color: #222;
}

.subtitle {
  font-style: italic;
  color: var(--sub-theme);
  margin-bottom: 5px;
}

.icon {
  color: var(--sub-theme);
  margin-right: 5px;
}

.desc li {
  margin-bottom: 3px;
  color: #444;
}

ul {
  padding-left: 18px;
  margin: 0;
}

.side-list {
  padding-left: 18px;
}

.side-list li {
  margin-bottom: 5px;
  font-size: 0.9em;
}
</style>
