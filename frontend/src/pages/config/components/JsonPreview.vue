<template>
  <el-card class="panel-card">
    <template #header>
      <div class="panel-header">
        <span>JSON Preview</span>
      </div>
    </template>
    <div ref="containerRef" class="editor-container" v-loading="loading"></div>
  </el-card>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import loader from "@monaco-editor/loader";

const props = defineProps<{
  value: string;
  loading: boolean;
}>();

const containerRef = ref<HTMLElement>();
let editor: {
  dispose: () => void;
  getValue: () => string;
  setValue: (value: string) => void;
} | null = null;

onMounted(async () => {
  if (!containerRef.value) {
    return;
  }

  const monaco = await loader.init();
  editor = monaco.editor.create(containerRef.value, {
    value: props.value,
    language: "json",
    readOnly: true,
    automaticLayout: true,
    minimap: { enabled: false },
    fontSize: 13,
    scrollBeyondLastLine: false,
  });
});

watch(
  () => props.value,
  (newValue) => {
    if (!editor) {
      return;
    }

    if (editor.getValue() !== newValue) {
      editor.setValue(newValue);
    }
  },
);

onBeforeUnmount(() => {
  editor?.dispose();
  editor = null;
});
</script>

<style scoped>
.panel-card {
  height: 100%;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.editor-container {
  height: 280px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  overflow: hidden;
}
</style>
