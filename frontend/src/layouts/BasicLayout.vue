<template>
    <el-container class="basic-layout">
        <el-aside :width="isCollapse ? '72px' : '240px'" class="layout-aside">
            <SidebarMenu :collapse="isCollapse" @toggle-collapse="toggleCollapse" />
        </el-aside>
        <el-container>
            <el-header class="layout-header">
                <HeaderBar :collapse="isCollapse" @toggle-collapse="toggleCollapse" />
            </el-header>
            <el-main class="layout-main">
                <RouterView />
            </el-main>
        </el-container>
    </el-container>
</template>

<script setup lang="ts">
import { ref } from "vue";
import SidebarMenu from "./SidebarMenu.vue";
import HeaderBar from "./HeaderBar.vue";

const isCollapse = ref(false);

function toggleCollapse() {
    isCollapse.value = !isCollapse.value;
}
</script>

<style scoped lang="scss">
.basic-layout {
    height: 100vh;
    background: var(--studio-bg);
    overflow: hidden;
}

.layout-aside {
    transition: width 0.2s ease;
    border-right: 1px solid #1f2937;
    background: linear-gradient(180deg, #0b1220, #0f172a);
    --studio-text: #ffffff;
    --studio-text-subtle: #ffffff;
    --studio-border: #1f2937;
}

.layout-header {
    height: 56px;
    border-bottom: 1px solid var(--studio-border);
    background: var(--studio-panel);
    padding: 0;
    position: sticky;
    top: 0;
    z-index: 10;
}

.layout-main {
    background: var(--studio-bg);
    padding: 16px;
    height: calc(100vh - 56px);
    overflow-y: auto;
}
</style>
