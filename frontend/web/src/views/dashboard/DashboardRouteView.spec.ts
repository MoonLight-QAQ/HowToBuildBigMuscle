/// <reference types="node" />
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { defineComponent } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { dashboardApi } from '@/api/dashboard'
import { routes } from '@/router'
import { setupAuthGuard, type SessionState } from '@/router/guard'
import DashboardRouteView from './DashboardRouteView.vue'
import { createSummary } from './dashboard-test-data'

/** 复用真实 Element Plus 组件的 CJS 构建。 / Use the CJS build of the actual Element Plus components. */
vi.mock('element-plus', async function loadRealComponents() {
  const { createRequire } = await import('node:module')
  return createRequire(import.meta.url)('element-plus') as typeof import('element-plus')
})

const placeholder = defineComponent({ template: '<div />' })

/** 使用应用路由和守卫；尚未合入的会话入口由测试组件表示。 / Use app routes and guards with placeholders for pending auth views. */
function createDashboardRouter(session: SessionState) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.addRoute({ path: '/login', component: placeholder })
  router.addRoute({ path: '/change-password', component: placeholder })
  router.addRoute({ path: '/:pathMatch(.*)*', redirect: '/' })
  /** 返回本用例的会话。 / Return the session supplied by this test. */
  function getSession() {
    return session
  }
  setupAuthGuard(router, getSession)
  return router
}

afterEach(vi.restoreAllMocks)

it('shows the summary at the guarded home route with unavailable destinations', async function testHome() {
  const get = vi.spyOn(dashboardApi, 'get').mockResolvedValue(createSummary())
  const router = createDashboardRouter({ isLoggedIn: true, mustChangePassword: false })
  await router.push('/')
  expect(router.currentRoute.value.name).toBe('Dashboard')
  expect(router.currentRoute.value.matched).toHaveLength(2)
  const wrapper = mount(DashboardRouteView, { global: { plugins: [router] } })
  try {
    await flushPromises()
    expect(get).toHaveBeenCalledTimes(1)
    expect(wrapper.text()).toContain('演示线下城市')
    expect(wrapper.text()).toContain('演示快递城市')
    expect(wrapper.findAll('.task strong').map((count) => count.text())).toEqual([
      '3',
      '2',
      '1',
      '4',
    ])
    expect(wrapper.findAll('button.task:disabled')).toHaveLength(4)
    expect(wrapper.text()).not.toContain('去改配送')
  } finally {
    wrapper.unmount()
  }
})

it('passes the right filters to registered destinations', async function testDestinations() {
  vi.spyOn(dashboardApi, 'get').mockResolvedValue(createSummary())
  const router = createDashboardRouter({ isLoggedIn: true, mustChangePassword: false })
  for (const path of ['/orders', '/refunds', '/reports', '/delivery']) {
    router.addRoute({ path, component: placeholder })
  }
  await router.push('/')
  const wrapper = mount(DashboardRouteView, { global: { plugins: [router] } })
  try {
    await flushPromises()
    const tasks = wrapper.findAll('button.task:enabled')
    const expected = [
      '/orders?status=pending',
      '/orders?status=delivering',
      '/refunds?status=open',
      '/reports?status=open',
    ]
    expect(tasks).toHaveLength(expected.length)
    for (const [index, task] of tasks.entries()) {
      await task.trigger('click')
      await flushPromises()
      expect(router.currentRoute.value.fullPath).toBe(expected[index])
    }
    const delivery = wrapper.findAll('button').find((button) => button.text() === '去改配送')
    expect(delivery).toBeDefined()
    await delivery?.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/delivery')
  } finally {
    wrapper.unmount()
  }
})

it('redirects signed-out and password-change sessions away from home', async function testHomeGuard() {
  const signedOut = createDashboardRouter({ isLoggedIn: false, mustChangePassword: false })
  await signedOut.push('/')
  expect(signedOut.currentRoute.value).toMatchObject({ path: '/login', query: { redirect: '/' } })
  const passwordChange = createDashboardRouter({ isLoggedIn: true, mustChangePassword: true })
  await passwordChange.push('/')
  expect(passwordChange.currentRoute.value.path).toBe('/change-password')
})
