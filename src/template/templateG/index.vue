<template>
  <div class="resume-container" :style="resumeStyle">
    <header class="header">
      <h1 class="name">{{ resume.personalInfo.name }}</h1>
      <div
        class="subtitle"
        v-if="resume.personalInfo.applicationPosition || resume.personalInfo.major"
      >
        {{ resume.personalInfo.applicationPosition || resume.personalInfo.major }}
      </div>
      <div class="contact-line">
        <span v-if="resume.personalInfo.phone">{{
          resume.personalInfo.phone
        }}</span>
        <span v-if="resume.personalInfo.email">
          • {{ resume.personalInfo.email }}</span
        >
        <span v-if="resume.personalInfo.website">
          • {{ resume.personalInfo.website }}</span
        >
      </div>
    </header>

    <div class="divider"></div>

    <main class="content">
      <!-- Summary -->
      <section v-if="resume.summary" class="section-container">
        <h2 class="section-title">SUMMARY</h2>
        <div class="section-body" v-html="marked(resume.summary)"></div>
      </section>

      <!-- Experience -->
      <section v-if="resume.workExperience.length" class="section-container">
        <h2 class="section-title">EXPERIENCE</h2>
        <div class="section-body">
          <div
            class="entry"
            v-for="work in resume.workExperience"
            :key="work.id"
          >
            <div class="entry-header">
              <div class="entry-title">{{ work.company }}</div>
              <div class="entry-date">
                {{ work.startDate }} - {{ work.endDate || "Present" }}
              </div>
            </div>
            <div class="entry-subtitle">{{ work.position }}</div>
            <ul class="entry-list">
              <li
                v-for="(line, i) in work.description.split('\n')"
                :key="i"
                v-html="marked(line)"
              ></li>
            </ul>
          </div>
        </div>
      </section>

      <!-- Projects -->
      <section v-if="resume.projects.length" class="section-container">
        <h2 class="section-title">PROJECTS</h2>
        <div class="section-body">
          <div class="entry" v-for="proj in resume.projects" :key="proj.id">
            <div class="entry-header">
              <div class="entry-title">{{ proj.projectName }}</div>
              <div class="entry-date">
                {{ proj.startDate }} - {{ proj.endDate || "Present" }}
              </div>
            </div>
            <div class="entry-subtitle">{{ proj.role }}</div>
            <div
              class="entry-text"
              v-if="proj.briefIntroduction"
              v-html="marked(proj.briefIntroduction)"
            ></div>
            <ul class="entry-list">
              <li
                v-for="(line, i) in proj.description.split('\n')"
                :key="i"
                v-html="marked(line)"
              ></li>
            </ul>
          </div>
        </div>
      </section>

      <!-- Education -->
      <section v-if="resume.education.length" class="section-container">
        <h2 class="section-title">EDUCATION</h2>
        <div class="section-body">
          <div class="entry" v-for="edu in resume.education" :key="edu.id">
            <div class="entry-header">
              <div class="entry-title">{{ edu.school }}</div>
              <div class="entry-date">
                {{ edu.startDate }} - {{ edu.endDate || "Present" }}
              </div>
            </div>
            <div class="entry-subtitle">
              {{ edu.degree }} in {{ edu.major }}
            </div>
          </div>
        </div>
      </section>

      <!-- Skills -->
      <section v-if="resume.skills.length" class="section-container">
        <h2 class="section-title">SKILLS</h2>
        <div class="section-body skills-grid">
          <div
            v-for="skill in resume.skills"
            :key="skill.id"
            class="skill-item"
          >
  
            <span v-html="marked(skill.skillName)"></span>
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

const resumeStyle = computed(() => ({
  '--theme-color': resume.value.resumeSetting.themeColor1 || '#888',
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
  max-width: 960px;
  background: white;
  min-height: 1160px;
  padding: 50px 60px;
  color: #222;
  font-family: "Georgia", serif;
}


.header {
  text-align: center;
  margin-bottom: 20px;
}

.name {
  text-transform: uppercase;
  letter-spacing: 3px;
  font-size: 2.2em;
  margin-bottom: 10px;
  font-family: "Arial", sans-serif;
  font-weight: normal;
}

.subtitle {
  font-style: italic;
  color: #666;
  margin-bottom: 10px;
}

.contact-line {
  font-size: 0.9em;
  color: #555;
}

.divider {
  height: 1px;
  background: #ddd;
  margin-bottom: 40px;
  width: 50%;
  margin-left: auto;
  margin-right: auto;
}

.section-container {
  display: flex;
  margin-bottom: 30px;
}

.section-title {
  width: 150px;
  text-align: right;
  padding-right: 20px;
  font-size: 0.85em;
  font-weight: bold;
  letter-spacing: 1px;
  color: var(--theme-color);
  font-family: "Arial", sans-serif;
  flex-shrink: 0;
  margin-top: 3px; /* Align with first line */
}

.section-body {
  flex: 1;
}

.entry {
  margin-bottom: 20px;
}

.entry-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

.entry-title {
  font-weight: bold;
  font-size: 1.05em;
}

.entry-date {
  font-size: 0.9em;
  color: #777;
  font-family: "Arial", sans-serif;
}

.entry-subtitle {
  font-style: italic;
  margin-bottom: 5px;
  color: #444;
}

.entry-list {
  padding-left: 18px;
  margin: 5px 0;
  list-style-type: disc;
}

.entry-list li {
  margin-bottom: 4px;
  line-height: 1.5;
}

.skills-grid {
  display: flex;
  flex-wrap: wrap;
}

.skill-item {
  width: 50%;
  margin-bottom: 5px;
  display: flex;
}

.skill-item .bullet {
  margin-right: 8px;
  color: #999;
}
</style>
