<!--
  控制台 · 周报面板
  - 复用 views/weekly-report/index.vue 已预留的 uuid / week / token props
  - 切换客户端或周次时通过 :key 重建 WeeklyReport 实例，触发其内部重新加载
  - 不修改任何原有周报文件，/weekly_report 自动发送流程保持原样
-->
<template>
  <div class="weekly-report-panel">
    <!-- 筛选工具条 -->
    <header class="panel-toolbar">
      <div class="toolbar-heading">
        <h2>周报</h2>
        <p>选择客户端与统计周次，查看对应周期的运行周报</p>
      </div>
      <div class="toolbar-filters">
        <label class="filter-item">
          <span class="filter-label">客户端</span>
          <select v-model="selectedUuid" :disabled="!clients.length" aria-label="选择客户端">
            <option v-if="!clients.length" value="">
              {{ clientsLoading ? '加载中...' : '暂无客户端' }}
            </option>
            <option v-for="c in clients" :key="c.uuid" :value="c.uuid">
              {{ c.hostname || c.uuid }}{{ c.note ? `（${c.note}）` : '' }}
            </option>
          </select>
        </label>
        <label class="filter-item">
          <span class="filter-label">周次</span>
          <select v-model="selectedWeek" aria-label="选择周次">
            <option v-for="o in weekOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
          </select>
        </label>
      </div>
    </header>

    <!-- 客户端列表加载失败 -->
    <div v-if="clientsError" class="panel-state">
      <p class="state-title">客户端列表加载失败</p>
      <p class="state-desc">{{ clientsError }}</p>
      <button class="retry-btn" @click="loadClients">重新加载</button>
    </div>

    <!-- 客户端列表加载中 -->
    <div v-else-if="clientsLoading" class="panel-state">
      <p class="state-desc">正在加载客户端列表...</p>
    </div>

    <!-- 无客户端 -->
    <div v-else-if="!clients.length" class="panel-state">
      <p class="state-title">暂无可用客户端</p>
      <p class="state-desc">请先完成客户端接入后再查看周报</p>
    </div>

    <!-- 无登录凭证 -->
    <div v-else-if="!token" class="panel-state">
      <p class="state-title">未获取到登录凭证</p>
      <p class="state-desc">请重新登录后再查看周报</p>
    </div>

    <!-- 周报正文：复用原组件的 props，:key 驱动客户端/周次切换后重建 -->
    <WeeklyReport
      v-else-if="selectedUuid"
      :key="`${selectedUuid}|${selectedWeek}`"
      :uuid="selectedUuid"
      :week="selectedWeek"
      :token="token"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import dayjs, { type Dayjs } from 'dayjs'
import WeeklyReport from '@/views/weekly-report/index.vue'
import { useClientStore, type clientInfo } from '@/stores/clientStore'
import { useUserStore } from '@/stores/userStore'

/** 周次下拉展示的自然周数量（含本周） */
const WEEK_OPTION_COUNT = 12

/** 取 d 所在周的周一 00:00（本地时区），与周报 week prop 约定一致 */
function startOfWeek(d: Dayjs): Dayjs {
  return d.subtract((d.day() + 6) % 7, 'day').startOf('day')
}

const currentWeekStart = startOfWeek(dayjs())
const weekOptions = Array.from({ length: WEEK_OPTION_COUNT }, (_, i) => {
  const w = currentWeekStart.subtract(i, 'week')
  return {
    value: w.format('YYYY-MM-DD'),
    label: `${w.format('YYYY-MM-DD')} ~ ${w.add(6, 'day').format('MM-DD')}${
      i === 0 ? '（本周）' : ''
    }`,
  }
})

const selectedWeek = ref(weekOptions[0]?.value ?? currentWeekStart.format('YYYY-MM-DD'))

const clientStore = useClientStore()
const userStore = useUserStore()
const token = computed(() => userStore.getToken)

const clients = ref<clientInfo[]>([])
const clientsLoading = ref(false)
const clientsError = ref<string | null>(null)
const selectedUuid = ref('')

async function loadClients() {
  clientsLoading.value = true
  clientsError.value = null
  try {
    const data = await clientStore.fetchClients()
    // 按 lastSeen 从新到旧排序，与全局设置中的客户端顺序保持一致
    const sorted = [...(data ?? [])].sort(
      (a, b) => new Date(b.lastSeen ?? 0).getTime() - new Date(a.lastSeen ?? 0).getTime()
    )
    clients.value = sorted
    const current = clientStore.getCurrentClientUUID
    if (current && sorted.some((c) => c.uuid === current)) {
      selectedUuid.value = current
    } else if (!sorted.some((c) => c.uuid === selectedUuid.value)) {
      selectedUuid.value = sorted[0]?.uuid ?? ''
    }
  } catch (e) {
    clients.value = []
    selectedUuid.value = ''
    clientsError.value = (e as Error).message || '获取客户端列表失败，请稍后重试'
  } finally {
    clientsLoading.value = false
  }
}

onMounted(() => {
  // 宿主标记：用于隔离 WeeklyReport 自带全局样式的影响范围
  document.body.classList.add('wr-console-host')
  loadClients()
})

onBeforeUnmount(() => {
  document.body.classList.remove('wr-console-host')
})
</script>

<style lang="scss" scoped>
.weekly-report-panel {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px 0 40px;
  box-sizing: border-box;
}

.panel-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px 24px;
  margin: 0 15px;
  padding: 16px 20px;
  background: #ffffff;
  border: 1px solid #e6eaf2;
  border-radius: 12px;
  box-shadow: 0 1px 2px rgba(23, 33, 61, 0.04), 0 4px 16px rgba(23, 33, 61, 0.04);
}

.toolbar-heading {
  h2 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    color: #1c2333;
  }

  p {
    margin: 4px 0 0;
    font-size: 12px;
    color: #6b7385;
  }
}

.toolbar-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
}

.filter-item {
  display: flex;
  flex-direction: column;
  gap: 4px;

  select {
    height: 34px;
    min-width: 190px;
    max-width: 280px;
    padding: 0 12px;
    border: 1px solid #e6eaf2;
    border-radius: 8px;
    background: #ffffff;
    font-size: 13px;
    color: #1c2333;
    cursor: pointer;
    outline: none;
    transition: border-color 0.15s ease;

    &:hover,
    &:focus {
      border-color: #2f5cd8;
    }

    &:disabled {
      opacity: 0.6;
      cursor: not-allowed;
      background: #f7f9fd;
    }
  }
}

.filter-label {
  font-size: 12px;
  color: #6b7385;
}

.panel-state {
  margin: 24px 15px 0;
  padding: 48px 24px;
  background: #ffffff;
  border: 1px solid #e6eaf2;
  border-radius: 12px;
  text-align: center;
  box-shadow: 0 1px 2px rgba(23, 33, 61, 0.04), 0 4px 16px rgba(23, 33, 61, 0.04);
}

.state-title {
  margin: 0 0 6px;
  font-size: 15px;
  font-weight: 600;
  color: #1c2333;
}

.state-desc {
  margin: 0 0 14px;
  font-size: 13px;
  color: #6b7385;

  &:last-child {
    margin-bottom: 0;
  }
}

.retry-btn {
  height: 34px;
  padding: 0 16px;
  border: none;
  border-radius: 8px;
  background: #2f5cd8;
  color: #ffffff;
  font-size: 13px;
  cursor: pointer;
  transition: background 0.15s ease;

  &:hover {
    background: #274dbe;
  }
}

@media (max-width: 640px) {
  .panel-toolbar {
    align-items: stretch;
  }

  .toolbar-filters {
    flex-direction: column;
  }

  .filter-item select {
    width: 100%;
    max-width: none;
  }
}
</style>

<!--
  非 scoped 兜底：WeeklyReport 自带全局样式 body { background } 与 #top-bar { display: none }，
  且 CSS 加载后会一直保留在页面中。这里仅在「非周报面板」路由下恢复控制台默认外观。
-->
<style>
body:not(.wr-console-host) {
  background: #f9fafb;
}

body:not(.wr-console-host) #top-bar {
  display: block;
}
</style>
