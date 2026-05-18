<template>
    <div class="layout">
        <aside class="sidebar">
            <h2>DevOps Studio</h2>
            <nav>
                <RouterLink to="/dashboard">Dashboard</RouterLink>
                <RouterLink to="/config/menu">配置中心</RouterLink>
                <RouterLink to="/gitlab/projects">GitLab</RouterLink>
                <RouterLink to="/workspace/create">Workspace</RouterLink>
            </nav>
            <button class="logout-btn" type="button" @click="handleLogout">退出登录</button>
        </aside>
        <main class="content">
            <RouterView />
        </main>
    </div>
</template>

<script setup lang="ts">
import { useRouter } from "vue-router";
import { useUserStore } from "../store/user";

const router = useRouter();
const userStore = useUserStore();

async function handleLogout() {
    userStore.clearAuth();
    await router.replace("/login");
}
</script>

<style scoped>
.layout {
    display: grid;
    grid-template-columns: 240px 1fr;
    min-height: 100vh;
}

.sidebar {
    position: relative;
    padding: 16px;
    background: linear-gradient(180deg, #0f172a, #1e3a8a);
    color: #fff;
    display: grid;
    grid-template-rows: auto auto 1fr auto;
    gap: 16px;
}

nav {
    display: grid;
    gap: 12px;
}

a {
    color: #dbeafe;
    text-decoration: none;
}

.content {
    padding: 24px;
}

.logout-btn {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    border: 1px solid #FF5F5F;
    border-radius: 4px;
    background: transparent;
    color: #dbeafe;
    padding: 8px 10px;
    cursor: pointer;
    margin: 5px 16px 12px;
    color: #FF5F5F;
}
</style>
