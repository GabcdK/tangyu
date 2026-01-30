<template>
  <div class="not-found">
    <a-result status="404" title="404" sub-title="抱歉，您访问的页面不存在">
      <template #extra>
        <a-button type="primary" @click="$router.push('/')">
          返回首页
        </a-button>
      </template>
    </a-result>
  </div>
</template>

<style scoped>
.not-found {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
}
:deep(.ant-result-title) {
  font-size: 72px;
  font-weight: bold;
  color: #1890ff;
  margin-bottom: 24px;
  text-shadow: 4px 4px 0px rgba(24, 144, 255, 0.1);
}
:deep(.ant-result-subtitle) {
  font-size: 24px;
  color: #666;
  margin-bottom: 32px;
}
</style>