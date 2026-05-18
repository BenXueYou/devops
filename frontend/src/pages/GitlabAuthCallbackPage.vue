<template>
  <section class="login-wrap">
    <div class="page-card login-card">
      <h1>GitLab 登录</h1>
      <p>{{ message }}</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useUserStore } from "../store/user";

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const message = ref("正在处理 GitLab 登录结果...");

onMounted(async () => {
  const error = String(route.query.error || "");
  const token = String(route.query.token || "");
  const username = String(route.query.username || "");
  const role = String(route.query.role || "user");
  const userId = Number(route.query.userId || 0);
  const authSource = String(route.query.authSource || "gitlab");

  if (error) {
    message.value = "GitLab 登录失败，请重试";
    setTimeout(() => {
      router.replace("/login");
    }, 1200);
    return;
  }

  if (!token || !username || !userId) {
    message.value = "登录结果无效，请重试";
    setTimeout(() => {
      router.replace("/login");
    }, 1200);
    return;
  }

  userStore.setAuth(token, {
    userId,
    username,
    role,
    authSource: authSource === "gitlab" ? "gitlab" : "local",
  });

  message.value = "登录成功，正在进入系统...";
  await router.replace("/dashboard");
});
</script>

<style scoped>
.login-wrap {
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: radial-gradient(circle at 20% 20%, #dbeafe, #f4f6fb 45%, #e5e7eb 100%);
  padding: 16px;
}

.login-card {
  width: 100%;
  max-width: 420px;
}
</style>
