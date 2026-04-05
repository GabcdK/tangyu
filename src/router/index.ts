import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';


// 定义路由
const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/home/index.vue'),
    meta: { title: 'AI 简历 - 智能简历生成器 & 在线简历制作 & ai简历官网' }
  },
  {
    path: '/editor',
    name: 'resume',
    component: () => import('@/views/resume/index.vue'),
    meta: { title: 'AI简历 - 简历制作' }
  },
  {
    path: '/resumeDesign',
    name: 'resumeDesign',
    component: () => import('@/views/resumeDesign/index.vue'),
    meta: { title: 'AI简历 - 简历设计' }
  },
  {
    path: '/template',
    name: 'template',
    component: () => import('@/views/template/index.vue'),
    meta: { title: 'AI简历 - 简历模板' }
  },
  {
    path: '/setting',
    name: 'setting',
    component: () => import('@/views/setting/index.vue'),
    meta: { title: 'AI简历 - 网站配置' }
  },
  {
    path: '/aiDeep',
    name: 'aiDeep',
    component: () => import('@/views/aiDeep/index.vue'),
    meta: { title: 'AI简历 - AI深度交流', keepAlive: true }
  },
  {
    path: '/psych',
    name: 'psych',
    component: () => import('@/views/psych/index.vue'),
    meta: { title: 'AI简历 - 智能导测' }
  },
  {
    path: '/psych/scale/:id',
    name: 'psychScale',
    component: () => import('@/views/psych/Questionnaire.vue'),
    meta: { title: 'AI简历 - 心理测试' }
  },
  {
    path: '/psych/result/:id',
    name: 'psychResult',
    component: () => import('@/views/psych/Result.vue'),
    meta: { title: 'AI简历 - 测试结果' }
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('../views/404.vue')
  }
];

// 创建路由实例
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL), // 使用 HTML5 历史模式
  routes,
  scrollBehavior(_to, _from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    } else {
      return { top: 0 };
    }
  }
});
router.afterEach((to) => {
  document.title = (to.meta?.title as string) || '默认标题';
});
export default router;
