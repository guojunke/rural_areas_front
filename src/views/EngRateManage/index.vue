<template>
  <div class="app-container">
    <el-card shadow="never">
      <template #header>
        <div class="rate_head">
          <span>{{ route.meta.title }}</span>
          <span class="rate_head_tip">
            日进度报告为移动端写入的只读数据；进度填报的字段项由服务端字典
            <code>/api/progress/getProcessItems</code> 下发。
          </span>
        </div>
      </template>

      <el-tabs v-model="activeTab">
        <el-tab-pane label="日进度报告" name="daily">
          <DailyReport v-if="activeTab === 'daily'" />
        </el-tab-pane>
        <el-tab-pane label="进度填报" name="progress">
          <ProgressEntry v-if="activeTab === 'progress'" />
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRoute } from 'vue-router';
import DailyReport from './DailyReport.vue';
import ProgressEntry from './ProgressEntry.vue';

const route = useRoute();
const activeTab = ref('daily');
</script>

<style lang="scss" scoped>
.rate_head {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.rate_head > span:first-child {
  padding-left: 10px;
  border-left: 3px solid var(--cyan);
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.3px;
}

.rate_head_tip {
  font-size: 12px;
  font-weight: 400;
  color: var(--dim);

  code {
    padding: 1px 6px;
    font-family: var(--mono);
    font-size: 12px;
    color: var(--cyan);
    background: var(--panel2);
    border: 1px solid var(--line);
    border-radius: 4px;
  }
}
</style>
