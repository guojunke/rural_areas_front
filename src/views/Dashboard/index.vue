<template>
  <div class="app-container dashboard">
    <div class="tech-hero">
      <div>
        <h1>智慧高标 · 数字指挥中心 <span class="tech-tag cyan">LIVE</span></h1>
        <p>贯通标段、工程量与现场进度的一体化管理视图。所有数据按当前账号的数据权限实时过滤。</p>
      </div>
      <div class="clock">
        <b>{{ clock }}</b>
        <span>{{ today }}</span>
      </div>
    </div>

    <div class="dash-toolbar">
      <span class="tech-tag">数据范围：{{ userStore.userInfo?.roleName || '当前账号' }}</span>
      <span v-if="error" class="tech-tag red">后端接口暂不可用，显示占位数据</span>
      <div class="spacer"></div>
      <button class="tech-btn sm" @click="load">
        <el-icon><Refresh /></el-icon> 刷新数据
      </button>
    </div>

    <div class="tech-grid g4" style="margin-bottom: 16px">
      <div v-for="kpi in kpis" :key="kpi.label" class="kpi tech-panel">
        <div class="top">
          <div class="ico" :style="{ color: kpi.color }"><el-icon><component :is="kpi.icon" /></el-icon></div>
          <span class="lbl">{{ kpi.label }}</span>
        </div>
        <div class="val">
          {{ kpi.value }}<small>{{ kpi.unit }}</small>
          <span class="trend">{{ kpi.trend }}</span>
        </div>
        <svg class="spark" viewBox="0 0 100 22" preserveAspectRatio="none">
          <polyline :points="sparkPoints(kpi.seed)" fill="none" :stroke="kpi.color" stroke-width="2" opacity=".85" />
        </svg>
      </div>
    </div>

    <div class="tech-grid g21" style="margin-bottom: 16px">
      <div class="tech-panel">
        <div class="tech-panel-head">
          <h2>标段进度总览</h2>
          <span class="sub">按平均完工率排序</span>
          <span class="spacer"></span>
          <button class="tech-btn sm" @click="router.push('/EngRateManage')">
            查看进度明细 <el-icon><ArrowRight /></el-icon>
          </button>
        </div>
        <div class="panel-body">
          <div v-for="(p, i) in tenderProgress" :key="p.tenderId" class="bar-row">
            <div class="bar-top">
              <span>{{ p.tenderName }} <span class="sub-cell">{{ p.quantityCount }} 项工程量</span></span>
              <b>{{ p.progress }}%</b>
            </div>
            <div class="bar-track">
              <div class="bar-fill" :class="{ v2: i === 1, v3: i > 1 }" :style="{ width: p.progress + '%' }"></div>
            </div>
          </div>
          <el-empty v-if="!tenderProgress.length" description="暂无工程量进度数据" :image-size="60" />
        </div>
      </div>

      <div class="tech-panel">
        <div class="tech-panel-head">
          <h2>工程类型分布</h2>
          <span class="spacer"></span>
          <span class="sub">共 {{ data.quantityCount || 0 }} 项</span>
        </div>
        <div class="panel-body">
          <div class="donut-wrap">
            <div class="donut">
              <svg viewBox="0 0 150 150">
                <circle cx="75" cy="75" r="56" fill="none" stroke="var(--panel3)" stroke-width="17" />
                <circle
                  v-for="(seg, i) in donutSegments"
                  :key="seg.type"
                  cx="75"
                  cy="75"
                  r="56"
                  fill="none"
                  :stroke="donutColors[i % donutColors.length]"
                  stroke-width="17"
                  :stroke-dasharray="seg.dash"
                  :stroke-dashoffset="seg.offset"
                  opacity=".92"
                />
              </svg>
              <div class="center"><b>{{ data.quantityCount || 0 }}</b><span>工程量条目</span></div>
            </div>
            <div class="legend">
              <div v-for="(item, i) in typeDistribution" :key="item.type">
                <i :style="{ background: donutColors[i % donutColors.length] }"></i>
                {{ item.typeName }} <b>{{ item.count }}</b>
              </div>
              <div v-if="!typeDistribution.length" class="sub">暂无数据</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="tech-grid g21">
      <div class="tech-panel">
        <div class="tech-panel-head">
          <h2>实时动态</h2>
          <span class="sub">日报 / 通知 / 影音 / 进度的最新记录</span>
          <span class="spacer"></span>
          <span class="tech-tag green">接口实时</span>
        </div>
        <div class="panel-body">
          <div class="tl">
            <div v-for="(item, i) in recentActivities" :key="item.id" class="tl-item" :class="{ v2: i === 1, v3: i === 2 }">
              <div class="t">{{ item.title }}</div>
              <div class="time">{{ item.source }} · {{ item.time }}<span v-if="item.tenderName"> · {{ item.tenderName }}</span></div>
            </div>
          </div>
          <el-empty v-if="!recentActivities.length" description="暂无现场动态" :image-size="60" />
        </div>
      </div>

      <div class="tech-panel">
        <div class="tech-panel-head">
          <h2>我的待办</h2>
          <span class="spacer"></span>
          <span class="tech-tag amber">{{ todos.length }} 项</span>
        </div>
        <div class="panel-body">
          <div v-for="(todo, i) in todos" :key="todo.id" class="todo">
            <div class="n" :class="{ red: i === 1 }">{{ i + 1 }}</div>
            <div class="txt">
              <b>{{ todo.title }}</b>
              <span>{{ todo.description }}</span>
            </div>
            <button class="tech-btn sm" @click="goTodo(todo)">处理</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  ArrowRight,
  Bell,
  DataAnalysis,
  Grid,
  Odometer,
  Refresh,
  TrendCharts,
} from '@element-plus/icons-vue';
import { overview } from '@/api/dashboard';
import { useUserStore } from '@/store/user';

const router = useRouter();
const userStore = useUserStore();

const data = ref({
  projectCount: 0,
  tenderCount: 0,
  quantityCount: 0,
  avgProgress: 0,
  tenderProgress: [],
  typeDistribution: [],
  recentActivities: [],
  todos: [],
});
const error = ref(false);
const clock = ref('--:--:--');
const today = ref('—');
let timer = null;

const kpis = computed(() => [
  { label: '标段数量', value: data.value.tenderCount || 0, unit: '个', trend: '实时统计', color: 'var(--cyan)', icon: Grid, seed: [5, 6, 6, 7, data.value.tenderCount || 8] },
  { label: '工程类型', value: data.value.typeDistribution?.length || 0, unit: '类', trend: '实时统计', color: 'var(--blue)', icon: Odometer, seed: [3, 3, 4, 4, data.value.typeDistribution?.length || 4] },
  { label: '工程量条目', value: data.value.quantityCount || 0, unit: '项', trend: '实时统计', color: 'var(--violet)', icon: DataAnalysis, seed: [8, 9, 10, 11, data.value.quantityCount || 12] },
  { label: '平均完工率', value: data.value.avgProgress || 0, unit: '%', trend: '按进度项累计', color: 'var(--green)', icon: TrendCharts, seed: [42, 51, 58, 64, data.value.avgProgress || 68] },
]);

const tenderProgress = computed(() => data.value.tenderProgress || []);
const typeDistribution = computed(() => data.value.typeDistribution || []);
const recentActivities = computed(() => data.value.recentActivities || []);
const todos = computed(() => data.value.todos || []);

const donutColors = ['#22d3ee', '#4f8cff', '#a78bfa', '#34d399', '#fbbf24', '#fb7185'];
const donutSegments = computed(() => {
  const total = typeDistribution.value.reduce((sum, item) => sum + Number(item.count || 0), 0);
  if (!total) return [];
  let acc = 0;
  return typeDistribution.value.map((item) => {
    const start = acc / total * 100;
    acc += Number(item.count || 0);
    const end = acc / total * 100;
    return {
      type: item.type,
      dash: `${Math.max(0, end - start - 1)} ${Math.max(0, 100 - (end - start) + 1)}`,
      offset: -start,
    };
  });
});

function sparkPoints (values) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  return values.map((v, i) => {
    const x = (i / (values.length - 1)) * 100;
    const y = 20 - ((v - min) / Math.max(1, max - min)) * 16;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
}

function tick () {
  const now = new Date();
  clock.value = now.toLocaleTimeString('zh-CN', { hour12: false });
  today.value = now.toLocaleDateString('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'long',
  });
}

async function load () {
  try {
    const res = await overview();
    data.value = { ...data.value, ...((res && res.data) || {}) };
    error.value = false;
  } catch (e) {
    error.value = true;
    // 后端未启动时提供与真实接口同结构的占位数据，便于查看视觉效果
    data.value = {
      tenderCount: 8,
      quantityCount: 12,
      avgProgress: 68,
      tenderProgress: [
        { tenderId: 1, tenderName: '第一标段', progress: 91, quantityCount: 4 },
        { tenderId: 2, tenderName: '第二标段', progress: 78, quantityCount: 3 },
        { tenderId: 3, tenderName: '第三标段', progress: 65, quantityCount: 3 },
        { tenderId: 4, tenderName: '第四标段', progress: 42, quantityCount: 2 },
      ],
      typeDistribution: [
        { type: 'ROAD', typeName: '路', count: 4 },
        { type: 'WELL', typeName: '井', count: 3 },
        { type: 'BRIDGE', typeName: '桥', count: 2 },
        { type: 'GREEN', typeName: '绿化', count: 2 },
        { type: 'OTHER', typeName: '其他', count: 1 },
      ],
      recentActivities: [
        { id: 1, title: '第一标段主干生产路完成路面铺设，进度更新至 91%', time: '10 分钟前 · 张伟', source: '进度', tenderName: '第一标段' },
        { id: 2, title: '第二标段提交一条整改通知，待管理员确认', time: '38 分钟前 · 陈梅', source: '通知', tenderName: '第二标段' },
        { id: 3, title: '第一标段完成第三次进度款资料上传', time: '2 小时前 · 刘志强', source: '资料', tenderName: '第一标段' },
        { id: 4, title: '第三标段支路网路基处理完成 200 米', time: '今天 09:12 · 现场人员', source: '日报', tenderName: '第三标段' },
      ],
      todos: [
        { id: 1, title: '整改通知待确认', description: '第二标段 · 今天截止', targetView: 'notice', count: 1 },
        { id: 2, title: '3 项工程进度未填报', description: '昨日进度未填报', targetView: 'progress', count: 3 },
        { id: 3, title: '标段资料待归档', description: '过程资料待归档', targetView: 'docs', count: 1 },
        { id: 4, title: '用户账号待启用', description: '赵敏 · 当前状态停用', targetView: 'users', count: 1 },
      ],
    };
  }
}

function goTodo (todo) {
  const map = {
    notice: '/NotifyManage',
    progress: '/EngRateManage',
    docs: '/TenderManage',
    users: '/UserManage',
  };
  router.push(map[todo.targetView] || '/Dashboard');
}

onMounted(() => {
  tick();
  timer = window.setInterval(tick, 1000);
  load();
});
onBeforeUnmount(() => window.clearInterval(timer));
</script>

<style lang="scss" scoped>
.clock {
  text-align: right;

  b {
    display: block;
    font: 700 22px var(--mono);
    letter-spacing: 1px;
  }

  span { color: var(--dim); font-size: 11px; }
}

.dash-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;

  .spacer { flex: 1; }
}

.kpi {
  padding: 16px 18px;
  overflow: hidden;

  .top {
    display: flex;
    align-items: center;
    gap: 9px;
  }

  .ico {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border: 1px solid var(--line);
    border-radius: 9px;
    background: var(--panel3);
    font-size: 17px;
  }

  .lbl { color: var(--muted); font-size: 12px; }

  .val {
    margin-top: 10px;
    font: 700 27px var(--mono);

    small { margin-left: 4px; color: var(--muted); font-size: 11px; }
    .trend { margin-left: 10px; color: var(--dim); font: 400 10px var(--mono); }
  }
}

.spark {
  width: 100%;
  height: 22px;
  margin-top: 4px;
  opacity: 0.85;
}

.panel-body { padding: 16px 18px; }

.bar-row { margin-bottom: 14px; }

.bar-top {
  display: flex;
  justify-content: space-between;
  margin-bottom: 7px;
  font-size: 12px;

  .sub-cell { color: var(--dim); font-size: 10px; }
  b { font: 600 12px var(--mono); color: var(--cyan); }
}

.bar-track {
  height: 7px;
  border-radius: 6px;
  background: var(--panel3);
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 6px;
  background: linear-gradient(90deg, var(--cyan), var(--blue));
  box-shadow: 0 0 10px var(--glow);
  transition: width 0.4s ease;

  &.v2 { background: linear-gradient(90deg, var(--blue), var(--violet)); }
  &.v3 { background: linear-gradient(90deg, var(--violet), var(--green)); }
}

.donut-wrap {
  display: flex;
  align-items: center;
  gap: 18px;
}

.donut {
  position: relative;
  flex: 0 0 150px;
  width: 150px;
  height: 150px;

  svg { width: 100%; height: 100%; transform: rotate(-90deg); }

  .center {
    position: absolute;
    inset: 0;
    display: grid;
    place-content: center;
    text-align: center;

    b { font: 700 24px var(--mono); }
    span { color: var(--dim); font-size: 10px; }
  }
}

.legend {
  flex: 1;
  min-width: 0;
  font-size: 11px;

  div {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 4px 0;
    color: var(--muted);
  }

  i { width: 8px; height: 8px; border-radius: 3px; }
  b { margin-left: auto; color: var(--text); font: 600 11px var(--mono); }
}

.tl-item {
  position: relative;
  padding: 0 0 16px 16px;
  border-left: 1px solid var(--line);

  &::before {
    content: '';
    position: absolute;
    top: 4px;
    left: -4px;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--cyan);
    box-shadow: 0 0 0 3px var(--glow);
  }

  &.v2::before { background: var(--amber); }
  &.v3::before { background: var(--violet); }

  .t { color: var(--text); font-size: 12px; }
  .time { margin-top: 4px; color: var(--dim); font-size: 10px; }
}

.todo {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 10px 0;
  border-bottom: 1px solid var(--line);

  &:last-child { border-bottom: 0; }

  .n {
    display: grid;
    flex: 0 0 24px;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 7px;
    background: rgba(34, 211, 238, 0.12);
    color: var(--cyan);
    font: 600 11px var(--mono);

    &.red { background: rgba(251, 113, 133, 0.12); color: var(--red); }
  }

  .txt {
    flex: 1;
    min-width: 0;
    line-height: 1.4;

    b { display: block; font-size: 12px; }
    span { color: var(--dim); font-size: 10px; }
  }
}

@media (max-width: 1280px) {
  .tech-grid.g21 { grid-template-columns: 1fr; }
}
</style>
