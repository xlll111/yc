<template>
  <div class="mirror-page">
    <div class="container">
      <!-- ===== 页头 ===== -->
      <header class="page-header">
        <div class="header-text">
          <h1 class="page-title">慧云云盘镜像</h1>
          <p class="page-subtitle">下载已同步至云端的文件</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" :disabled="isRefreshing" @click="handleRefresh">
            <svg
              class="icon"
              :class="{ spinning: isRefreshing }"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <path d="M21 3v6h-6" />
            </svg>
            <span>刷新</span>
          </button>
        </div>
      </header>

      <!-- ===== 概览状态 ===== -->
      <section class="stat-bar">
        <div class="stat-item">
          <span class="stat-label">最近检查</span>
          <span class="stat-value">{{ lastScanText }}</span>
        </div>
        <span class="stat-sep" />
        <div class="stat-item">
          <span class="stat-label">文件总数</span>
          <span class="stat-value">{{ total }}</span>
        </div>
        <span class="stat-sep" />
        <div class="stat-item">
          <span class="stat-label">同步状态</span>
          <span class="status-pill" :class="scanPillClass">
            <i class="pill-dot" />
            {{ scanStatusText }}
          </span>
        </div>
      </section>

      <!-- ===== 工具栏 ===== -->
      <section class="toolbar">
        <!-- ===== 班级切换 ===== -->
        <div class="class-select-wrap">
          <label class="class-label" for="class-select">班级</label>
          <select
            id="class-select"
            name="class_name"
            class="class-select"
            :value="currentClass"
            :disabled="classLoading || !classOptions.length"
            @change="handleClassChange($event.target.value)"
          >
            <option v-for="o in classOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
          </select>
        </div>
        <div class="search-wrap">
          <svg
            class="search-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            v-model="keyword"
            class="search-input"
            type="text"
            placeholder="搜索文件名…"
            @keyup.enter="handleSearch"
          />
          <button v-if="keyword" class="search-clear" type="button" @click="clearKeyword">×</button>
        </div>

        <div class="toolbar-right">
          <div class="segmented">
            <button
              class="seg-btn"
              :class="{ active: viewMode === 'list' }"
              @click="switchView('list')"
            >
              <svg
                class="icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M8 6h13M8 12h13M8 18h13" />
                <path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" />
              </svg>
              列表
            </button>
            <button
              class="seg-btn"
              :class="{ active: viewMode === 'tree' }"
              @click="switchView('tree')"
            >
              <svg
                class="icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path
                  d="M3 7a2 2 0 0 1 2-2h3.5l2 2H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
                />
              </svg>
              目录
            </button>
          </div>

          <label class="switch-wrap">
            <ToggleSwitch v-model="includeDeleted" />
            <span>显示已删除</span>
          </label>
        </div>
      </section>

      <!-- ===== 列表视图 ===== -->
      <div v-if="viewMode === 'list'" class="view-body">
        <!-- 加载态 -->
        <div v-if="listLoading" class="state-box">
          <svg
            class="state-icon spinning"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          >
            <path d="M21 12a9 9 0 1 1-6.219-8.56" />
          </svg>
          <p class="state-title">正在加载文件列表…</p>
        </div>

        <!-- 错误态 -->
        <div v-else-if="listError" class="state-box">
          <svg
            class="state-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5M12 16h.01" />
          </svg>
          <p class="state-title">{{ listError }}</p>
          <button class="btn btn-primary btn-sm" @click="fetchFiles">重新加载</button>
        </div>

        <!-- 空态 -->
        <div v-else-if="!files.length" class="state-box">
          <svg
            class="state-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              d="M3 7a2 2 0 0 1 2-2h3.5l2 2H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
            />
          </svg>
          <p class="state-title">{{ keyword ? '没有匹配的文件' : '暂无同步文件' }}</p>
          <p class="state-desc">
            {{
              keyword ? '换个关键词试试，或清空搜索条件' : '客户端完成一次同步后，文件会出现在这里'
            }}
          </p>
        </div>

        <!-- 表格 -->
        <template v-else>
          <div class="file-table">
            <div class="table-head">
              <span class="col">文件名</span>
              <span class="col">所在目录</span>
              <span class="col">大小</span>
              <span class="col">修改时间</span>
              <span class="col">状态</span>
              <span class="col col-op-head">操作</span>
            </div>

            <div
              v-for="item in files"
              :key="item.id"
              class="table-row"
              :class="{ 'is-deleted': item.is_deleted }"
            >
              <div class="col col-name" data-label="文件名">
                <span class="file-avatar">
                  <FileIcon :filename="item.filename" />
                </span>
                <span class="file-name" :title="item.filename">{{ item.filename }}</span>
              </div>

              <div class="col col-dir" data-label="所在目录">
                <span class="dir-text" :title="item.rel_dir">{{ item.rel_dir || '根目录' }}</span>
              </div>

              <div class="col col-size" data-label="大小">{{ formatSize(item.size) }}</div>

              <div class="col col-time" data-label="修改时间">{{ formatTime(item.mtime) }}</div>

              <div class="col col-status" data-label="状态">
                <span class="status-pill" :class="item.is_deleted ? 'is-danger' : 'is-success'">
                  <i class="pill-dot" />
                  {{ item.is_deleted ? '已删除' : '正常' }}
                </span>
              </div>

              <div class="col col-op" data-label="操作">
                <button
                  class="btn btn-primary btn-sm"
                  :disabled="!!download && !isDownloading(item.id)"
                  @click="handleDownload(item)"
                >
                  <svg
                    class="icon"
                    :class="{ spinning: isDownloading(item.id) }"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M12 3v12" />
                    <path d="m7 11 5 5 5-5" />
                    <path d="M4 20h16" />
                  </svg>
                  {{ downloadText(item.id, '下载') }}
                </button>
                <button class="btn btn-ghost btn-sm" @click="openDetail(item)">详情</button>
              </div>
            </div>
          </div>

          <!-- 分页 -->
          <div v-if="totalPages > 1" class="pagination">
            <button class="page-btn" :disabled="page <= 1" @click="goPage(page - 1)">上一页</button>
            <span class="page-info">{{ page }} / {{ totalPages }}</span>
            <button class="page-btn" :disabled="page >= totalPages" @click="goPage(page + 1)">
              下一页
            </button>
          </div>
        </template>
      </div>

      <!-- ===== 目录树视图 ===== -->
      <div v-else class="view-body">
        <div v-if="treeLoading" class="state-box">
          <svg
            class="state-icon spinning"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          >
            <path d="M21 12a9 9 0 1 1-6.219-8.56" />
          </svg>
          <p class="state-title">正在加载目录结构…</p>
        </div>

        <div v-else-if="treeError" class="state-box">
          <svg
            class="state-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5M12 16h.01" />
          </svg>
          <p class="state-title">{{ treeError }}</p>
          <button class="btn btn-primary btn-sm" @click="loadTree">重新加载</button>
        </div>

        <div v-else-if="!flatTree.length" class="state-box">
          <svg
            class="state-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              d="M3 7a2 2 0 0 1 2-2h3.5l2 2H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
            />
          </svg>
          <p class="state-title">暂无目录数据</p>
        </div>

        <TransitionGroup v-else name="tree" tag="div" class="tree-view">
          <div
            v-for="node in flatTree"
            :key="`${node.type}-${node.path}-${node.file_id ?? 'd'}`"
            class="tree-node"
            :class="{ 'is-file': !node.isDir, 'is-dir': node.isDir }"
            :style="{ paddingLeft: `${12 + node.depth * 22}px` }"
            @click="
              node.isDir
                ? toggleDir(node.path)
                : handleDownload({ id: node.file_id, filename: node.name, size: node.size })
            "
          >
            <template v-if="node.isDir">
              <span class="tree-toggle" :class="{ open: node.expanded }">
                <svg
                  class="chevron"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="m9 6 6 6-6 6" />
                </svg>
              </span>
              <span class="tree-icon dir-icon">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.6"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path
                    d="M3 7a2 2 0 0 1 2-2h3.5l2 2H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
                  />
                </svg>
              </span>
              <span class="tree-name">{{ node.name }}</span>
              <span v-if="node.children?.length" class="tree-count">
                {{ node.children.length }}
              </span>
            </template>

            <template v-else>
              <span class="tree-toggle placeholder" />
              <span class="tree-icon">
                <FileIcon :filename="node.name" />
              </span>
              <Spinner v-if="isDownloading(node.file_id)" inline size="tiny" />
              <span class="tree-name" :class="{ 'is-deleted': node.is_deleted }">
                {{ node.name }}
              </span>
              <span v-if="node.is_deleted" class="status-pill is-danger tree-flag">
                <i class="pill-dot" />已删除
              </span>
              <span class="tree-size">{{ formatSize(node.size) }}</span>
            </template>
          </div>
        </TransitionGroup>
      </div>
    </div>

    <!-- ===== 详情弹窗 ===== -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="detailVisible" class="modal-mask" @click.self="detailVisible = false">
          <div class="modal-card">
            <div class="modal-head">
              <h3 class="modal-title">文件详情</h3>
              <button class="modal-close" type="button" @click="detailVisible = false">×</button>
            </div>

            <div v-if="detailLoading" class="modal-loading">
              <svg
                class="state-icon spinning"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
              >
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
              <span>正在加载详情…</span>
            </div>

            <div v-else-if="detail" class="modal-body">
              <div class="info-row">
                <span class="info-label">文件名</span>
                <span class="info-value">{{ detail.filename }}</span>
              </div>
              <div class="info-row">
                <span class="info-label">所在目录</span>
                <span class="info-value">{{ detail.rel_dir || '根目录' }}</span>
              </div>
              <div class="info-row">
                <span class="info-label">文件大小</span>
                <span class="info-value">{{ formatSize(detail.size) }}</span>
              </div>
              <div class="info-row">
                <span class="info-label">修改时间</span>
                <span class="info-value">{{ formatTime(detail.mtime) }}</span>
              </div>
              <div class="info-row">
                <span class="info-label">同步时间</span>
                <span class="info-value">{{ formatTime(detail.updated_at) }}</span>
              </div>
              <div class="info-row">
                <span class="info-label">文件状态</span>
                <span class="info-value">
                  <span class="status-pill" :class="detail.is_deleted ? 'is-danger' : 'is-success'">
                    <i class="pill-dot" />
                    {{ detail.is_deleted ? '已删除' : '正常' }}
                  </span>
                </span>
              </div>
            </div>

            <div class="modal-foot">
              <button class="btn btn-secondary" @click="detailVisible = false">关闭</button>
              <button
                class="btn btn-primary"
                :disabled="!detail || (!!download && !isDownloading(detail.id))"
                @click="handleDownload(detail)"
              >
                {{ downloadText(detail?.id, '下载文件') }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import { request } from '@/utils/request'
import ToggleSwitch from '@/components/ToggleSwitch.vue'
import Spinner from '@/components/Spinner.vue'
import FileIcon from '@/components/FileIcon.vue'

const { proxy } = getCurrentInstance()

/* ---------------- 基础状态 ---------------- */
const viewMode = ref('tree') // list | tree
const includeDeleted = ref(true)
const keyword = ref('')

const files = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 20

const listLoading = ref(false)
const listError = ref('')
// 当前下载任务：null | { id, phase, loaded, total }
// phase: preparing 获取下载链接 | downloading 拉取中
const download = ref(null)
let downloadAbort = null
const isRefreshing = ref(false)

const treeData = ref(null)
const expandedPaths = ref(new Set())
const treeLoading = ref(false)
const treeError = ref('')

const scanInfo = ref(null)

const detailVisible = ref(false)
const detailLoading = ref(false)
const detail = ref(null)

/* ---------------- 班级切换 ---------------- */
const classInfo = ref(null)
const classLoading = ref(false)
// '' = 全部班级（仅 role=99 可选）；选择持久化，刷新后保持
const currentClass = ref('')

const canViewAll = computed(() => !!classInfo.value?.can_view_all)

/* ---------------- 通用自然排序 ---------------- */
const naturalCollator = new Intl.Collator('zh-CN', { numeric: true, sensitivity: 'base' })
const sortNaturally = (list) =>
  [...list].sort((a, b) => naturalCollator.compare(String(a), String(b)))

const classOptions = computed(() => {
  if (canViewAll.value) {
    const all = sortNaturally(classInfo.value?.all_classes || [])
    return [{ value: '', label: '全部班级' }, ...all.map((c) => ({ value: c, label: c }))]
  }
  const mine = sortNaturally(classInfo.value?.class_names || [])
  return mine.map((c) => ({ value: c, label: c }))
})

const loadClassInfo = async () => {
  classLoading.value = true
  try {
    const res = await request.authget('/api/files/classes')
    classInfo.value = res?.data ?? res
    const saved = localStorage.getItem('shxzhy_drive_class') || ''
    const valid =
      (classInfo.value?.class_names || []).includes(saved) ||
      (canViewAll.value && (classInfo.value?.all_classes || []).includes(saved))
    if (valid) {
      currentClass.value = saved
    } else if (!canViewAll.value) {
      currentClass.value = classInfo.value?.class_name || ''
    }
  } catch (e) {
    // 403 = 未绑定慧云班级
    classInfo.value = null
    ElMessage.error(
      e?.response?.status === 403 ? '未绑定慧云班级，无法查看云盘' : '班级信息加载失败'
    )
  } finally {
    classLoading.value = false
  }
}

const handleClassChange = (val) => {
  if (val === currentClass.value) return
  currentClass.value = val
  localStorage.setItem('shxzhy_drive_class', val)
  page.value = 1
  treeData.value = null
  expandedPaths.value = new Set()
  fetchFiles()
  loadTree()
}

/* ---------------- 计算属性 ---------------- */
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))

const lastScanText = computed(() => {
  if (!scanInfo.value) return '暂无记录'
  return formatTime(scanInfo.value.finished_at)
})

const scanStatusText = computed(() => {
  if (!scanInfo.value) return '未知'
  return scanInfo.value.status === 'success' ? '同步正常' : '同步异常'
})

const scanPillClass = computed(() => {
  if (!scanInfo.value) return 'is-muted'
  return scanInfo.value.status === 'success' ? 'is-success' : 'is-danger'
})

/** 目录树扁平化（用于缩进渲染） */
const flatTree = computed(() => {
  const out = []
  if (!treeData.value) return out

  const walk = (node, depth) => {
    const children = [...(node.children || [])].sort((a, b) => {
      if (a.type !== b.type) return a.type === 'dir' ? -1 : 1
      // 👇 自然排序：数字按数值比较，中文按拼音
      return naturalCollator.compare(String(a.name), String(b.name))
    })

    for (const child of children) {
      const isDir = child.type === 'dir'
      const expanded = isDir && expandedPaths.value.has(child.path)
      out.push({ ...child, depth, isDir, expanded })
      if (expanded) walk(child, depth + 1)
    }
  }

  walk(treeData.value, 0)
  return out
})

/* ---------------- 工具函数 ---------------- */
const pad2 = (n) => String(n).padStart(2, '0')

const formatTime = (val) => {
  if (val === null || val === undefined || val === '') return '—'

  const date =
    typeof val === 'number'
      ? new Date(val < 1e12 ? val * 1000 : val) // 兼容秒级/毫秒级时间戳
      : new Date(val)

  if (Number.isNaN(date.getTime())) return '—'

  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(
    date.getHours()
  )}:${pad2(date.getMinutes())}`
}
const formatSize = (bytes) => {
  if (bytes === null || bytes === undefined) return '—'
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  const mb = kb / 1024
  if (mb < 1024) return `${mb.toFixed(1)} MB`
  return `${(mb / 1024).toFixed(2)} GB`
}

/* ---------------- 数据请求 ---------------- */
const fetchFiles = async () => {
  listLoading.value = true
  listError.value = ''
  try {
    const res = await request.authget('/api/files', null, {
      params: {
        class_name: currentClass.value || undefined,
        page: page.value,
        page_size: pageSize,
        name: keyword.value.trim() || undefined,
        include_deleted: includeDeleted.value,
      },
    })
    const data = res?.data ?? res
    files.value = Array.isArray(data?.items) ? data.items : []
    total.value = Number(data?.total) || 0
  } catch (e) {
    listError.value = '文件列表加载失败，请稍后重试'
    files.value = []
    total.value = 0
  } finally {
    listLoading.value = false
  }
}

const loadTree = async () => {
  treeLoading.value = true
  treeError.value = ''
  try {
    const res = await request.authget('/api/files/tree', null, {
      params: {
        class_name: currentClass.value || undefined,
        include_deleted: includeDeleted.value,
      },
    })
    const data = res?.data ?? res
    treeData.value = data || { name: '', type: 'dir', path: '', children: [] }

    // // 默认展开所有目录，方便一眼看到全部文件
    // const all = new Set()
    // const walk = (node) => {
    //   ;(node.children || []).forEach((child) => {
    //     if (child.type === 'dir') {
    //       all.add(child.path)
    //       walk(child)
    //     }
    //   })
    // }
    // walk(treeData.value)
    // expandedPaths.value = all
    // 默认收起所有目录
    expandedPaths.value = new Set()
  } catch (e) {
    treeError.value = '目录结构加载失败，请稍后重试'
    treeData.value = null
  } finally {
    treeLoading.value = false
  }
}

const loadScanStatus = async () => {
  try {
    const res = await request.authget('/api/files/scan-status/latest')
    scanInfo.value = res?.data ?? res ?? null
  } catch (e) {
    scanInfo.value = null
  }
}

/* ---------------- 交互 ---------------- */
const switchView = (mode) => {
  if (viewMode.value === mode) return
  viewMode.value = mode
  if (mode === 'tree' && !treeData.value && !treeLoading.value) loadTree()
  if (mode === 'list' && !listLoading.value && !files.value.length) fetchFiles()
}

const toggleDir = (path) => {
  const next = new Set(expandedPaths.value)
  if (next.has(path)) next.delete(path)
  else next.add(path)
  expandedPaths.value = next
}

const handleSearch = () => {
  page.value = 1
  switchView('list')
  fetchFiles()
}

const clearKeyword = () => {
  keyword.value = ''
  page.value = 1
  fetchFiles()
}

const goPage = (target) => {
  if (target < 1 || target > totalPages.value) return
  page.value = target
  fetchFiles()
}

const handleRefresh = async () => {
  if (isRefreshing.value) return
  isRefreshing.value = true
  try {
    const tasks = [fetchFiles(), loadScanStatus()]
    if (viewMode.value === 'tree') tasks.push(loadTree())
    await Promise.all(tasks)
    ElMessage.success('刷新成功')
  } finally {
    isRefreshing.value = false
  }
}

const isDownloading = (id) => !!id && download.value?.id === id

const downloadText = (id, idleText) => {
  const d = download.value
  if (!d || d.id !== id) return idleText
  if (d.phase === 'preparing') return '取消'
  const pct = d.total > 0 ? ` ${Math.min(100, Math.floor((d.loaded / d.total) * 100))}%` : ''
  return `取消${pct}`
}

/** 解析 Content-Disposition，优先 RFC 5987 的 filename*（中文名走这里） */
const parseDispositionFilename = (header) => {
  if (!header) return ''
  const star = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(header)
  if (star) {
    try {
      return decodeURIComponent(star[1].trim().replace(/^"|"$/g, ''))
    } catch {
      /* 编码异常时继续尝试普通 filename */
    }
  }
  const quoted = /filename\s*=\s*"([^"]*)"/i.exec(header)
  if (quoted) return quoted[1]
  const plain = /filename\s*=\s*([^;]+)/i.exec(header)
  return plain ? plain[1].trim() : ''
}

const sanitizeFilename = (name) => {
  const invalid = /[\\/"<>:|?*]/
  let cleaned = ''
  for (const ch of String(name ?? '')) {
    // 去掉控制字符与文件系统非法字符，避免保存对话框/下载属性异常
    cleaned += ch.codePointAt(0) < 32 || invalid.test(ch) ? '_' : ch
  }
  return cleaned.trim() || 'download'
}

const fetchDownloadUrl = async (fileId) => {
  const res = await request.authget(`/api/files/${fileId}/download-url`, undefined, {
    silent: true,
  })
  const data = res?.data ?? res
  const url = data?.download_url
  if (!url) throw new Error('未获取到下载链接')
  return url
}

const readErrorDetail = async (resp) => {
  try {
    const body = await resp.json()
    if (typeof body?.detail === 'string') return body.detail
  } catch {
    /* 非 JSON 响应 */
  }
  return ''
}

const formatDownloadError = (err) => {
  if (err?.__apiMessage && err.message) return err.message
  const detail = err?.response?.data?.detail
  if (typeof detail === 'string' && detail) return detail
  if (err instanceof Error && err.message && err.message !== 'Failed to fetch') return err.message
  return '下载失败，请检查网络连接后重试'
}

/** 超过该阈值的大文件改走浏览器原生下载（默认下载目录，不占页面内存） */
const NATIVE_DOWNLOAD_THRESHOLD = 100 * 1024 * 1024

/** 原生导航下载：响应带 attachment，页面不会被替换，由浏览器下载管理器写盘 */
const triggerNativeDownload = (url) => {
  const link = document.createElement('a')
  link.href = url
  link.rel = 'noopener'
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  link.remove()
}

const handleDownload = async (item) => {
  const id = item?.id
  if (!id) return

  // 同一文件下载中再次点击 = 取消
  if (download.value?.id === id) {
    downloadAbort?.abort()
    return
  }
  if (download.value) {
    ElMessage.warning('已有文件正在下载，请稍候')
    return
  }

  const controller = new AbortController()
  downloadAbort = controller
  download.value = { id, phase: 'preparing', loaded: 0, total: 0 }
  const knownSize = Number(item.size) || 0

  try {
    const suggestedName = sanitizeFilename(item.filename || item.name || 'download')

    // 拉起下载链接；403 多为令牌失效，重签一次再试（令牌在 TTL 内可重放）
    let url = await fetchDownloadUrl(id)
    if (controller.signal.aborted) return

    // 已知是大文件：直接走浏览器原生下载，不经过页面内存
    if (knownSize >= NATIVE_DOWNLOAD_THRESHOLD) {
      triggerNativeDownload(url)
      ElMessage.success('文件较大，已交由浏览器下载，请查看下载列表')
      return
    }

    let resp = null
    for (let attempt = 0; attempt < 2; attempt++) {
      if (controller.signal.aborted) return
      // 保持为不带自定义头的简单 GET（不触发 CORS 预检）；yc-media 响应已带 no-store
      resp = await fetch(url, { signal: controller.signal })
      if (resp.status !== 403 || attempt === 1) break
      resp.body?.cancel?.()
      url = await fetchDownloadUrl(id)
    }

    if (!resp.ok) {
      const detail = await readErrorDetail(resp)
      throw new Error(detail || `下载失败（HTTP ${resp.status}）`)
    }

    const total = Number(resp.headers.get('content-length')) || 0
    const filename =
      parseDispositionFilename(resp.headers.get('content-disposition')) || suggestedName
    const contentType = resp.headers.get('content-type') || 'application/octet-stream'

    // 响应头暴露出的实际体积达到阈值：立即放弃 Blob 路径，转原生下载
    if (total >= NATIVE_DOWNLOAD_THRESHOLD) {
      resp.body?.cancel?.()
      triggerNativeDownload(url)
      ElMessage.success('文件较大，已交由浏览器下载，请查看下载列表')
      return
    }

    download.value = { id, phase: 'downloading', loaded: 0, total }

    const reader = resp.body.getReader()
    const chunks = []
    let loaded = 0
    let lastTick = 0
    const report = (force = false) => {
      const now = performance.now()
      if (!force && now - lastTick < 100) return
      lastTick = now
      if (download.value?.id === id) download.value.loaded = loaded
    }

    // item.size 缺失或不准（上游 chunked 无 Content-Length）时，边拉边判阈值
    let switchToNative = false
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
      loaded += value.byteLength
      report()
      if (loaded >= NATIVE_DOWNLOAD_THRESHOLD) {
        switchToNative = true
        break
      }
    }

    if (switchToNative) {
      try {
        await reader.cancel()
      } catch {
        /* ignore */
      }
      chunks.length = 0
      // 流可能已拉了很久，原生下载前重签一次链接，避免 300s 过期导致跳到错误页
      let nativeUrl = url
      try {
        nativeUrl = await fetchDownloadUrl(id)
      } catch {
        /* 重签失败则沿用原链接 */
      }
      triggerNativeDownload(nativeUrl)
      ElMessage.success('文件较大，已交由浏览器下载，请查看下载列表')
      return
    }

    report(true)

    // 交给浏览器按默认下载目录保存（不弹保存位置选择框）
    const blob = new Blob(chunks, { type: contentType })
    const objectUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)

    ElMessage.success('下载完成')
  } catch (err) {
    if (controller.signal.aborted || err?.name === 'AbortError') {
      ElMessage.info('已取消下载')
    } else {
      ElMessage.error(formatDownloadError(err))
    }
  } finally {
    if (downloadAbort === controller) downloadAbort = null
    if (download.value?.id === id) download.value = null
  }
}

const openDetail = async (item) => {
  detailVisible.value = true
  detailLoading.value = true
  detail.value = null
  try {
    const res = await request.authget(`/api/files/${item.id}`)
    console.log('detail', item, res) // debug
    detail.value = res?.data ?? res
  } catch (e) {
    ElMessage.error('文件详情加载失败')
    detailVisible.value = false
  } finally {
    detailLoading.value = false
  }
}

/* ---------------- 副作用 ---------------- */
watch(includeDeleted, () => {
  page.value = 1
  fetchFiles()
  if (viewMode.value === 'tree') loadTree()
})

onMounted(async () => {
  await loadClassInfo()
  fetchFiles()
  loadTree()
  loadScanStatus()
})

onBeforeUnmount(() => {
  downloadAbort?.abort()
})
</script>
<style lang="scss" scoped>
/* ===== 设计令牌：由全局 src/styles/tokens.css 统一管理 ===== */
.mirror-page {
  flex: 1;
  width: 100%;
  background: var(--bg-page);
  color: var(--text);
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
}

/* ===== 页头 ===== */
.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
}

.page-title {
  margin: 0 0 6px;
  font-size: 28px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--primary);
}

.page-subtitle {
  margin: 0;
  font-size: 13px;
  color: var(--text-secondary);
}

/* ===== 按钮 ===== */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 26px;
  border: none;
  border-radius: var(--radius-btn);
  font-family: inherit;
  font-size: 14px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: all var(--transition);
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--primary);
  color: #fff;
}

.btn-primary:not(:disabled):hover {
  background: var(--primary-hover);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(30, 64, 175, 0.25);
}

.btn-primary:not(:disabled):active {
  transform: translateY(0);
  box-shadow: none;
}

.btn-secondary {
  background: #fff;
  color: var(--text);
  border: 1px solid var(--border);
}

.btn-secondary:not(:disabled):hover {
  background: var(--bg-page);
  border-color: #d1d5db;
}

.btn-ghost {
  background: transparent;
  color: var(--text-secondary);
  border: 1px solid var(--border);
}

.btn-ghost:not(:disabled):hover {
  background: var(--bg-page);
  color: var(--text);
  border-color: #d1d5db;
}

.btn-sm {
  padding: 7px 16px;
  font-size: 13px;
}

.btn-xs {
  padding: 5px 14px;
  font-size: 12px;
}

.btn .icon {
  width: 16px;
  height: 16px;
}

.icon.spinning {
  animation: spin 0.9s linear infinite;
}

/* ===== 概览状态条 ===== */
.stat-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 20px;
  padding: 16px 20px;
  margin-bottom: 16px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-sm);
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.stat-label {
  font-size: 13px;
  color: var(--text-secondary);
}

.stat-value {
  font-size: 14px;
  font-weight: 500;
  color: var(--text);
}

.stat-sep {
  width: 1px;
  height: 16px;
  background: var(--border);
}

/* ===== 状态徽章 ===== */
.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: var(--radius-btn);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.02em;
  white-space: nowrap;
}

.status-pill .pill-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  flex: none;
}

.status-pill.is-success {
  background: var(--success-bg);
  color: var(--success-text);
}

.status-pill.is-success .pill-dot {
  background: var(--success);
}

.status-pill.is-danger {
  background: var(--danger-bg);
  color: var(--danger-text);
}

.status-pill.is-danger .pill-dot {
  background: var(--danger);
}

.status-pill.is-muted {
  background: var(--border-light);
  color: var(--text-secondary);
}

.status-pill.is-muted .pill-dot {
  background: var(--text-muted);
}

/* ===== 工具栏 ===== */
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}

.search-wrap {
  position: relative;
  flex: 1;
  min-width: 220px;
  max-width: 380px;
}

.class-select-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;

  .class-label {
    font-size: 13px;
    color: var(--text-muted);
    white-space: nowrap;
  }

  .class-select {
    box-sizing: border-box;
    height: 40px;
    padding: 0 12px;
    font-family: inherit;
    font-size: 14px;
    color: var(--text);
    background: #fff;
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    outline: none;
    cursor: pointer;
    transition: all var(--transition);

    &:hover {
      border-color: var(--primary);
    }

    &:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
  }
}

.search-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  width: 16px;
  height: 16px;
  transform: translateY(-50%);
  color: var(--text-muted);
  pointer-events: none;
}

.search-input {
  box-sizing: border-box;
  width: 100%;
  padding: 10px 36px 10px 38px;
  font-family: inherit;
  font-size: 14px;
  color: var(--text);
  background: #fff;
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  outline: none;
  transition: all var(--transition);
}

.search-input::placeholder {
  color: var(--text-muted);
}

.search-input:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(30, 64, 175, 0.1);
}

.search-clear {
  position: absolute;
  right: 12px;
  top: 50%;
  width: 20px;
  height: 20px;
  transform: translateY(-50%);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 50%;
  background: var(--border-light);
  color: var(--text-secondary);
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  transition: all var(--transition);
}

.search-clear:hover {
  background: var(--border);
  color: var(--text);
}

.toolbar-right {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
}

.segmented {
  display: inline-flex;
  gap: 2px;
  padding: 3px;
  background: var(--border-light);
  border-radius: var(--radius-btn);
}

.seg-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 16px;
  border: none;
  border-radius: var(--radius-btn);
  background: transparent;
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all var(--transition);
}

.seg-btn:hover {
  color: var(--text);
}

.seg-btn.active {
  background: #fff;
  color: var(--primary);
  box-shadow: var(--shadow-sm);
}

.seg-btn .icon {
  width: 15px;
  height: 15px;
}

.switch-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-secondary);
  cursor: pointer;
  user-select: none;
}

/* ===== 三态提示 ===== */
.state-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 60px 20px;
  background: var(--bg-page);
  border: 1px dashed var(--border);
  border-radius: var(--radius-card);
  text-align: center;
}

.state-icon {
  width: 48px;
  height: 48px;
  color: var(--text-muted);
}

.state-icon.spinning {
  color: var(--primary);
  animation: spin 0.9s linear infinite;
}

.state-title {
  margin: 0;
  font-size: 15px;
  font-weight: 500;
  color: var(--text);
}

.state-desc {
  margin: 0;
  font-size: 13px;
  color: var(--text-secondary);
}

/* ===== 文件表格 ===== */
.file-table {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}

.table-head,
.table-row {
  display: grid;
  grid-template-columns: minmax(0, 2.2fr) minmax(0, 1.3fr) 90px 150px 96px 172px;
  align-items: center;
  gap: 16px;
  padding: 14px 20px;
}

.table-head {
  background: var(--bg-page);
  border-bottom: 1px solid var(--border);
  font-size: 12px;
  font-weight: 500;
  color: var(--text-secondary);
  letter-spacing: 0.03em;
}

.table-row {
  border-bottom: 1px solid var(--border-light);
  transition: all var(--transition);
}

.table-row:last-child {
  border-bottom: none;
}

.table-row:hover {
  background: #fafbfc;
}

.col {
  min-width: 0;
}

.col-op-head {
  text-align: right;
}

.col-name {
  display: flex;
  align-items: center;
  gap: 10px;
}

.file-avatar {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: var(--primary-soft);
  color: var(--primary);
}

.file-avatar svg {
  width: 32px;
  height: 32px;
}
/* ===== 文件类型图标配色 ===== */
/* .file-avatar.icon-word,
.tree-icon.icon-word {
  color: #2b579a;
  background: rgba(43, 87, 154, 0.1);
}

.file-avatar.icon-excel,
.tree-icon.icon-excel {
  color: #217346;
  background: rgba(33, 115, 70, 0.1);
}

.file-avatar.icon-ppt,
.tree-icon.icon-ppt {
  color: #d24726;
  background: rgba(210, 71, 38, 0.1);
}

.file-avatar.icon-pdf,
.tree-icon.icon-pdf {
  color: #e5252a;
  background: rgba(229, 37, 42, 0.1);
}

.file-avatar.icon-image,
.tree-icon.icon-image {
  color: #7c3aed;
  background: rgba(124, 58, 237, 0.1);
}

.file-avatar.icon-zip,
.tree-icon.icon-zip {
  color: #b45309;
  background: rgba(180, 83, 9, 0.1);
}

.file-avatar.icon-video,
.tree-icon.icon-video {
  color: #0891b2;
  background: rgba(8, 145, 178, 0.1);
}

.file-avatar.icon-audio,
.tree-icon.icon-audio {
  color: #db2777;
  background: rgba(219, 39, 119, 0.1);
}

.file-avatar.icon-code,
.tree-icon.icon-code {
  color: #0f766e;
  background: rgba(15, 118, 110, 0.1);
}

.file-avatar.icon-file,
.tree-icon.icon-file {
  color: var(--text-muted);
  background: var(--border-light);
} */

.file-name {
  overflow: hidden;
  font-size: 14px;
  font-weight: 500;
  color: var(--text);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.table-row.is-deleted .file-name {
  color: var(--text-muted);
  text-decoration: line-through;
}
.tree-name.is-downloading {
  color: var(--text-muted);
  cursor: wait;
}
.dir-text {
  display: block;
  overflow: hidden;
  font-size: 13px;
  color: var(--text-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.col-size,
.col-time {
  font-size: 13px;
  color: var(--text-secondary);
}

.col-op {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

/* ===== 分页 ===== */
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin-top: 24px;
}

.page-btn {
  padding: 8px 20px;
  border: 1px solid var(--border);
  border-radius: var(--radius-btn);
  background: #fff;
  color: var(--text);
  font-family: inherit;
  font-size: 13px;
  cursor: pointer;
  transition: all var(--transition);
}

.page-btn:not(:disabled):hover {
  background: var(--primary-soft);
  border-color: var(--primary);
  color: var(--primary);
}

.page-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.page-info {
  font-size: 13px;
  color: var(--text-secondary);
}

/* ===== 目录树 ===== */
.tree-view {
  padding: 6px 8px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}

.tree-node {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  margin: 1px 0;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.15s ease, transform 0.15s ease;
  will-change: background-color;
}

.tree-node:hover {
  background: #f3f6fb;
}

.tree-node:active {
  background: #e8eef8;
  transform: scale(0.998);
}

.tree-node.is-file:hover {
  background: var(--primary-soft);
}

.tree-node.is-file:active {
  background: rgba(30, 64, 175, 0.14);
}

.tree-toggle {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  color: var(--text-muted);
  transition: color 0.15s ease;
}

.tree-node:hover .tree-toggle {
  color: var(--primary);
}

.tree-toggle.placeholder {
  visibility: hidden;
  cursor: default;
}

.chevron {
  width: 14px;
  height: 14px;
  transition: transform 0.22s cubic-bezier(0.4, 0, 0.2, 1);
}

.tree-toggle.open .chevron,
.chevron.open {
  transform: rotate(90deg);
}

.tree-icon {
  flex: none;
  display: inline-flex;
  width: 18px;
  height: 18px;
}

.tree-icon svg {
  width: 100%;
  height: 100%;
}

.dir-icon {
  color: var(--primary);
}

.file-icon {
  color: var(--text-muted);
}

.tree-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: var(--text);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tree-name.is-deleted {
  color: var(--text-muted);
  text-decoration: line-through;
}

.tree-count {
  flex: none;
  min-width: 18px;
  height: 18px;
  padding: 0 6px;
  border-radius: 9px;
  background: var(--border-light);
  color: var(--text-muted);
  font-size: 11px;
  line-height: 18px;
  text-align: center;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.tree-node.is-dir:hover .tree-count {
  background: #fff;
  color: var(--primary);
}

.tree-flag {
  flex: none;
}

.tree-size {
  flex: none;
  margin-right: 8px;
  font-size: 12px;
  color: var(--text-muted);
  opacity: 0.7;
  transition: opacity 0.15s ease;
}

.tree-node.is-file:hover .tree-size {
  opacity: 1;
}

/* ===== 目录树过渡动画 ===== */
.tree-enter-active,
.tree-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.tree-enter-from,
.tree-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

.tree-leave-active {
  position: absolute;
  width: 100%;
}

.tree-move {
  transition: transform 0.25s ease;
}

/* ===== 弹窗 ===== */
.modal-mask {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(4px);
}

.modal-card {
  box-sizing: border-box;
  width: 100%;
  max-width: 440px;
  padding: 24px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif;
  color: #374151;
  animation: slideUp 0.25s ease;
}

.modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

.modal-title {
  margin: 0;
  font-size: 18px;
  font-weight: 500;
  color: var(--text);
}

.modal-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--text-muted);
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
  transition: all var(--transition);
}

.modal-close:hover {
  background: var(--border-light);
  color: var(--text);
}

.modal-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 40px 0;
  font-size: 14px;
  color: var(--text-secondary);
}

.modal-loading .state-icon {
  width: 24px;
  height: 24px;
  color: var(--primary);
}

.info-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 8px 0;
  font-size: 14px;
}

.info-label {
  flex: none;
  width: 76px;
  color: var(--text-secondary);
}

.info-value {
  flex: 1;
  min-width: 0;
  font-weight: 500;
  color: var(--text);
  word-break: break-word;
}

.modal-foot {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
}

/* ===== 动画 ===== */
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* ===== 响应式 ===== */
@media (max-width: 768px) {
  .container {
    padding: 16px;
  }

  .page-header {
    flex-direction: column;
    align-items: stretch;
  }

  .page-title {
    font-size: 24px;
  }

  .header-actions .btn {
    width: 100%;
  }

  .stat-bar {
    gap: 12px;
    padding: 14px 16px;
  }

  .stat-sep {
    display: none;
  }

  .toolbar {
    flex-direction: column;
    align-items: stretch;
  }

  .search-wrap {
    max-width: none;
  }

  .toolbar-right {
    justify-content: space-between;
  }

  /* 表格转卡片 */
  .file-table {
    background: transparent;
    border: none;
    box-shadow: none;
  }

  .table-head {
    display: none;
  }

  .table-row {
    display: block;
    margin-bottom: 12px;
    padding: 16px;
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    box-shadow: var(--shadow-sm);
  }

  .table-row:hover {
    transform: translateY(-2px);
    box-shadow: var(--shadow-md);
  }

  .table-row .col {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 5px 0;
  }

  .table-row .col::before {
    content: attr(data-label);
    flex: none;
    font-size: 13px;
    color: var(--text-secondary);
  }

  .col-name {
    justify-content: flex-start !important;
    padding-bottom: 12px !important;
    margin-bottom: 6px;
    border-bottom: 1px solid var(--border-light);
  }

  .col-name::before {
    display: none;
  }

  .col-dir,
  .col-size,
  .col-time,
  .col-status {
    text-align: right;
  }

  .col-op {
    justify-content: flex-end !important;
    padding-top: 12px !important;
  }

  .col-op::before {
    display: none;
  }

  .col-op .btn {
    flex: 1;
  }

  /* 目录树 */
  .tree-node {
    padding-right: 14px;
  }

  .tree-size {
    display: none;
  }

  /* 弹窗 */
  .modal-mask {
    padding: 12px;
  }

  .modal-card {
    padding: 20px;
  }
}

@media (max-width: 380px) {
  .seg-btn span {
    display: none;
  }

  .info-label {
    width: 64px;
  }
}

/* 触屏设备：用 :active 替代 hover 效果 */
@media (hover: none) {
  .tree-node:hover {
    background: transparent;
  }

  .tree-node.is-file:hover {
    background: transparent;
  }

  .tree-node.is-dir:hover .tree-count {
    background: var(--border-light);
    color: var(--text-muted);
  }

  .tree-node.is-file:hover .tree-size {
    opacity: 0.7;
  }

  .tree-node:active {
    background: #e8eef8;
  }

  .tree-node.is-file:active {
    background: rgba(30, 64, 175, 0.14);
  }
}
</style>
