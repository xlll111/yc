<template>
  <div class="admin-logs-container">
    <div class="page-header">
      <div>
        <h1 class="page-title">日志查询</h1>
        <p class="page-subtitle">
          管理员专用（role = 99）· 用于事后排查问题，结果按时间倒序，游标分页加载
        </p>
      </div>
    </div>

    <!-- 查询条件 -->
    <section class="filter-card">
      <div class="filter-head">
        <h2 class="section-title">查询条件</h2>
        <span class="filter-tip">
          未选级别且未填定位条件时，默认只查最近 1 小时的 ERROR / CRITICAL；填写任一条件或选择「不限级别」可查看全部级别
        </span>
      </div>

      <div class="filter-grid">
        <div class="field field-wide">
          <label class="field-label">级别 level</label>
          <div class="level-row">
            <label class="check-chip all-chip" :class="{ active: form.levelAll }">
              <input type="checkbox" v-model="form.levelAll" @change="onLevelAllChange" />
              <span>不限级别 (all)</span>
            </label>
            <label
              v-for="lv in LEVEL_OPTIONS"
              :key="lv"
              class="check-chip"
              :class="[
                levelClass(lv),
                { active: !form.levelAll && form.levels.includes(lv), disabled: form.levelAll },
              ]"
            >
              <input
                type="checkbox"
                :value="lv"
                v-model="form.levels"
                :disabled="form.levelAll"
                @change="onLevelItemChange"
              />
              <span>{{ lv }}</span>
            </label>
          </div>
        </div>

        <div class="field">
          <label class="field-label" for="f-category">分类 category</label>
          <select id="f-category" v-model="form.category" class="control">
            <option v-for="opt in CATEGORY_OPTIONS" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </div>

        <div class="field">
          <label class="field-label" for="f-event">事件 event</label>
          <input id="f-event" v-model.trim="form.event" class="control" placeholder="如 login_failed" />
        </div>

        <div class="field">
          <label class="field-label" for="f-outcome">结果 outcome</label>
          <input
            id="f-outcome"
            v-model.trim="form.outcome"
            class="control"
            placeholder="如 success / fail / rejected"
          />
        </div>

        <div class="field">
          <label class="field-label" for="f-reason">原因 reason</label>
          <input
            id="f-reason"
            v-model.trim="form.reason"
            class="control"
            placeholder="如 bad_password / client_offline"
          />
        </div>

        <div class="field">
          <label class="field-label" for="f-request-id">请求链路 request_id</label>
          <input
            id="f-request-id"
            v-model.trim="form.requestId"
            class="control"
            placeholder="响应头 X-Request-ID"
          />
        </div>

        <div class="field">
          <label class="field-label" for="f-user-id">用户 ID user_id</label>
          <input id="f-user-id" v-model.trim="form.userId" class="control" placeholder="数字，如 12" />
        </div>

        <div class="field">
          <label class="field-label" for="f-client-uuid">终端 UUID client_uuid</label>
          <input
            id="f-client-uuid"
            v-model.trim="form.clientUuid"
            class="control"
            placeholder="如 client-xxx"
          />
        </div>

        <div class="field">
          <label class="field-label" for="f-fingerprint">聚合指纹 fingerprint</label>
          <input
            id="f-fingerprint"
            v-model.trim="form.fingerprint"
            class="control"
            placeholder="同一错误重复发生时查全量"
          />
        </div>

        <div class="field">
          <label class="field-label" for="f-path">路径前缀 path</label>
          <input id="f-path" v-model.trim="form.path" class="control" placeholder="如 /api/files" />
        </div>

        <div class="field">
          <label class="field-label" for="f-time-preset">时间范围</label>
          <select id="f-time-preset" v-model="form.timePreset" class="control">
            <option v-for="opt in TIME_PRESETS" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </div>

        <template v-if="form.timePreset === 'custom'">
          <div class="field">
            <label class="field-label" for="f-since">开始时间 since（北京时间）</label>
            <input
              id="f-since"
              type="datetime-local"
              v-model="form.sinceLocal"
              class="control"
            />
          </div>
          <div class="field">
            <label class="field-label" for="f-until">结束时间 until（北京时间）</label>
            <input
              id="f-until"
              type="datetime-local"
              v-model="form.untilLocal"
              class="control"
            />
          </div>
        </template>

        <div class="field">
          <label class="field-label" for="f-limit">每页条数 limit（1~200）</label>
          <input
            id="f-limit"
            v-model.trim="form.limit"
            type="number"
            min="1"
            max="200"
            class="control"
          />
        </div>
      </div>

      <div class="filter-actions">
        <button class="btn primary" :disabled="loading" @click="runSearch">
          {{ loading ? '查询中...' : '查询' }}
        </button>
        <button class="btn ghost" :disabled="loading" @click="resetForm">重置</button>
        <span v-if="lastRequestId" class="request-id-hint">
          本次 X-Request-ID：<code>{{ lastRequestId }}</code>
          <button class="link-btn" @click="copyText(lastRequestId, 'Request ID')">复制</button>
        </span>
      </div>
    </section>

    <!-- 查询结果 -->
    <section class="result-card">
      <div class="result-head">
        <div class="result-summary">
          <span class="result-count">已加载 <strong>{{ items.length }}</strong> 条</span>
          <span v-if="lastCount !== null" class="muted">本次请求返回 {{ lastCount }} 条</span>
          <span class="muted">{{ hasMore ? '仍有更多日志' : '已到末尾' }}</span>
        </div>
        <div class="result-tools">
          <button v-if="items.length" class="link-btn" @click="collapseAll">全部收起</button>
          <button class="btn small" :disabled="loading" @click="runSearch">刷新</button>
        </div>
      </div>

      <div v-if="serverFilterEntries.length" class="effective-filters">
        <span class="effective-label">服务端生效条件</span>
        <span v-for="f in serverFilterEntries" :key="f.label" class="filter-pill">
          <em>{{ f.label }}</em>{{ f.value }}
        </span>
      </div>

      <!-- 首次加载 -->
      <div v-if="loading && !items.length" class="state-block">
        <Spinner inline text="正在查询日志..." />
      </div>

      <!-- 首次加载失败 -->
      <div v-else-if="error && !items.length" class="state-block error">
        <p class="state-title">加载失败</p>
        <p class="state-desc">{{ error }}</p>
        <button class="btn primary" @click="runSearch">重试</button>
      </div>

      <!-- 空结果 -->
      <div v-else-if="!items.length" class="state-block">
        <p class="state-title">没有符合条件的日志</p>
        <p class="state-desc">可尝试扩大时间范围、选择「不限级别 (all)」或减少筛选条件</p>
      </div>

      <!-- 日志列表 -->
      <template v-else>
        <div class="log-list">
          <article
            v-for="item in items"
            :key="item.id"
            class="log-item"
            :class="levelClass(item.level)"
          >
            <div class="log-row" @click="toggleExpand(item.id)">
              <span class="level-badge" :class="levelClass(item.level)">
                {{ item.level || 'LOG' }}
              </span>
              <span class="log-ts" :title="item.ts">{{ formatDateTime(item.ts) }}</span>
              <div class="log-main">
                <div class="log-msg">{{ item.message || '(无消息)' }}</div>
                <div class="log-tags">
                  <span v-if="item.category" class="tag">{{ item.category }}</span>
                  <span v-if="item.logger" class="tag ghost">{{ item.logger }}</span>
                  <span v-if="item.event" class="tag event">{{ item.event }}</span>
                  <span v-if="item.outcome" class="tag" :class="outcomeClass(item.outcome)">
                    {{ item.outcome }}
                  </span>
                  <span v-if="item.reason" class="tag ghost">reason: {{ item.reason }}</span>
                  <span v-if="item.method || item.path" class="tag mono">
                    {{ item.method }} {{ item.path }}
                  </span>
                  <span v-if="item.status != null" class="tag" :class="statusClass(item.status)">
                    {{ item.status }}
                  </span>
                  <span v-if="item.duration_ms != null" class="tag ghost">
                    {{ item.duration_ms }}ms
                  </span>
                </div>
              </div>
              <span class="expand-arrow" :class="{ open: expandedIds.has(item.id) }">▾</span>
            </div>

            <div v-if="expandedIds.has(item.id)" class="log-detail">
              <div class="detail-grid">
                <div class="detail-cell">
                  <span class="detail-key">时间 (UTC)</span>
                  <span class="detail-val mono">{{ item.ts }}</span>
                </div>
                <div class="detail-cell">
                  <span class="detail-key">ID</span>
                  <span class="detail-val mono">{{ item.id }}</span>
                </div>
                <div v-if="item.request_id" class="detail-cell">
                  <span class="detail-key">Request ID</span>
                  <span class="detail-val mono">
                    {{ item.request_id }}
                    <button class="link-btn" @click.stop="copyText(item.request_id, 'Request ID')">
                      复制
                    </button>
                    <button class="link-btn" @click.stop="drillDown('requestId', item.request_id)">
                      按此查询
                    </button>
                  </span>
                </div>
                <div v-if="item.user_id != null" class="detail-cell">
                  <span class="detail-key">用户 ID</span>
                  <span class="detail-val mono">
                    {{ item.user_id }}
                    <button
                      class="link-btn"
                      @click.stop="drillDown('userId', String(item.user_id))"
                    >
                      按此查询
                    </button>
                  </span>
                </div>
                <div v-if="item.client_uuid" class="detail-cell">
                  <span class="detail-key">终端 UUID</span>
                  <span class="detail-val mono">
                    {{ item.client_uuid }}
                    <button class="link-btn" @click.stop="copyText(item.client_uuid, '终端 UUID')">
                      复制
                    </button>
                    <button class="link-btn" @click.stop="drillDown('clientUuid', item.client_uuid)">
                      按此查询
                    </button>
                  </span>
                </div>
                <div v-if="item.fingerprint" class="detail-cell">
                  <span class="detail-key">指纹</span>
                  <span class="detail-val mono">
                    {{ item.fingerprint }}
                    <button class="link-btn" @click.stop="copyText(item.fingerprint, '指纹')">
                      复制
                    </button>
                    <button class="link-btn" @click.stop="drillDown('fingerprint', item.fingerprint)">
                      按此查询
                    </button>
                  </span>
                </div>
                <div v-if="item.event" class="detail-cell">
                  <span class="detail-key">事件</span>
                  <span class="detail-val mono">
                    {{ item.event }}
                    <button class="link-btn" @click.stop="drillDown('event', item.event)">
                      按此查询
                    </button>
                  </span>
                </div>
                <div v-if="item.outcome" class="detail-cell">
                  <span class="detail-key">结果</span>
                  <span class="detail-val mono">
                    {{ item.outcome }}
                    <button class="link-btn" @click.stop="drillDown('outcome', item.outcome)">
                      按此查询
                    </button>
                  </span>
                </div>
                <div v-if="item.reason" class="detail-cell">
                  <span class="detail-key">原因</span>
                  <span class="detail-val mono">
                    {{ item.reason }}
                    <button class="link-btn" @click.stop="drillDown('reason', item.reason)">
                      按此查询
                    </button>
                  </span>
                </div>
                <div v-if="item.path" class="detail-cell">
                  <span class="detail-key">路由</span>
                  <span class="detail-val mono">
                    {{ item.method }} {{ item.path }}
                    <button class="link-btn" @click.stop="drillDown('path', item.path)">
                      按前缀查询
                    </button>
                  </span>
                </div>
                <div v-if="item.category" class="detail-cell">
                  <span class="detail-key">分类</span>
                  <span class="detail-val mono">
                    {{ item.category }}
                    <button
                      v-if="isKnownCategory(item.category)"
                      class="link-btn"
                      @click.stop="drillDown('category', item.category)"
                    >
                      按此查询
                    </button>
                  </span>
                </div>
                <div v-if="item.logger" class="detail-cell">
                  <span class="detail-key">logger</span>
                  <span class="detail-val mono">{{ item.logger }}</span>
                </div>
                <div v-if="item.env" class="detail-cell">
                  <span class="detail-key">环境 env</span>
                  <span class="detail-val mono">{{ item.env }}</span>
                </div>
                <div v-if="item.release" class="detail-cell">
                  <span class="detail-key">版本 release</span>
                  <span class="detail-val mono">{{ item.release }}</span>
                </div>
              </div>

              <div v-if="item.stack" class="detail-block">
                <div class="detail-block-head">
                  <span>stack</span>
                  <button class="link-btn" @click.stop="copyText(item.stack, '堆栈')">复制</button>
                </div>
                <pre class="code-block stack">{{ item.stack }}</pre>
              </div>

              <div v-if="hasExtra(item.extra)" class="detail-block">
                <div class="detail-block-head">
                  <span>extra</span>
                  <button
                    class="link-btn"
                    @click.stop="copyText(formatJson(item.extra), 'extra')"
                  >
                    复制
                  </button>
                </div>
                <pre class="code-block">{{ formatJson(item.extra) }}</pre>
              </div>

              <div class="detail-actions">
                <button class="link-btn" @click.stop="copyItemJson(item)">复制整条 JSON</button>
              </div>
            </div>
          </article>
        </div>

        <div class="load-more-bar">
          <button
            v-if="hasMore"
            class="btn primary"
            :disabled="loadingMore"
            @click="loadMore"
          >
            {{ loadingMore ? '加载中...' : '加载更多' }}
          </button>
          <span v-else class="muted">已加载全部结果</span>
        </div>
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import Spinner from '@/components/Spinner.vue'
import {
  adminApi,
  type AdminLogFilters,
  type AdminLogItem,
  type AdminLogQuery,
  type AdminLogResponse,
} from '@/api/admin'
import { formatDateTime } from '@/utils/dateFilters'

const LEVEL_OPTIONS = ['ERROR', 'CRITICAL', 'WARNING', 'INFO', 'DEBUG'] as const

const CATEGORY_OPTIONS = [
  { value: '', label: '全部' },
  { value: 'app', label: 'app（应用）' },
  { value: 'access', label: 'access（访问）' },
  { value: 'audit', label: 'audit（审计）' },
]

const TIME_PRESETS = [
  { value: '', label: '默认（最近 1 小时）' },
  { value: '15m', label: '最近 15 分钟' },
  { value: '1h', label: '最近 1 小时' },
  { value: '6h', label: '最近 6 小时' },
  { value: '24h', label: '最近 24 小时' },
  { value: '7d', label: '最近 7 天' },
  { value: 'custom', label: '自定义时间' },
]

const DURATION_MS: Record<string, number> = {
  '15m': 15 * 60 * 1000,
  '1h': 60 * 60 * 1000,
  '6h': 6 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
}

const FILTER_LABELS: Array<[string, string]> = [
  ['level', '级别'],
  ['category', '分类'],
  ['event', '事件'],
  ['outcome', '结果'],
  ['reason', '原因'],
  ['request_id', 'request_id'],
  ['user_id', 'user_id'],
  ['client_uuid', 'client_uuid'],
  ['fingerprint', 'fingerprint'],
  ['path', 'path'],
  ['since', 'since'],
  ['until', 'until'],
  ['before_id', 'before_id'],
  ['limit', 'limit'],
]

const createInitialForm = () => ({
  levels: [] as string[],
  levelAll: false,
  category: '',
  event: '',
  outcome: '',
  reason: '',
  requestId: '',
  userId: '',
  clientUuid: '',
  fingerprint: '',
  path: '',
  timePreset: '',
  sinceLocal: '',
  untilLocal: '',
  limit: '50',
})

const form = reactive(createInitialForm())

// ---------- 查询状态 ----------
const items = ref<AdminLogItem[]>([])
const loading = ref(false)
const loadingMore = ref(false)
const error = ref('')
const hasMore = ref(false)
const nextBeforeId = ref<number | null>(null)
const lastCount = ref<number | null>(null)
const serverFilters = ref<AdminLogFilters | null>(null)
const lastRequestId = ref('')
const expandedIds = ref<Set<number>>(new Set())
/** 当前分页所用的筛选快照（翻页时保持不变） */
const activeQuery = ref<AdminLogQuery>({})

let requestSeq = 0
let controller: AbortController | null = null

// ---------- 工具函数 ----------
const genRequestId = (): string => {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID().replace(/-/g, '')
    }
  } catch {
    // 忽略，走降级
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`
}

/** 时间戳 → 北京时间 datetime-local 输入值（YYYY-MM-DDTHH:mm） */
const toBeijingInput = (ms: number): string => {
  return new Date(ms + 8 * 60 * 60 * 1000).toISOString().slice(0, 16)
}

/** datetime-local 值按北京时间补全为 ISO8601（+08:00） */
const toBeijingIso = (value: string): string => {
  if (value.length === 16) return `${value}:00+08:00`
  return `${value}+08:00`
}

const extractErrorMessage = (err: unknown): string => {
  const e = err as {
    response?: { status?: number; data?: { detail?: unknown; message?: unknown } }
    message?: string
  }
  const status = e?.response?.status
  const data = e?.response?.data
  const detail = data?.detail
  if (typeof detail === 'string' && detail.trim()) return detail
  if (Array.isArray(detail)) {
    const first = detail[0] as { msg?: unknown } | undefined
    if (typeof first?.msg === 'string' && first.msg.trim()) return first.msg
  }
  if (typeof data?.message === 'string' && data.message.trim()) return data.message
  if (status === 403) return '权限不足：仅 role=99 的管理员可访问日志查询'
  if (status === 400) return '查询参数不合法，请检查时间范围、级别和分类'
  if (typeof e?.message === 'string' && e.message.trim() && e.message !== '请求失败') {
    return e.message
  }
  return '日志查询失败，请稍后重试'
}

// ---------- 表单联动 ----------
const onLevelAllChange = () => {
  if (form.levelAll) form.levels = []
}

const onLevelItemChange = () => {
  if (form.levels.length > 0) form.levelAll = false
}

watch(
  () => form.timePreset,
  (val) => {
    if (val === 'custom') {
      const now = Date.now()
      if (!form.sinceLocal) form.sinceLocal = toBeijingInput(now - DURATION_MS['1h']!)
      if (!form.untilLocal) form.untilLocal = toBeijingInput(now)
    }
  },
)

// ---------- 构造查询参数 ----------
const buildTimeRange = (): { since?: string; until?: string } | null => {
  const preset = form.timePreset
  if (!preset) return {}
  if (preset === 'custom') {
    const result: { since?: string; until?: string } = {}
    let sinceMs: number | null = null
    let untilMs: number | null = null
    if (form.sinceLocal) {
      const iso = toBeijingIso(form.sinceLocal)
      sinceMs = new Date(iso).getTime()
      if (Number.isNaN(sinceMs)) {
        ElMessage.warning('开始时间格式不正确')
        return null
      }
      result.since = iso
    }
    if (form.untilLocal) {
      const iso = toBeijingIso(form.untilLocal)
      untilMs = new Date(iso).getTime()
      if (Number.isNaN(untilMs)) {
        ElMessage.warning('结束时间格式不正确')
        return null
      }
      result.until = iso
    }
    if (sinceMs !== null && untilMs !== null && sinceMs > untilMs) {
      ElMessage.warning('开始时间不能晚于结束时间')
      return null
    }
    return result
  }
  const delta = DURATION_MS[preset]
  if (!delta) return {}
  return { since: new Date(Date.now() - delta).toISOString() }
}

const buildQuery = (): AdminLogQuery | null => {
  const query: AdminLogQuery = {}

  if (form.levelAll) {
    query.level = 'all'
  } else if (form.levels.length > 0) {
    query.level = form.levels.join(',')
  }

  if (form.category) query.category = form.category
  if (form.event) query.event = form.event
  if (form.outcome) query.outcome = form.outcome
  if (form.reason) query.reason = form.reason
  if (form.requestId) query.request_id = form.requestId
  if (form.clientUuid) query.client_uuid = form.clientUuid
  if (form.fingerprint) query.fingerprint = form.fingerprint
  if (form.path) query.path = form.path

  if (form.userId) {
    if (!/^\d+$/.test(form.userId)) {
      ElMessage.warning('用户 ID 需为数字')
      return null
    }
    query.user_id = Number(form.userId)
  }

  const limit = Number(form.limit)
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) {
    ElMessage.warning('每页条数需为 1~200 的整数')
    return null
  }
  query.limit = limit

  const timeRange = buildTimeRange()
  if (timeRange === null) return null
  Object.assign(query, timeRange)

  return query
}

// ---------- 请求 ----------
const loadPage = async (query: AdminLogQuery, append: boolean) => {
  controller?.abort()
  controller = new AbortController()
  const seq = ++requestSeq
  const requestId = genRequestId()
  lastRequestId.value = requestId

  if (append) {
    loadingMore.value = true
  } else {
    loading.value = true
    error.value = ''
    items.value = []
    hasMore.value = false
    nextBeforeId.value = null
    lastCount.value = null
    serverFilters.value = null
    expandedIds.value = new Set()
  }

  try {
    const data: AdminLogResponse = await adminApi.getLogs(query, {
      signal: controller.signal,
      requestId,
    })
    if (seq !== requestSeq) return
    const list = Array.isArray(data?.items) ? data.items : []
    items.value = append ? [...items.value, ...list] : list
    lastCount.value = typeof data?.count === 'number' ? data.count : list.length
    hasMore.value = Boolean(data?.has_more)
    nextBeforeId.value = data?.next_before_id ?? null
    if (data?.filters) serverFilters.value = data.filters
  } catch (err: unknown) {
    const e = err as { code?: string; name?: string }
    if (e?.code === 'ERR_CANCELED' || e?.name === 'CanceledError' || e?.name === 'AbortError') {
      return
    }
    if (seq !== requestSeq) return
    const message = extractErrorMessage(err)
    if (append) {
      ElMessage.error(`加载更多失败：${message}`)
    } else {
      error.value = message
    }
  } finally {
    if (seq === requestSeq) {
      loading.value = false
      loadingMore.value = false
    }
  }
}

const runSearch = () => {
  const query = buildQuery()
  if (!query) return
  activeQuery.value = query
  void loadPage(query, false)
}

const loadMore = () => {
  if (loading.value || loadingMore.value || !hasMore.value) return
  const beforeId = nextBeforeId.value
  if (beforeId === null) return
  void loadPage({ ...activeQuery.value, before_id: beforeId }, true)
}

const resetForm = () => {
  Object.assign(form, createInitialForm())
  runSearch()
}

onMounted(() => {
  runSearch()
})

onBeforeUnmount(() => {
  requestSeq++
  controller?.abort()
})

// ---------- 展示辅助 ----------
const expandedToggle = (id: number) => {
  const next = new Set(expandedIds.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  expandedIds.value = next
}

const toggleExpand = (id: number) => expandedToggle(id)

const collapseAll = () => {
  expandedIds.value = new Set()
}

const levelClass = (level?: string | null): string => {
  const l = (level || '').toUpperCase()
  if (l === 'CRITICAL' || l === 'FATAL') return 'level-critical'
  if (l === 'ERROR') return 'level-error'
  if (l === 'WARNING' || l === 'WARN') return 'level-warning'
  if (l === 'INFO') return 'level-info'
  if (l === 'DEBUG' || l === 'TRACE') return 'level-debug'
  return 'level-default'
}

const outcomeClass = (outcome?: string | null): string => {
  const o = (outcome || '').toLowerCase()
  if (o === 'success') return 'tag-success'
  if (o === 'fail' || o === 'failure' || o === 'error') return 'tag-danger'
  if (o === 'rejected' || o === 'deferred') return 'tag-warn'
  return 'tag-ghost'
}

const statusClass = (status?: number | null): string => {
  if (status === null || status === undefined) return ''
  if (status >= 500) return 'tag-danger'
  if (status >= 400) return 'tag-warn'
  return 'tag-success'
}

const isKnownCategory = (category: string): boolean => {
  return ['app', 'access', 'audit'].includes(category)
}

const hasExtra = (extra?: Record<string, unknown> | null): boolean => {
  if (!extra || typeof extra !== 'object') return false
  return Object.keys(extra).length > 0
}

const formatJson = (value: unknown): string => {
  if (value === null || value === undefined) return '{}'
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}

const copyText = async (text: string | null | undefined, label: string): Promise<void> => {
  if (!text) return
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      ElMessage.success(`${label}已复制`)
      return
    }
    throw new Error('clipboard unavailable')
  } catch {
    try {
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      ElMessage.success(`${label}已复制`)
    } catch {
      ElMessage.error('复制失败，请手动选择文本复制')
    }
  }
}

const copyItemJson = (item: AdminLogItem) => {
  void copyText(JSON.stringify(item, null, 2), '日志 JSON')
}

const drillDown = (
  field:
    | 'requestId'
    | 'fingerprint'
    | 'clientUuid'
    | 'event'
    | 'outcome'
    | 'reason'
    | 'userId'
    | 'path'
    | 'category',
  value: string | null | undefined,
) => {
  if (!value) return
  switch (field) {
    case 'requestId':
      form.requestId = value
      break
    case 'fingerprint':
      form.fingerprint = value
      break
    case 'clientUuid':
      form.clientUuid = value
      break
    case 'event':
      form.event = value
      break
    case 'outcome':
      form.outcome = value
      break
    case 'reason':
      form.reason = value
      break
    case 'userId':
      form.userId = value
      break
    case 'path':
      form.path = value
      break
    case 'category':
      form.category = value
      break
  }
  runSearch()
}

const serverFilterEntries = computed(() => {
  const filters = serverFilters.value
  if (!filters) return []
  const obj = filters as Record<string, unknown>
  const rows: Array<{ label: string; value: string }> = []
  for (const [key, label] of FILTER_LABELS) {
    if (!(key in obj)) continue
    const raw = obj[key]
    if (raw === undefined || raw === null || raw === '') continue
    let value: string
    if (Array.isArray(raw)) {
      value = raw.length ? raw.join(', ') : '（空）'
    } else if (key === 'since' || key === 'until') {
      value = `${formatDateTime(String(raw))}（${String(raw)}）`
    } else {
      value = String(raw)
    }
    rows.push({ label, value })
  }
  return rows
})
</script>

<style scoped>
.admin-logs-container {
  max-width: 1280px;
  width: 100%;
  margin: 0 auto;
  padding: 24px;
  box-sizing: border-box;
  color: var(--text);
}

.page-header {
  margin-bottom: 20px;
}

.page-title {
  margin: 0;
  font-size: 1.875rem;
  font-weight: 500;
  color: var(--text);
  letter-spacing: -0.01em;
}

.page-subtitle {
  margin: 8px 0 0;
  font-size: 0.875rem;
  color: var(--text-secondary);
}

/* ---------- 筛选卡片 ---------- */
.filter-card,
.result-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-sm);
}

.filter-card {
  padding: 18px 22px 20px;
  margin-bottom: 18px;
}

.filter-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px 16px;
  margin-bottom: 16px;
}

.section-title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 600;
  color: #1f2937;
  display: flex;
  align-items: center;
}

.section-title::before {
  content: '';
  display: inline-block;
  width: 4px;
  height: 18px;
  margin-right: 10px;
  border-radius: 4px;
  background: var(--primary);
}

.filter-tip {
  font-size: 0.78rem;
  color: var(--text-secondary);
  line-height: 1.5;
}

.filter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 14px 18px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.field-wide {
  grid-column: 1 / -1;
}

.field-label {
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--text-secondary);
}

.control {
  width: 100%;
  box-sizing: border-box;
  height: 36px;
  padding: 0 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  background: #fff;
  color: var(--text);
  font-size: 0.875rem;
  font-family: inherit;
  outline: none;
  transition:
    border-color var(--transition),
    box-shadow var(--transition);
}

.control:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px rgba(30, 64, 175, 0.12);
}

.control::placeholder {
  color: var(--text-muted);
}

/* 级别选择 */
.level-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.check-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-btn);
  background: #fff;
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--text);
  cursor: pointer;
  user-select: none;
  transition: all var(--transition);
}

.check-chip input {
  margin: 0;
  accent-color: var(--primary);
  cursor: pointer;
}

.check-chip:hover {
  border-color: var(--primary);
  color: var(--primary);
}

.check-chip.disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.check-chip.disabled:hover {
  border-color: var(--border);
  color: var(--text);
}

.check-chip.active {
  border-color: var(--primary);
  background: var(--primary-soft);
  color: var(--primary);
}

.check-chip.level-critical.active,
.check-chip.level-error.active {
  border-color: var(--danger);
  background: var(--danger-bg);
  color: var(--danger-text);
}

.check-chip.level-warning.active {
  border-color: #d97706;
  background: #fffbeb;
  color: #b45309;
}

.check-chip.level-info.active {
  border-color: #2563eb;
  background: #eff6ff;
  color: #1d4ed8;
}

.check-chip.level-debug.active {
  border-color: #6b7280;
  background: #f3f4f6;
  color: #374151;
}

/* 操作按钮 */
.filter-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-top: 18px;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 26px;
  border-radius: var(--radius-btn);
  border: 1px solid transparent;
  font-size: 0.9rem;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
  transition: all var(--transition);
  letter-spacing: 0.2px;
}

.btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
  box-shadow: none;
}

.btn.primary {
  background: var(--primary);
  color: #fff;
  box-shadow: 0 4px 6px rgba(30, 64, 175, 0.2);
}

.btn.primary:hover:not(:disabled) {
  background: var(--primary-hover);
  transform: translateY(-1px);
  box-shadow: 0 6px 12px rgba(30, 64, 175, 0.25);
}

.btn.ghost {
  background: #fff;
  color: var(--text);
  border-color: var(--border);
}

.btn.ghost:hover:not(:disabled) {
  border-color: var(--primary);
  color: var(--primary);
  background: var(--primary-soft);
}

.btn.small {
  padding: 6px 18px;
  font-size: 0.8rem;
  background: #fff;
  color: var(--text);
  border-color: var(--border);
}

.btn.small:hover:not(:disabled) {
  border-color: var(--primary);
  color: var(--primary);
  background: var(--primary-soft);
}

.request-id-hint {
  font-size: 0.78rem;
  color: var(--text-secondary);
  word-break: break-all;
}

.request-id-hint code {
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--border-light);
  color: var(--text);
  font-size: 0.75rem;
}

.link-btn {
  background: none;
  border: none;
  padding: 0 4px;
  color: var(--primary);
  font-size: 0.78rem;
  font-family: inherit;
  cursor: pointer;
  transition: color var(--transition);
  white-space: nowrap;
}

.link-btn:hover {
  color: var(--primary-hover);
  text-decoration: underline;
}

/* ---------- 结果区域 ---------- */
.result-card {
  padding: 16px 20px 20px;
}

.result-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 16px;
  margin-bottom: 12px;
}

.result-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 16px;
  font-size: 0.88rem;
}

.result-count strong {
  color: var(--primary);
  font-size: 1.05rem;
}

.muted {
  color: var(--text-secondary);
  font-size: 0.8rem;
}

.result-tools {
  display: flex;
  align-items: center;
  gap: 10px;
}

.effective-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  margin-bottom: 14px;
  border-radius: var(--radius-card);
  background: var(--bg-page);
  border: 1px dashed var(--border);
}

.effective-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-secondary);
}

.filter-pill {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  padding: 2px 10px;
  border-radius: var(--radius-btn);
  background: #fff;
  border: 1px solid var(--border);
  font-size: 0.74rem;
  color: var(--text);
  max-width: 100%;
  word-break: break-all;
}

.filter-pill em {
  font-style: normal;
  color: var(--text-muted);
}

/* 状态块 */
.state-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 56px 20px;
  text-align: center;
  background: var(--bg-page);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
}

.state-block.error {
  background: var(--danger-bg);
  border-color: #fecaca;
}

.state-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: #1f2937;
}

.state-block.error .state-title {
  color: var(--danger-text);
}

.state-desc {
  margin: 0;
  font-size: 0.85rem;
  color: var(--text-secondary);
  line-height: 1.6;
  max-width: 560px;
  word-break: break-word;
}

/* 日志列表 */
.log-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.log-item {
  border: 1px solid var(--border);
  border-left: 4px solid var(--border);
  border-radius: var(--radius-card);
  background: #fff;
  overflow: hidden;
  transition:
    box-shadow var(--transition),
    border-color var(--transition);
}

.log-item:hover {
  box-shadow: var(--shadow-sm);
}

.log-item.level-critical {
  border-left-color: #991b1b;
}

.log-item.level-error {
  border-left-color: var(--danger);
}

.log-item.level-warning {
  border-left-color: #f59e0b;
}

.log-item.level-info {
  border-left-color: #3b82f6;
}

.log-item.level-debug {
  border-left-color: #9ca3af;
}

.log-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 14px;
  cursor: pointer;
}

.log-row:hover {
  background: #fafbfc;
}

.level-badge {
  flex-shrink: 0;
  min-width: 72px;
  padding: 3px 8px;
  border-radius: 6px;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.3px;
  text-align: center;
  color: #fff;
  background: #6b7280;
}

.level-badge.level-critical {
  background: #7f1d1d;
}

.level-badge.level-error {
  background: var(--danger);
}

.level-badge.level-warning {
  background: #f59e0b;
}

.level-badge.level-info {
  background: #3b82f6;
}

.level-badge.level-debug {
  background: #9ca3af;
}

.log-ts {
  flex-shrink: 0;
  padding-top: 3px;
  font-size: 0.78rem;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.log-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.log-msg {
  font-size: 0.9rem;
  font-weight: 500;
  color: #1f2937;
  line-height: 1.5;
  word-break: break-word;
}

.log-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tag {
  display: inline-flex;
  align-items: center;
  padding: 1px 8px;
  border-radius: var(--radius-btn);
  border: 1px solid var(--border);
  background: var(--bg-page);
  color: var(--text);
  font-size: 0.72rem;
  line-height: 1.6;
  max-width: 100%;
  word-break: break-all;
}

.tag.ghost {
  color: var(--text-secondary);
}

.tag.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.tag.event {
  border-color: #c7d2fe;
  background: #eef2ff;
  color: #3730a3;
}

.tag.tag-success {
  border-color: #bbf7d0;
  background: var(--success-bg);
  color: var(--success-text);
}

.tag.tag-danger {
  border-color: #fecaca;
  background: var(--danger-bg);
  color: var(--danger-text);
}

.tag.tag-warn {
  border-color: #fde68a;
  background: #fffbeb;
  color: #b45309;
}

.tag.tag-ghost {
  color: var(--text-secondary);
}

.expand-arrow {
  flex-shrink: 0;
  padding-top: 2px;
  color: var(--text-muted);
  font-size: 0.85rem;
  transition: transform var(--transition);
}

.expand-arrow.open {
  transform: rotate(180deg);
}

/* 详情 */
.log-detail {
  padding: 14px 16px 16px;
  border-top: 1px solid var(--border-light);
  background: #fafbfc;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 10px 18px;
}

.detail-cell {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.detail-key {
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

.detail-val {
  font-size: 0.8rem;
  color: var(--text);
  word-break: break-all;
  line-height: 1.5;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.detail-block {
  margin-top: 12px;
}

.detail-block-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-secondary);
}

.code-block {
  margin: 0;
  padding: 10px 12px;
  max-height: 320px;
  overflow: auto;
  border-radius: var(--radius-card);
  border: 1px solid var(--border);
  background: #1e293b;
  color: #e2e8f0;
  font-size: 0.75rem;
  line-height: 1.6;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  white-space: pre-wrap;
  word-break: break-word;
}

.detail-actions {
  margin-top: 10px;
  text-align: right;
}

.load-more-bar {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 18px 0 4px;
}

/* ---------- 响应式 ---------- */
@media (max-width: 768px) {
  .admin-logs-container {
    padding: 16px;
  }

  .page-title {
    font-size: 1.5rem;
  }

  .filter-card {
    padding: 14px 14px 16px;
  }

  .result-card {
    padding: 14px 12px 16px;
  }

  .filter-grid {
    grid-template-columns: 1fr;
  }

  .filter-actions .btn {
    flex: 1 1 auto;
  }

  .request-id-hint {
    flex-basis: 100%;
  }

  .log-row {
    flex-wrap: wrap;
    gap: 8px;
  }

  .log-ts {
    padding-top: 4px;
  }

  .log-main {
    flex-basis: 100%;
    order: 3;
  }

  .expand-arrow {
    margin-left: auto;
  }

  .detail-grid {
    grid-template-columns: 1fr;
  }
}
</style>
