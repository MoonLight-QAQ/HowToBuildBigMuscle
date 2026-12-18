<script setup lang="ts">
import { useRouter } from 'vue-router'
import { DASHBOARD_TASKS, type DashboardCountKey } from '@/constants/dashboard'
import DashboardView from './DashboardView.vue'

const router = useRouter()
const orderPath = '/orders'
const refundPath = '/refunds'
const reportPath = '/reports'
const deliveryPath = '/delivery'
const taskPaths: Record<DashboardCountKey, string> = {
  pendingOrderCount: orderPath,
  deliveringOrderCount: orderPath,
  openRefundCount: refundPath,
  openReportCount: reportPath,
}

/** 只启用有对应页面的入口，兜底路由不算。 / Enable destinations with their own route record, excluding the catch-all. */
function hasDestination(path: string): boolean {
  return router.getRoutes().some((record) => record.path === path)
}

const availableTasks = DASHBOARD_TASKS.map(({ key }) => key).filter((key) =>
  hasDestination(taskPaths[key]),
)
const deliveryLinkAvailable = hasDestination(deliveryPath)

/** 前往已注册的业务页面，并传递卡片对应的筛选。 / Open a registered destination and carry the card's filter. */
function openPage(path: string, status?: 'pending' | 'delivering' | 'open'): void {
  if (hasDestination(path)) void router.push({ path, query: { status } })
}
</script>

<template>
  <DashboardView
    :available-tasks="availableTasks"
    :delivery-link-available="deliveryLinkAvailable"
    @open-orders="openPage(orderPath, $event)"
    @open-refunds="openPage(refundPath, $event)"
    @open-reports="openPage(reportPath, $event)"
    @open-delivery="openPage(deliveryPath)"
  />
</template>
