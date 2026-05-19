<template>
  <section class="login-wrap">
    <div class="page-card login-card">
      <h1>DevOps Studio</h1>
      <p>请输入账号密码登录（支持本地账号或 GitLab 账号）</p>

      <form class="login-form" @submit.prevent="handleSubmit">
        <label>
          用户名
          <input v-model.trim="form.username" type="text" autocomplete="username" required />
        </label>

        <label>
          密码
          <input v-model="form.password" type="password" autocomplete="current-password" required />
        </label>

        <p v-if="errorMessage" class="error-text">{{ errorMessage }}</p>

        <button type="submit" :disabled="loading">
          {{ loading ? "登录中..." : "登录" }}
        </button>

        <button type="button" class="gitlab-btn" :disabled="loading" @click="handleGitlabLogin">
          使用 GitLab 登录
        </button>
      </form>
    </div>
  </section>
</template>

<script setup lang="ts">
import { reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { login } from "../api/auth";
import { useUserStore } from "../store/user";

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const loading = ref(false);
const errorMessage = ref("");

const form = reactive({
  username: "",
  password: "",
});

async function handleSubmit() {
  errorMessage.value = "";
  loading.value = true;

  try {
    const response = await login({ username: form.username, password: form.password });
    const authData = response.data.data;
    userStore.setAuth(authData.token, authData.userInfo);
    const redirect = typeof route.query.redirect === "string" ? route.query.redirect : "/dashboard";
    await router.replace(redirect);
  } catch (error) {
    errorMessage.value = "登录失败，请检查用户名或密码";
  } finally {
    loading.value = false;
  }
}

function handleGitlabLogin() {
  const state = Math.random().toString(36).slice(2);
  window.location.href = `/api/auth/gitlab/authorize?state=${encodeURIComponent(state)}`;
}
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
  max-width: 480px;
  padding: 32px 48px 64px;
}

.login-form {
  display: grid;
  gap: 12px;
  margin-bottom: 24px;
}

label {
  display: grid;
  gap: 6px;
  font-size: 14px;
}

input {
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 14px;
}

button {
  margin-top: 4px;
  border: none;
  border-radius: 8px;
  background: #0f172a;
  color: #fff;
  padding: 10px 12px;
  cursor: pointer;
}

button:disabled {
  cursor: not-allowed;
  opacity: 0.7;
}

.gitlab-btn {
  background: #1f2937;
}

.error-text {
  margin: 0;
  color: #b91c1c;
  font-size: 13px;
}
</style>
