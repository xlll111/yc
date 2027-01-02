// api/admin.ts
// 管理员接口：日志查询（仅 role=99 管理员可用）
import { request } from '@/utils/request'

/** 管理员日志条目（GET /admin/logs） */
export interface AdminLogItem {
  id: number
  /** UTC ISO 时间 */
  ts: string
  level: string
  category: string
  logger: string
  event: string
  message: string
  request_id: string | null
  user_id: number | null
  client_uuid: string | null
  method: string | null
  path: string | null
  status: number | null
  duration_ms: number | null
  outcome: string | null
  reason: string | null
  env: string | null
  release: string | null
  extra: Record<string, unknown>
  stack: string | null
  fingerprint: string | null
}

/** 服务端返回的实际生效筛选条件 */
export interface AdminLogFilters {
  /** 实际生效级别；不限制级别时为 "all" */
  level?: string[] | string
  category?: string
  event?: string
  outcome?: string
  reason?: string
  request_id?: string
  user_id?: number
  client_uuid?: string
  fingerprint?: string
  path?: string
  since?: string
  until?: string
  before_id?: number | null
  limit?: number
  [key: string]: unknown
}

/** GET /admin/logs 的 data 载荷 */
export interface AdminLogResponse {
  items: AdminLogItem[]
  count: number
  has_more: boolean
  next_before_id: number | null
  filters: AdminLogFilters
}

/** GET /admin/logs 查询参数（全部可选） */
export interface AdminLogQuery {
  /** 逗号分隔多选，如 "ERROR,CRITICAL"；"all" 表示不限级别 */
  level?: string
  /** app / access / audit */
  category?: string
  event?: string
  outcome?: string
  reason?: string
  /** 请求链路 ID（响应头 X-Request-ID） */
  request_id?: string
  user_id?: number
  client_uuid?: string
  /** 聚合指纹 */
  fingerprint?: string
  /** 路由模板前缀匹配 */
  path?: string
  /** ISO8601，默认最近 1 小时 */
  since?: string
  /** ISO8601，默认当前时间 */
  until?: string
  /** 游标分页：只返回 id 小于该值的记录 */
  before_id?: number
  /** 每页条数，默认 50，范围 1~200 */
  limit?: number
}

export interface AdminLogRequestOptions {
  signal?: AbortSignal
  /** 本次请求的 X-Request-ID，便于管理员自己串联排查 */
  requestId?: string
}

export const adminApi = {
  getLogs(params: AdminLogQuery, options: AdminLogRequestOptions = {}): Promise<AdminLogResponse> {
    return request.authget<AdminLogResponse>('/admin/logs', params, {
      ...(options.signal ? { signal: options.signal } : {}),
      ...(options.requestId ? { headers: { 'X-Request-ID': options.requestId } } : {}),
    })
  },
}
