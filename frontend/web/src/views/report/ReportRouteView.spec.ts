/// <reference types="node" />
import { flushPromises, mount } from '@vue/test-utils'
import { ElSelect } from 'element-plus'
import { defineComponent } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, expect, it, vi } from 'vitest'
import { reportApi } from '@/api/report'
import { routes } from '@/router'
import { setupAuthGuard, type SessionState } from '@/router/guard'
import ReportRouteView from './ReportRouteView.vue'

/** 测试使用真实 Element Plus 的 CJS 构建。 / Use the CJS build of the actual Element Plus components in tests. */
vi.mock('element-plus', async function loadRealComponents() {
  const { createRequire } = await import('node:module')
  return createRequire(import.meta.url)('element-plus') as typeof import('element-plus')
})

/** 使用真实路由和守卫，暂用测试组件表示登录、改密入口。 / Use app routes and guards with test components for pending authentication views. */
function createReportRouter(session: SessionState) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  const placeholder = defineComponent({ template: '<div />' })
  router.addRoute({ path: '/login', component: placeholder })
  router.addRoute({ path: '/change-password', component: placeholder })
  /** 返回用例指定的会话。 / Return the session configured by the test. */
  function getSession(): SessionState {
    return session
  }
  setupAuthGuard(router, getSession)
  return router
}

afterEach(vi.restoreAllMocks)

it('mounts the report list from a deep link and keeps its filter in sync', async function testFilters() {
  const list = vi
    .spyOn(reportApi, 'list')
    .mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 })
  const router = createReportRouter({ isLoggedIn: true, mustChangePassword: false })
  await router.push('/reports?status=open')
  expect(router.currentRoute.value.matched.map(({ path }) => path)).toEqual(['/', '/reports'])
  const wrapper = mount(ReportRouteView, { global: { plugins: [router] } })
  try {
    await flushPromises()
    expect(list).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'open' }),
      expect.anything(),
    )

    wrapper.getComponent(ElSelect).vm.$emit('update:modelValue', 'all')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/reports?status=all')
    expect(list).toHaveBeenCalledTimes(2)
    expect(list.mock.calls.at(-1)?.[0]).not.toHaveProperty('status')

    await router.push('/reports?status=ignored')
    await flushPromises()
    expect(list.mock.calls.at(-1)?.[0]?.status).toBe('ignored')
    await router.push('/reports?status=ignored&status=handled')
    await flushPromises()
    expect(list.mock.calls.at(-1)?.[0]?.status).toBe('open')
  } finally {
    wrapper.unmount()
  }
})

it('uses the shared guard and keeps the report deep link when signed out', async function testGuard() {
  const signedOut = createReportRouter({ isLoggedIn: false, mustChangePassword: false })
  await signedOut.push('/reports?status=open')
  expect(signedOut.currentRoute.value).toMatchObject({
    path: '/login',
    query: { redirect: '/reports?status=open' },
  })
  const passwordChange = createReportRouter({ isLoggedIn: true, mustChangePassword: true })
  await passwordChange.push('/reports')
  expect(passwordChange.currentRoute.value.path).toBe('/change-password')
})
