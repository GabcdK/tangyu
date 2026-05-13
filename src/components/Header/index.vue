<template>
  <header class="navbar">
    <nav>
      <ul>
        <li><router-link to="/">
            <SvgIcon iconName="ai" />
            AI简历生成
          </router-link></li>
        <li><router-link to="/editor">
            <SvgIcon iconName="resume" />
            简历制作
          </router-link></li>
        <li ref="templateStore"><router-link to="/template">
            <SvgIcon iconName="templateStore" />
            模板市场
          </router-link></li>
        <li ref="setting"><router-link to="/aiDeep">
            <SvgIcon iconName="ai" />
            AI深度交流
          </router-link></li>
        <li><router-link to="/psych">
            <SvgIcon iconName="ai" />
            智能导测
          </router-link></li>
        <li ref="setting"><router-link to="/setting">
             <SvgIcon iconName="setting" />
            网站配置
          </router-link></li>
        
        <!-- Login Button -->
        <li>
            <a href="javascript:;" @click="handleLoginClick">
                <SvgIcon iconName="setting" /> <!-- Assuming a user icon exists or reusing AI for now if not -->
                {{ userStore.isLoggedIn ? '退出登录' : '用户登录' }}
            </a>
        </li>
      </ul>
    </nav>
    <!-- 找到这一行，直接注释掉 -->
<!-- <LoginModal v-if="showLoginModal" @close="showLoginModal = false" /> -->
  </header>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import SvgIcon from '../SvgIcon.vue';
import LoginModal from '@/components/LoginModal.vue';
import { useUserStore } from '@/store/useUserStore';

const userStore = useUserStore();
const showLoginModal = ref(false);

const handleLoginClick = () => {
    if (userStore.isLoggedIn) {
        if (confirm('确定要退出登录吗？')) {
            userStore.logout();
        }
    } else {
         // showLoginModal.value = true;  <-- 把这一行注释掉或者删掉
        alert("已跳过登录，直接开始制作简历！"); // 可选：给用户一个提示
    }
}
</script>

<style scoped>
.navbar {
  background: linear-gradient(to right, var(--color-5), var(--color-6), var(--color-5));
  overflow: hidden;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 0 10px; /* Add some padding for safety */
}

.navbar nav ul {
  list-style-type: none;
  margin: 0;
  padding: 0;
  display: flex; /* Use flexbox for easier responsive control */
  flex-wrap: wrap; /* Allow wrapping on small screens */
  justify-content: center;
}

.navbar nav ul li {
  /* float: left;  No longer needed with flex */
}

.navbar nav ul li a {
  display: flex; /* Verify alignment with icon */
  flex-direction: column; /* Stack icon and text if preferred, or row. Original was implied block */
  align-items: center;  /* Center content */
  color: white;
  text-align: center;
  font-size: 17px;
  padding: 17px 16px;
  text-decoration: none;
  transition: all 0.22s;
  cursor: pointer;
}

.navbar nav ul li a :deep(svg) {
   margin-bottom: 5px; /* Add spacing between icon and text */
}

.navbar nav ul li a:hover,
.navbar nav ul li a.router-link-active {
  background-color: #ffffff;
  color: black;
}

@media (max-width: 768px) {
  .navbar nav ul li {
    width: 33.33%; /* 3 items per row */
    display: flex;
    justify-content: center;
  }
  
  .navbar nav ul li a {
    padding: 10px 4px; /* Reduce padding on mobile */
    font-size: 13px; /* Reduce font size further */
    width: 100%;
  }
}
</style>
