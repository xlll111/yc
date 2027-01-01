<template>
  <div class="login-container">
    <div class="login-card">
      <!-- 品牌区域 -->
      <div class="brand-section">
        <div class="logo-wrapper">
          <loginIcon class="logo-icon" />
        </div>
        <h1 class="brand-title">慧云账号登录</h1>
        <p class="brand-subtitle">使用行知·慧云账号登录，首次登录需设置 YC 账号</p>
      </div>

      <!-- 慧云服务连通状态（三态常显：检测中 / 在线 / 不可用） -->
      <div class="service-banner" :class="`service-banner--${serviceStatus}`" role="status">
        <template v-if="serviceStatus === 'checking'">
          <span class="banner-spinner"></span>
          <span class="banner-text">正在检测慧云服务状态...</span>
        </template>
        <template v-else-if="serviceStatus === 'online'">
          <svg
            class="banner-icon banner-icon--check"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M20 6L9 17L4 12"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span class="banner-text">慧云服务在线</span>
        </template>
        <template v-else>
          <svg
            class="banner-icon"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M12 9V13M12 17H12.01M10.3 3.9L1.8 18C1.5 18.5 1.7 19 2.2 19.3C2.4 19.4 2.6 19.5 2.8 19.5H21.2C21.7 19.5 22.1 19.1 22.1 18.6C22.1 18.4 22 18.2 21.9 18L13.4 3.9C13.2 3.4 12.6 3.2 12.1 3.5C11.9 3.6 11.8 3.7 10.3 3.9Z"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <div class="banner-content">
            <span class="banner-text">
              {{
                serviceStatus === 'offline'
                  ? `当前服务不可用：${statusMessage || '暂时无法连接到慧云认证服务'}`
                  : '无法确认慧云服务状态，请检查网络后重试'
              }}
            </span>
            <span class="banner-guide" v-if="serviceStatus === 'offline'">
              慧云服务不可用期间，可使用已有的 YC 账号与密码登录。
            </span>
            <span class="banner-guide" v-else>
              当前网络可能异常，暂时无法确认慧云服务是否可用，请检查网络后重新检测。
            </span>
            <div class="banner-actions">
              <button
                type="button"
                class="banner-retry"
                :disabled="isChecking"
                @click="checkServiceStatus()"
              >
                {{ isChecking ? '检测中...' : '重新检测' }}
              </button>
              <button
                v-if="serviceStatus === 'offline'"
                type="button"
                class="banner-fallback"
                @click="goNormalLogin"
              >
                退回 YC 账号登录
              </button>
            </div>
          </div>
        </template>
      </div>

      <!-- 首次登录设置 YC 账号说明（常显） -->
      <div class="first-login-tip" role="note">
        <svg class="tip-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.5" />
          <path
            d="M12 11V16M12 8H12.01"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
          />
        </svg>
        <p class="tip-text">
          首次使用慧云登录时，若该慧云账号尚未绑定 YC 账号，系统会引导您<strong
            >设置 YC 用户名与密码</strong
          >并完成绑定。之后若慧云服务不可用，您可直接通过 YC 账号登录页，使用所设置的 YC
          账号与密码登录。
        </p>
      </div>

      <!-- 登录表单 -->
      <form @submit.prevent="handleLogin" class="login-form">
        <div class="input-group">
          <label for="username" class="input-label">慧云账号</label>
          <div class="input-wrapper">
            <svg
              class="input-icon"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M20 21V19C20 16.8 18.2 15 16 15H8C5.8 15 4 16.8 4 19V21"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
              />
              <circle
                cx="12"
                cy="7"
                r="4"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
              />
            </svg>
            <input
              type="text"
              id="username"
              ref="usernameInput"
              v-model="formData.username"
              placeholder="请输入慧云账号"
              autocomplete="username"
              class="form-input"
              :class="{ 'input-error': errors.username }"
              :disabled="formDisabled"
              @input="clearError('username')"
            />
          </div>
          <p v-if="errors.username" class="error-message">{{ errors.username }}</p>
        </div>

        <div class="input-group">
          <label for="password" class="input-label">慧云密码</label>
          <div class="input-wrapper">
            <svg
              class="input-icon"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 15V17M6 21H18C19.1 21 20 20.1 20 19V11C20 9.9 19.1 9 18 9H6C4.9 9 4 9.9 4 11V19C4 20.1 4.9 21 6 21Z"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
              />
              <path
                d="M8 9V7C8 4.8 9.8 3 12 3C14.2 3 16 4.8 16 7V9"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
              />
            </svg>
            <input
              :type="showPassword ? 'text' : 'password'"
              id="password"
              ref="passwordInput"
              v-model="formData.password"
              placeholder="请输入慧云密码"
              autocomplete="current-password"
              class="form-input"
              :class="{ 'input-error': errors.password }"
              :disabled="formDisabled"
              @input="clearError('password')"
            />
            <button
              type="button"
              @click="togglePasswordVisibility"
              class="password-toggle"
              :aria-label="showPassword ? '隐藏密码' : '显示密码'"
              :aria-pressed="showPassword"
            >
              <svg
                v-if="!showPassword"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M1 12C1 12 5 4 12 4C19 4 23 12 23 12"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                />
                <path
                  d="M1 12C1 12 5 20 12 20C19 20 23 12 23 12"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                />
                <circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.5" />
                <path
                  d="M21 21L3 3"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                />
              </svg>
              <svg v-else viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M1 12C1 12 5 4 12 4C19 4 23 12 23 12"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                />
                <path
                  d="M1 12C1 12 5 20 12 20C19 20 23 12 23 12"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                />
                <circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.5" />
              </svg>
            </button>
          </div>
          <p v-if="errors.password" class="error-message">{{ errors.password }}</p>
        </div>

        <div class="input-group" v-if="captchaId && !showYcDialog">
          <label for="captcha" class="input-label">验证码</label>
          <div class="input-wrapper">
            <input
              type="text"
              id="captcha"
              ref="captchaInput"
              v-model="formData.captchaValue"
              placeholder="请输入验证码"
              autocomplete="off"
              class="form-input captcha-input"
              :class="{ 'input-error': errors.captcha }"
              :disabled="formDisabled"
              aria-describedby="captcha-hint"
              @input="clearError('captcha')"
            />
            <img
              v-if="captchaImageBase64"
              :src="captchaImageBase64"
              alt="验证码"
              class="captcha-image"
            />
          </div>
          <p v-if="errors.captcha" class="error-message">{{ errors.captcha }}</p>
          <p v-else id="captcha-hint" class="captcha-hint">
            看不清？再次点击「登录」可重新获取验证码
          </p>
        </div>

        <div class="form-options">
          <label class="checkbox-label">
            <input type="checkbox" v-model="formData.rememberMe" class="checkbox-input" />
            <span class="checkbox-custom"></span>
            <span class="checkbox-text">记住我(30天)</span>
          </label>
        </div>

        <button
          type="submit"
          class="login-button"
          :disabled="isLoading || serviceStatus !== 'online'"
        >
          <span v-if="!isLoading">登录</span>
          <span v-else class="loading-spinner"></span>
        </button>

        <div class="divider">
          <span class="divider-text">其他登录方式</span>
        </div>

        <div class="signup-prompt">
          <a href="#" class="signup-link" @click.prevent="goNormalLogin">使用 YC 账号密码登录</a>
          <span class="prompt-divider">·</span>
          <a href="#" class="signup-link" @click.prevent="handleSignup">注册新账号</a>
        </div>
      </form>
    </div>

    <!-- 设置 YC 账号弹窗：慧云校验通过但该慧云账号尚未绑定 YC 账号时展示 -->
    <div
      v-if="showYcDialog"
      class="yc-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="yc-dialog-title"
      @click.self="cancelYcDialog"
    >
      <div class="yc-dialog">
        <h2 id="yc-dialog-title" class="yc-dialog-title">设置 YC 账号</h2>
        <p class="yc-dialog-desc">
          当前慧云账号尚未绑定 YC 账号。可新建一个 YC 账号并自动绑定；或取消后使用已有 YC
          账号登录，再到个人中心绑定慧云。
        </p>

        <form @submit.prevent="handleYcSubmit" class="yc-form" novalidate>
          <div class="input-group">
            <label for="yc-username" class="input-label">YC 用户名</label>
            <div class="input-wrapper">
              <input
                id="yc-username"
                ref="ycUsernameInput"
                v-model="ycForm.username"
                type="text"
                placeholder="2-20 位字母、数字或下划线"
                autocomplete="off"
                class="yc-input"
                :class="{ 'input-error': ycErrors.username }"
                :disabled="isSubmittingYc"
                @input="clearYcError('username')"
              />
            </div>
            <p v-if="ycErrors.username" class="error-message">{{ ycErrors.username }}</p>
          </div>

          <div class="input-group">
            <label for="yc-password" class="input-label">YC 密码</label>
            <div class="input-wrapper">
              <input
                id="yc-password"
                ref="ycPasswordInput"
                v-model="ycForm.password"
                :type="showYcPassword ? 'text' : 'password'"
                placeholder="请设置密码（至少6位）"
                autocomplete="new-password"
                class="yc-input yc-input--password"
                :class="{ 'input-error': ycErrors.password }"
                :disabled="isSubmittingYc"
                @input="clearYcError('password')"
              />
              <button
                type="button"
                class="password-toggle"
                :aria-label="showYcPassword ? '隐藏密码' : '显示密码'"
                :aria-pressed="showYcPassword"
                @click="showYcPassword = !showYcPassword"
              >
                <svg
                  v-if="!showYcPassword"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M1 12C1 12 5 4 12 4C19 4 23 12 23 12"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                  />
                  <path
                    d="M1 12C1 12 5 20 12 20C19 20 23 12 23 12"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                  />
                  <circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.5" />
                  <path
                    d="M21 21L3 3"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                  />
                </svg>
                <svg v-else viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path
                    d="M1 12C1 12 5 4 12 4C19 4 23 12 23 12"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                  />
                  <path
                    d="M1 12C1 12 5 20 12 20C19 20 23 12 23 12"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                  />
                  <circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.5" />
                </svg>
              </button>
            </div>
            <p v-if="ycErrors.password" class="error-message">{{ ycErrors.password }}</p>
          </div>

          <div class="input-group">
            <label for="yc-confirm-password" class="input-label">确认密码</label>
            <div class="input-wrapper">
              <input
                id="yc-confirm-password"
                ref="ycConfirmInput"
                v-model="ycForm.confirmPassword"
                :type="showYcPassword ? 'text' : 'password'"
                placeholder="请再次输入密码"
                autocomplete="new-password"
                class="yc-input yc-input--password"
                :class="{ 'input-error': ycErrors.confirmPassword }"
                :disabled="isSubmittingYc"
                @input="clearYcError('confirmPassword')"
              />
            </div>
            <p v-if="ycErrors.confirmPassword" class="error-message">
              {{ ycErrors.confirmPassword }}
            </p>
          </div>

          <!-- 第二步重新向慧云校验时仍可能再次要求验证码 -->
          <div class="input-group" v-if="captchaId">
            <label for="yc-captcha" class="input-label">验证码</label>
            <div class="input-wrapper">
              <input
                id="yc-captcha"
                ref="captchaInput"
                v-model="formData.captchaValue"
                type="text"
                placeholder="请输入验证码"
                autocomplete="off"
                class="yc-input yc-input--captcha"
                :class="{ 'input-error': errors.captcha }"
                :disabled="isSubmittingYc"
                aria-describedby="yc-captcha-hint"
                @input="clearError('captcha')"
              />
              <img
                v-if="captchaImageBase64"
                :src="captchaImageBase64"
                alt="验证码"
                class="captcha-image"
              />
            </div>
            <p v-if="errors.captcha" class="error-message">{{ errors.captcha }}</p>
            <p v-else id="yc-captcha-hint" class="captcha-hint">
              验证码一次性有效，看不清可提交后按提示重新获取
            </p>
          </div>

          <p class="yc-tip">
            YC 用户名与密码用于以后在 YC
            登录页登录（不是慧云账号密码）。新账号邮箱为空，如需邮箱相关功能请登录后在个人中心补充验证。
          </p>

          <div class="yc-actions">
            <button
              type="button"
              class="yc-btn yc-btn--ghost"
              :disabled="isSubmittingYc"
              @click="cancelYcDialog"
            >
              取消
            </button>
            <button type="submit" class="yc-btn yc-btn--primary" :disabled="isSubmittingYc">
              <span v-if="!isSubmittingYc">创建并绑定</span>
              <span v-else class="loading-spinner"></span>
            </button>
          </div>

          <a href="#" class="yc-alt-link" @click.prevent="goExistingYcLogin">
            使用已有 YC 账号登录（登录后在个人中心绑定慧云）
          </a>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import loginIcon from '@/components/icons/loginIcon.vue'
import { useUserStore } from '@/stores/userStore'
import { useRouter, useRoute } from 'vue-router'
import { resolvePostLoginTarget, safeRedirect } from '@/utils/redirect'
import { getRememberMe, setRememberMe } from '@/utils/preferences'
import { sha256Hex } from '@/utils/crypto'
import { ElMessage } from 'element-plus'
import 'element-plus/es/components/message/style/css'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

// 表单数据
const formData = reactive({
  username: '',
  password: '',
  captchaValue: '',
  rememberMe: getRememberMe(),
})

// 「记住我」勾选状态持久化
watch(
  () => formData.rememberMe,
  (val) => setRememberMe(val)
)

// 字段级错误提示
const errors = reactive({
  username: '',
  password: '',
  captcha: '',
})
const clearError = (field) => {
  if (errors[field]) errors[field] = ''
}

// 输入框引用（用于校验/失败后聚焦）
const usernameInput = ref(null)
const passwordInput = ref(null)
const captchaInput = ref(null)

// 慧云验证码（由服务端在需要时下发）
const captchaId = ref('')
const captchaImageBase64 = ref('')

// 清空当前验证码状态：下次提交不带验证码，服务端会按协议重新下发一张
const resetCaptcha = () => {
  captchaId.value = ''
  captchaImageBase64.value = ''
  formData.captchaValue = ''
  errors.captcha = ''
}

// 慧云服务连通状态：checking 检测中 / online 在线 / offline 服务端确认不可用 / unknown 无法确认
const serviceStatus = ref('checking')
const statusMessage = ref('')
// 探测请求是否在途（防重入，与 serviceStatus 分开维护）
const isChecking = ref(false)

// UI 状态
const isLoading = ref(false)
const showPassword = ref(false)

// 服务不可用 / 无法确认时禁用表单
const formDisabled = computed(
  () => serviceStatus.value === 'offline' || serviceStatus.value === 'unknown'
)

// 首次探测失败后自动静默重试一次；之后由用户手动点「重新检测」
const AUTO_RETRY_DELAY = 3000
let autoRetried = false
let autoRetryTimer = null
const clearAutoRetry = () => {
  if (autoRetryTimer) {
    clearTimeout(autoRetryTimer)
    autoRetryTimer = null
  }
}
const scheduleAutoRetry = () => {
  if (autoRetried) return
  autoRetried = true
  autoRetryTimer = window.setTimeout(() => {
    autoRetryTimer = null
    checkServiceStatus(true)
  }, AUTO_RETRY_DELAY)
}

// 检测慧云服务连通性（判断逻辑在服务端，前端只获取状态）
// isBackground：自动重试时后台探测，不把横幅切回 checking，避免闪烁
const checkServiceStatus = async (isBackground = false) => {
  if (isChecking.value) return
  isChecking.value = true
  if (!isBackground) {
    serviceStatus.value = 'checking'
    statusMessage.value = ''
  }
  try {
    const status = await userStore.fetchShxzhyStatus()
    if (!status) {
      // 接口本身失败（网络异常等）→ 无法确认，不等同于“服务不可用”
      serviceStatus.value = 'unknown'
      statusMessage.value = ''
      scheduleAutoRetry()
    } else if (status.available) {
      serviceStatus.value = 'online'
      statusMessage.value = ''
      // 已恢复在线则取消还没触发的自动重试
      clearAutoRetry()
    } else {
      // 服务端明确探测到慧云不可用
      serviceStatus.value = 'offline'
      statusMessage.value = status.message || ''
      scheduleAutoRetry()
    }
  } catch (error) {
    console.error('Check shxzhy service status failed:', error)
    serviceStatus.value = 'unknown'
    statusMessage.value = ''
    scheduleAutoRetry()
  } finally {
    isChecking.value = false
  }
}

// 切换密码可见性
const togglePasswordVisibility = () => {
  showPassword.value = !showPassword.value
}

// 提取接口异常里可直接展示的中文提示（兼容 422 的 detail 数组）
const extractApiErrorMessage = (error, fallback) => {
  const detail = error?.response?.data?.detail
  if (typeof detail === 'string' && detail.trim()) return detail
  if (Array.isArray(detail) && typeof detail[0]?.msg === 'string') return detail[0].msg
  const message = error?.response?.data?.message
  if (typeof message === 'string' && message.trim()) return message
  if (error?.__apiMessage && error?.message) return error.message
  return fallback
}

// ============ 未绑定慧云账号：设置 YC 账号弹窗 ============
const showYcDialog = ref(false)
const ycForm = reactive({
  username: '',
  password: '',
  confirmPassword: '',
})
const ycErrors = reactive({
  username: '',
  password: '',
  confirmPassword: '',
})
const showYcPassword = ref(false)
const isSubmittingYc = ref(false)
const ycUsernameInput = ref(null)
const ycPasswordInput = ref(null)
const ycConfirmInput = ref(null)

// 第一步通过慧云校验时的凭据快照（仅存内存，供第二步重新提交；不落盘、不打印）
let pendingShxzhy = null
const clearPendingShxzhy = () => {
  pendingShxzhy = null
}

const clearYcError = (field) => {
  if (ycErrors[field]) ycErrors[field] = ''
}
const resetYcErrors = () => {
  ycErrors.username = ''
  ycErrors.password = ''
  ycErrors.confirmPassword = ''
}
const resetYcForm = () => {
  ycForm.username = ''
  ycForm.password = ''
  ycForm.confirmPassword = ''
  showYcPassword.value = false
  resetYcErrors()
}

const openYcDialog = () => {
  resetYcForm()
  showYcDialog.value = true
  nextTick(() => ycUsernameInput.value?.focus())
}

// 关闭弹窗并清理：清空 YC 表单、慧云凭据快照与已用过的验证码；保留慧云账号、清空慧云密码并聚焦
const dismissYcDialog = () => {
  showYcDialog.value = false
  resetYcForm()
  clearPendingShxzhy()
  resetCaptcha()
  formData.password = ''
  nextTick(() => passwordInput.value?.focus())
}

const cancelYcDialog = () => {
  if (isSubmittingYc.value) return
  dismissYcDialog()
}

// 弹窗内本地校验（与注册页一致；YC 用户名上限 20 位以后端规则为准）
const validateYcForm = () => {
  resetYcErrors()
  let isValid = true
  const username = ycForm.username.trim()
  const usernameRegex = /^[a-zA-Z0-9_]{2,}$/
  if (!username) {
    ycErrors.username = '请输入用户名'
    isValid = false
  } else if (username.length < 2) {
    ycErrors.username = '用户名至少需要2个字符'
    isValid = false
  } else if (username.length > 20) {
    ycErrors.username = '用户名长度不能超过20个字符'
    isValid = false
  } else if (!usernameRegex.test(username)) {
    ycErrors.username = '用户名只能包含字母、数字和下划线'
    isValid = false
  }
  if (!ycForm.password) {
    ycErrors.password = '请输入密码'
    isValid = false
  } else if (ycForm.password.length < 6) {
    ycErrors.password = '密码长度至少为6位'
    isValid = false
  }
  if (!ycForm.confirmPassword) {
    ycErrors.confirmPassword = '请确认密码'
    isValid = false
  } else if (ycForm.password !== ycForm.confirmPassword) {
    ycErrors.confirmPassword = '两次输入的密码不一致'
    isValid = false
  }
  return isValid
}

// 第二步提交：用快照的慧云账密 + 用户设置的 YC 用户名与密码哈希重新调用同一接口
const handleYcSubmit = async () => {
  if (isSubmittingYc.value) return
  if (!pendingShxzhy) {
    // 快照丢失（非正常路径）：结束弹窗，让用户重新输入慧云账密
    ElMessage.error('登录状态已失效，请重新登录')
    dismissYcDialog()
    return
  }
  const ycFormValid = validateYcForm()
  errors.captcha = captchaId.value && !formData.captchaValue.trim() ? '请输入验证码' : ''
  if (!ycFormValid || errors.captcha) {
    await nextTick()
    if (ycErrors.username) ycUsernameInput.value?.focus()
    else if (ycErrors.password) ycPasswordInput.value?.focus()
    else if (ycErrors.confirmPassword) ycConfirmInput.value?.focus()
    else captchaInput.value?.focus()
    return
  }

  isSubmittingYc.value = true
  try {
    // 只提交 yc 密码的 SHA-256（64 位小写十六进制），不明文传输、不打印
    const ycPasswordHash = await sha256Hex(ycForm.password)
    const result = await userStore.shxzhyLogin({
      userName: pendingShxzhy.userName,
      password: pendingShxzhy.password,
      rememberMe: pendingShxzhy.rememberMe,
      captchaId: captchaId.value,
      captchaValue: formData.captchaValue,
      ycUsername: ycForm.username.trim(),
      ycPasswordHash,
    })
    if (result?.success) {
      ElMessage.success(result.isNewUser ? '登录成功，已为您创建并绑定 YC 账号' : '登录成功')
      showYcDialog.value = false
      resetYcForm()
      clearPendingShxzhy()
      loginSuccess()
      return
    }
    const errorCode = result?.error_code || ''
    // 用户名已被占用：不关弹窗、保留已填内容，内联提示，允许改名后再次提交
    if (errorCode === 'YC_USERNAME_TAKEN' || result?.username_taken) {
      ycErrors.username = '用户名已被使用，请换一个，或先登录已有 YC 账号后在个人中心绑定'
      await nextTick()
      ycUsernameInput.value?.focus()
      ycUsernameInput.value?.select?.()
      return
    }
    // 第二步重新向慧云校验时仍可能再次要求验证码：保留弹窗与已填内容，叠加验证码输入
    if (errorCode === 'HY_CAPTCHA_REQUIRED' || result?.data?.captcha_id) {
      const data = result?.data
      if (data?.captcha_id) {
        captchaId.value = data.captcha_id
        captchaImageBase64.value = data.captcha_image_base64
        formData.captchaValue = ''
        errors.captcha = ''
      } else if (captchaId.value) {
        // 服务端本次未下发新验证码（多为验证码错误/已过期）：清空旧验证码，下次提交重新下发
        resetCaptcha()
      }
      ElMessage.error(result?.details || '请输入验证码')
      await nextTick()
      if (captchaInput.value) {
        captchaInput.value.focus()
        captchaInput.value.select?.()
      }
      return
    }
    // 其余失败（慧云账密/服务不可用/绑定冲突等）：结束第二步，回到主表单重新输入
    if (result?.service_unavailable || errorCode === 'HY_UNAVAILABLE') {
      serviceStatus.value = 'offline'
      statusMessage.value = result?.details || '暂时无法连接到慧云认证服务'
    }
    ElMessage.error(result?.details || '登录失败，请稍后重试')
    dismissYcDialog()
  } catch (error) {
    console.error('Shxzhy login with yc account failed:', error)
    ElMessage.error(extractApiErrorMessage(error, '登录失败，请稍后重试'))
    dismissYcDialog()
  } finally {
    if (!userStore.getIsLoggedIn) isSubmittingYc.value = false
  }
}

// 弹窗内浅色遮罩点击/Esc 只允许在未提交时关闭
const handleDialogKeydown = (event) => {
  if (event.key === 'Escape' && showYcDialog.value) {
    event.preventDefault()
    cancelYcDialog()
  }
}

// 登录处理
const handleLogin = async () => {
  // 防并发提交（按钮 disabled 拦不住输入框回车）
  if (isLoading.value) return
  // 服务不可用时不允许提交，并触发一次重新检测
  if (serviceStatus.value !== 'online') {
    ElMessage.error('慧云服务当前不可用，暂时无法登录')
    checkServiceStatus()
    return
  }
  // 字段级校验（不再用 toast）
  errors.username = formData.username.trim() ? '' : '请输入慧云账号'
  errors.password = formData.password ? '' : '请输入慧云密码'
  errors.captcha = captchaId.value && !formData.captchaValue.trim() ? '请输入验证码' : ''
  if (errors.username || errors.password || errors.captcha) {
    await nextTick()
    if (errors.username) usernameInput.value?.focus()
    else if (errors.password) passwordInput.value?.focus()
    else captchaInput.value?.focus()
    return
  }
  isLoading.value = true
  // 快照本次提交的慧云凭据：第二步（设置 YC 账号）需连同慧云账密重新提交
  pendingShxzhy = {
    userName: formData.username,
    password: formData.password,
    rememberMe: formData.rememberMe,
  }
  try {
    // store 已归一化：只有真正写入登录态时 success 才为 true
    const result = await userStore.shxzhyLogin({
      userName: pendingShxzhy.userName,
      password: pendingShxzhy.password,
      rememberMe: pendingShxzhy.rememberMe,
      captchaId: captchaId.value,
      captchaValue: formData.captchaValue,
    })
    if (result?.success) {
      // 账号密码规则已在上方“自动注册说明”常驻提示中说明，这里合并为一条成功提示
      clearPendingShxzhy()
      ElMessage.success(result.isNewUser ? '登录成功，已为您创建并绑定 YC 账号' : '登录成功')
      // 立即跳转，不再等待；loading 保持到页面被替换，避免空窗期被重复点击
      loginSuccess()
      return
    }
    const errorCode = result?.error_code || ''
    // 服务端探测到慧云不可达
    if (result?.service_unavailable || errorCode === 'HY_UNAVAILABLE') {
      clearPendingShxzhy()
      serviceStatus.value = 'offline'
      statusMessage.value = result?.details || '暂时无法连接到慧云认证服务'
      ElMessage.error('当前服务不可用，请稍后再试')
      return
    }
    // 慧云已通过，但该慧云账号尚未绑定 YC 账号：弹出“设置 YC 账号”步骤
    // 只认 error_code / requires_yc_account，不把 requires_binding 理解为“可绑定同名账号”
    if (errorCode === 'YC_ACCOUNT_REQUIRED' || result?.requires_yc_account) {
      openYcDialog()
      return
    }
    // 慧云要求验证码：展示验证码输入框与图片
    const data = result?.data
    const gotNewCaptcha = Boolean(data?.captcha_id)
    const hadCaptcha = Boolean(captchaId.value)
    if (gotNewCaptcha) {
      captchaId.value = data.captcha_id
      captchaImageBase64.value = data.captcha_image_base64
      formData.captchaValue = ''
      errors.captcha = ''
    } else if (hadCaptcha) {
      // 方案 B：服务端本次未下发新验证码（多为验证码错误/已过期）。
      // 清空旧验证码状态，下次提交不带验证码，服务端会按协议重新下发，无需整页刷新。
      resetCaptcha()
    }
    clearPendingShxzhy()
    let errorText =
      result?.details ||
      (errorCode === 'HY_ROLE_UNSUPPORTED'
        ? '该慧云账号角色不支持登录'
        : '登录失败，请检查慧云账号和密码')
    if (!gotNewCaptcha && hadCaptcha) {
      errorText += '，请再次点击登录获取新验证码'
    }
    ElMessage.error(errorText)
    // 失败后聚焦：拿到了新验证码就聚焦验证码框，否则聚焦密码框并全选（用户名保留）
    await nextTick()
    if (gotNewCaptcha && captchaInput.value) {
      captchaInput.value.focus()
      captchaInput.value.select?.()
    } else {
      passwordInput.value?.focus()
      passwordInput.value?.select?.()
    }
  } catch (error) {
    // 慧云登录为静默请求：页面统一提示一次，优先展示服务端给出的原因
    console.error('Shxzhy login failed:', error)
    clearPendingShxzhy()
    ElMessage.error(extractApiErrorMessage(error, '登录失败，请稍后重试'))
    await nextTick()
    passwordInput.value?.focus()
    passwordInput.value?.select?.()
  } finally {
    if (!userStore.getIsLoggedIn) isLoading.value = false
  }
}

const loginSuccess = () => {
  // 优先回到 redirect 指向的站内页面，否则按角色决定默认落地页（管理员→控制台，其余→个人中心）
  router.replace(resolvePostLoginTarget(route.query.redirect, userStore.getUserRole))
}

// 前往普通登录页
const goNormalLogin = () => {
  const redirect = safeRedirect(route.query.redirect)
  router.replace({ path: '/login', query: redirect ? { redirect } : {} })
}

// 弹窗内“使用已有 YC 账号登录”：清理弹窗内敏感数据后前往普通登录页（保留 redirect）
const goExistingYcLogin = () => {
  showYcDialog.value = false
  resetYcForm()
  clearPendingShxzhy()
  resetCaptcha()
  formData.password = ''
  goNormalLogin()
}

// 注册处理（保留回跳目标，注册完成回到登录页后仍能回到原页面）
const handleSignup = () => {
  const redirect = safeRedirect(route.query.redirect)
  router.push({ path: '/register', query: redirect ? { redirect } : {} })
}

onMounted(() => {
  checkServiceStatus()
  window.addEventListener('keydown', handleDialogKeydown)
})

onBeforeUnmount(() => {
  clearAutoRetry()
  window.removeEventListener('keydown', handleDialogKeydown)
  // 卸载时清理内存中的明文凭据
  clearPendingShxzhy()
})
</script>

<style lang="scss" scoped>
.login-container {
  @include flex-center;
  background: linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%);
  padding: $spacing-8;
  flex: auto;
}

.login-card {
  max-width: 480px;
  width: 100%;
  @include card-base;
  padding: $spacing-13 $spacing-11;

  &:hover {
    box-shadow: $shadow-card-hover;
  }
}

.brand-section {
  text-align: center;
  margin-bottom: $spacing-11;
}

.logo-wrapper {
  @include flex-center;
  display: inline-flex;
  width: 56px;
  height: 56px;
  background: $color-primary-alpha-10;
  border-radius: $radius-lg;
  margin-bottom: $spacing-10;
}

.logo-icon {
  width: 32px;
  height: 32px;
  color: $color-primary;
}

.brand-title {
  @include font-family-base;
  font-weight: 500;
  font-size: 28px;
  color: $color-primary;
  margin-bottom: $spacing-4;
  letter-spacing: -0.3px;
}

.brand-subtitle {
  @include font-family-base;
  font-size: $font-size-base;
  color: $color-text-base;
  font-weight: 400;
}

// 慧云服务状态横幅
.service-banner {
  @include flex-center;
  gap: $spacing-4;
  padding: $spacing-5 $spacing-8;
  border-radius: $radius-md;
  font-size: $font-size-base;
  margin-bottom: $spacing-6;
  line-height: 1.5;

  &--checking {
    background: $color-warning-bg;
    color: $color-warning-text;
  }

  &--online {
    background: $color-success-bg;
    color: $color-success-text;
  }

  &--offline,
  &--unknown {
    background: $color-danger-bg;
    color: $color-danger-text;
    align-items: flex-start;
    text-align: left;
  }
}

.banner-spinner {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  border: 2px solid $color-warning-border;
  border-top-color: $color-warning;
  border-radius: 50%;
  animation: banner-spin 0.8s linear infinite;
}

@keyframes banner-spin {
  to {
    transform: rotate(360deg);
  }
}

.banner-icon {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  margin-top: 1px;
}

.banner-content {
  @include flex-column;
  gap: $spacing-3;
  flex: 1;
}

.banner-text {
  @include font-family-base;
}

.banner-retry {
  align-self: flex-start;
  background: none;
  border: 1px solid $color-danger-border;
  border-radius: $radius-base;
  color: $color-danger;
  cursor: pointer;
  font-size: $font-size-sm;
  padding: $spacing-2 $spacing-6;
  transition: all $transition-base;

  &:hover:not(:disabled) {
    background: $color-danger-hover-bg;
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
}

.banner-guide {
  @include font-family-base;
  font-size: $font-size-sm;
  line-height: 1.6;
}

.banner-actions {
  display: flex;
  flex-wrap: wrap;
  gap: $spacing-4;
}

.banner-fallback {
  background: $color-bg-white;
  border: 1px solid $color-primary;
  border-radius: $radius-base;
  color: $color-primary;
  cursor: pointer;
  font-size: $font-size-sm;
  font-weight: 500;
  padding: $spacing-2 $spacing-6;
  transition: all $transition-base;

  &:hover {
    background: $color-primary-light;
  }
}

// 首次登录自动注册说明
.first-login-tip {
  display: flex;
  align-items: flex-start;
  gap: $spacing-4;
  padding: $spacing-5 $spacing-7;
  margin-bottom: $spacing-11;
  background: $color-primary-light;
  border: 1px solid $color-primary-alpha-20;
  border-radius: $radius-md;
  line-height: 1.6;
}

.tip-icon {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  margin-top: 1px;
  color: $color-primary;
}

.tip-text {
  @include font-family-base;
  flex: 1;
  margin: 0;
  font-size: $font-size-sm;
  color: $color-text-base;

  strong {
    color: $color-primary-dark;
    font-weight: 600;
  }
}

.login-form {
  @include flex-column;
  gap: $spacing-11;
}

.input-group {
  @include flex-column;
  gap: $spacing-4;
}

.input-label {
  @include font-family-base;
  font-size: $font-size-base;
  font-weight: 500;
  color: $color-text-base;
}

.input-wrapper {
  position: relative;
  @include flex-center;
}

.input-icon {
  position: absolute;
  left: $spacing-7;
  width: 18px;
  height: 18px;
  color: $color-text-tertiary;
  pointer-events: none;
  transition: color $transition-base;
}

.form-input {
  @include input-base;
  padding: $spacing-6 $spacing-7 $spacing-6 42px;

  &::placeholder {
    color: $color-text-tertiary;
  }

  &:disabled {
    background: $color-bg-card;
    cursor: not-allowed;
    opacity: 0.7;
  }
}

.form-input.input-error {
  border-color: $color-danger;

  &:focus {
    border-color: $color-danger;
    box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.1);
  }
}

.error-message {
  margin: 0;
  font-size: $font-size-sm;
  line-height: 1.4;
  color: $color-danger;
  @include font-family-base;
}

.captcha-hint {
  margin: 0;
  font-size: $font-size-sm;
  line-height: 1.4;
  color: $color-text-tertiary;
  @include font-family-base;
}

.captcha-input {
  // 验证码输入框没有左侧图标，不需要 .form-input 预留的 42px 左内边距
  padding-left: $spacing-7;
  padding-right: 120px;
}

.captcha-image {
  position: absolute;
  right: $spacing-4;
  height: 34px;
  border-radius: $radius-sm;
  border: 1px solid $color-border;
  user-select: none;
}

.password-toggle {
  position: absolute;
  right: $spacing-7;
  background: none;
  border: none;
  cursor: pointer;
  @include flex-center;
  padding: 0;
  color: $color-text-tertiary;
  transition: color $transition-base;

  svg {
    width: 18px;
    height: 18px;
  }

  &:hover {
    color: $color-text-base;
  }

  &:focus-visible {
    outline: 2px solid $color-primary;
    outline-offset: 2px;
    border-radius: $radius-sm;
    color: $color-primary;
  }
}

.captcha-input ~ .password-toggle {
  display: none;
}

.form-options {
  @include flex-between;
  font-size: $font-size-base;
}

.checkbox-label {
  @include flex-center;
  gap: $spacing-4;
  cursor: pointer;
  @include font-family-base;
  color: $color-text-base;
}

.checkbox-input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
}

.checkbox-custom {
  width: 18px;
  height: 18px;
  border: 1.5px solid $color-border;
  border-radius: $radius-sm;
  background: $color-bg-white;
  transition: all $transition-base;
  position: relative;
}

.checkbox-input:checked + .checkbox-custom {
  background-color: $color-primary;
  border-color: $color-primary;

  &::after {
    content: '';
    box-sizing: content-box;
    position: absolute;
    left: 5px;
    top: 2px;
    width: 4px;
    height: 8px;
    border: solid white;
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
  }
}

.checkbox-input:focus-visible + .checkbox-custom {
  outline: 2px solid $color-primary;
  outline-offset: 2px;
}

.checkbox-text {
  font-size: $font-size-base;
  user-select: none;
}

.signup-link {
  color: $color-primary;
  font-size: $font-size-base;
  font-weight: 500;
  transition: opacity $transition-base;

  &:hover {
    opacity: 0.8;
    text-decoration: underline;
  }
}

.login-button {
  width: 100%;
  @include btn-primary;
  padding: $spacing-6 $spacing-10;
  font-size: $font-size-2xl;
  min-height: 48px;

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: $shadow-primary-hover;
  }

  &:active:not(:disabled) {
    transform: translateY(0);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
}

.loading-spinner {
  @include loading-spinner(20px, 2px);
  border: 2px solid #e5e7eb29;
  border-top-color: white;
}

.divider {
  display: flex;
  align-items: center;
  gap: $spacing-6;
  color: $color-text-tertiary;
  font-size: $font-size-sm;

  &::before,
  &::after {
    content: '';
    flex: 1;
    height: 1px;
    background: $color-border;
  }
}

.signup-prompt {
  @include flex-center;
  gap: $spacing-4;
  text-align: center;
  font-size: $font-size-base;
  color: $color-text-base;
  @include font-family-base;
}

.prompt-divider {
  color: $color-text-tertiary;
}

// ============ 设置 YC 账号弹窗 ============
.yc-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: $spacing-8;
  background: rgba(15, 23, 42, 0.45);
  overflow-y: auto;
}

.yc-dialog {
  width: 100%;
  max-width: 440px;
  max-height: calc(100vh - 48px);
  overflow-y: auto;
  background: $color-bg-white;
  border-radius: $radius-md;
  box-shadow: $shadow-modal;
  padding: $spacing-11 $spacing-10;
  box-sizing: border-box;
}

.yc-dialog-title {
  @include font-family-base;
  margin: 0 0 $spacing-5;
  font-size: $font-size-6xl;
  font-weight: 500;
  color: $color-primary;
}

.yc-dialog-desc {
  @include font-family-base;
  margin: 0 0 $spacing-9;
  font-size: $font-size-sm;
  line-height: 1.6;
  color: $color-text-base;
}

.yc-form {
  @include flex-column;
  gap: $spacing-9;
}

.yc-input {
  @include input-base;
  padding: $spacing-5 $spacing-7;

  &::placeholder {
    color: $color-text-tertiary;
  }

  &:disabled {
    background: $color-bg-card;
    cursor: not-allowed;
    opacity: 0.7;
  }

  &.input-error {
    border-color: $color-danger;

    &:focus {
      border-color: $color-danger;
      box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.1);
    }
  }
}

.yc-input--password {
  padding-right: 44px;
}

.yc-input--captcha {
  padding-right: 120px;
}

.yc-tip {
  @include font-family-base;
  margin: 0;
  font-size: $font-size-sm;
  line-height: 1.6;
  color: $color-text-tertiary;
}

.yc-actions {
  display: flex;
  gap: $spacing-6;
}

.yc-btn {
  flex: 1;
  min-height: 42px;
  padding: $spacing-5 $spacing-8;
  border-radius: $radius-md;
  font-family: inherit;
  font-size: $font-size-base;
  font-weight: 500;
  cursor: pointer;
  transition: all $transition-base;

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
}

.yc-btn--primary {
  @include flex-center;
  background: $color-primary;
  border: 1px solid $color-primary;
  color: $color-text-white;

  &:hover:not(:disabled) {
    background: $color-primary-dark;
    border-color: $color-primary-dark;
  }
}

.yc-btn--ghost {
  background: $color-bg-white;
  border: 1px solid $color-border;
  color: $color-text-base;

  &:hover:not(:disabled) {
    background: $color-bg-hover;
  }
}

.yc-alt-link {
  display: block;
  text-align: center;
  font-size: $font-size-sm;
  color: $color-primary;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
}

@include mobile {
  .login-container {
    padding: $spacing-8;
  }

  .login-card {
    padding: $spacing-11 $spacing-10;
  }

  .brand-title {
    font-size: 24px;
  }

  .logo-wrapper {
    width: 48px;
    height: 48px;
  }

  .logo-icon {
    width: 28px;
    height: 28px;
  }

  .form-input {
    padding: $spacing-5 $spacing-6 $spacing-5 38px;
  }

  .input-icon {
    left: $spacing-6;
    width: 16px;
    height: 16px;
  }

  .login-button {
    padding: $spacing-5 $spacing-8;
    font-size: 15px;
  }

  .form-options {
    font-size: 13px;
  }

  .yc-dialog {
    padding: $spacing-9 $spacing-8;
  }

  .yc-dialog-title {
    font-size: $font-size-6xl;
  }
}
</style>
