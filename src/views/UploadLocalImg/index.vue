<template>
  <div class="app-container">
    <el-card shadow="never">
      <template #header>
        <div class="pos_head">
          <span>{{ route.meta.title }}</span>
          <span class="pos_head_tip">
            层级：标段 → 工程量。图片地址由 <code>@/api/file.js</code> 的 getFileUrl 生成
            （<code>/file/download?fileName=</code>），前端不再出现服务器 IP。
          </span>
        </div>
      </template>

      <!-- 筛选：标段 -> 工程类型 -->
      <el-form class="pos_filter" inline @submit.prevent="loadList">
        <el-form-item label="标段">
          <el-select
            v-model="query.tenderId"
            placeholder="全部标段"
            clearable
            no-data-text="暂无标段"
            style="width: 160px"
            @change="handleTenderChange"
          >
            <el-option
              v-for="item in tenderList"
              :key="item.id"
              :label="item.tenderName"
              :value="item.id"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="工程类型">
          <el-select v-model="query.type" placeholder="全部类型" clearable style="width: 140px">
            <el-option
              v-for="item in typeOptions"
              :key="item.type"
              :label="item.typeName"
              :value="item.type"
            />
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" native-type="submit" :loading="loading">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <div v-loading="loading" class="pos_body">
        <el-empty v-if="!tree.length && !loading" description="暂无定位图片数据" />

        <section v-for="tender in flatTenders" :key="tender.tenderId" class="pos_project">
          <div class="pos_tender_head">标段：{{ tender.tenderName }}</div>

          <el-table :data="tender.projectTypePositionList || []" border size="small">
              <el-table-column prop="name" label="工程量" min-width="140" show-overflow-tooltip>
                <template #default="{ row }">{{ row.name || '--' }}</template>
              </el-table-column>
              <el-table-column prop="standards" label="规格" min-width="120">
                <template #default="{ row }">{{ row.standards || '--' }}</template>
              </el-table-column>
              <el-table-column label="类型" width="90" align="center">
                <template #default="{ row }">
                  <el-tag size="small" type="info">{{ typeNameOf(row) }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="经纬度" min-width="160">
                <template #default="{ row }">
                  <span class="pos_coord">{{ coordOf(row) }}</span>
                </template>
              </el-table-column>
              <el-table-column label="已上传定位图片" min-width="260">
                <template #default="{ row }">
                  <div v-if="iconsOf(row).length" class="pos_imgs">
                    <el-image
                      v-for="(fileName, idx) in iconsOf(row)"
                      :key="`${row.id}-${fileName}`"
                      class="pos_img"
                      :src="getFileUrl(fileName)"
                      :preview-src-list="iconsOf(row).map(getFileUrl)"
                      :initial-index="idx"
                      :preview-teleported="true"
                      fit="cover"
                      :alt="fileName"
                    >
                      <template #error>
                        <div class="pos_img_error">加载失败</div>
                      </template>
                    </el-image>
                  </div>
                  <span v-else class="pos_empty">未上传</span>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="110" align="center">
                <template #default="{ row }">
                  <el-button v-if="userStore.canWrite" type="primary" link @click="openUpload(tender, row)">
                    {{ iconsOf(row).length ? '添加图片' : '上传' }}
                  </el-button>
                </template>
              </el-table-column>
          </el-table>
        </section>
      </div>
    </el-card>

    <PositionIconDialog
      v-model:visible="dialogVisible"
      :context="dialogContext"
      @uploaded="handleUploaded"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { getAllProjectType, getProjectTypeByTenderId, getPositionIconList } from '@/api/projectType';
import { loadTenders, projectIdOf } from '@/utils/scope';
import { getFileUrl } from '@/api/file';
import { useUserStore } from '@/store/user';
import PositionIconDialog from './PositionIconDialog.vue';

const route = useRoute();
const userStore = useUserStore();

const query = reactive({
  tenderId: '',
  type: '',
});

const tenderList = ref([]);
const typeMap = ref({});
const tenderTypeList = ref([]);
const tree = ref([]);
const loading = ref(false);
const dialogVisible = ref(false);
const dialogContext = ref(null);
const activeSlot = ref(null);

/**
 * 类型下拉：选中标段时用该标段实际存在的工程量类型（getByTenderId），
 * 否则退回全量字典 getAllProjectType，中文名一律以字典为准。
 */
const typeOptions = computed(() => {
  if (tenderTypeList.value.length) {
    const seen = [];
    tenderTypeList.value.forEach((item) => {
      if (item.type && !seen.some((it) => it.type === item.type)) {
        seen.push({ type: item.type, typeName: typeMap.value[item.type] || item.typeName || item.type });
      }
    });
    return seen;
  }
  return Object.keys(typeMap.value).map((type) => ({ type, typeName: typeMap.value[type] }));
});

/** 后端按层级返回，这里拍平为标段列表用于展示 */
const flatTenders = computed(() => tree.value.flatMap((item) => item.tendersVoList || []));

function typeNameOf (row) {
  return typeMap.value[row.type] || row.typeName || row.type || '--';
}

function iconsOf (row) {
  return row.roadIconList || [];
}

/** dimension=经度、longitude=纬度（沿用旧系统列名） */
function coordOf (row) {
  const lng = row && row.dimension ? row.dimension : '';
  const lat = row && row.longitude ? row.longitude : '';
  if (!lng && !lat) return '--';
  return `${lng || '--'}, ${lat || '--'}`;
}

async function loadTypeMap () {
  const res = await getAllProjectType();
  typeMap.value = res.data || {};
}

async function loadTenderOptions () {
  try {
    tenderList.value = await loadTenders();
  } catch (e) {
    tenderList.value = [];
  }
}

async function loadTenderTypes () {
  if (!query.tenderId) {
    tenderTypeList.value = [];
    return;
  }
  const res = await getProjectTypeByTenderId({ tenderId: query.tenderId });
  tenderTypeList.value = res.data || [];
}

async function handleTenderChange () {
  query.type = '';
  await loadTenderTypes();
}

async function loadList () {
  loading.value = true;
  try {
    const res = await getPositionIconList({
      projectId: projectIdOf(query.tenderId, tenderList.value),
      tenderId: query.tenderId,
      type: query.type,
    });
    tree.value = res.data || [];
  } catch (e) {
    // 拦截器已提示，这里只清空渲染
    tree.value = [];
  } finally {
    loading.value = false;
  }
}

/**
 * 契约 2.4 的上传入参里 proTypeId 必填（定位图片挂在工程量上），
 * legacy 那套「按标段整体上传」的入口没有工程量归属，直接下线。
 */
function openUpload (tender, slot) {
  if (!slot || !slot.id) {
    ElMessage.warning('请先选择要上传定位图片的工程量');
    return;
  }
  if (!tender.tenderId) {
    ElMessage.warning('定位图片数据缺少标段信息，请重新查询');
    return;
  }
  activeSlot.value = slot;
  dialogContext.value = {
    projectId: projectIdOf(tender.tenderId, tenderList.value),
    tenderId: tender.tenderId,
    tenderName: tender.tenderName,
    proTypeId: slot.id,
    name: slot.name,
    type: slot.type,
    typeName: typeNameOf(slot),
  };
  dialogVisible.value = true;
}

/** 上传成功后只回查受影响的那一个工程量槽位 */
async function handleUploaded () {
  const slot = activeSlot.value;
  const ctx = dialogContext.value;
  if (!slot || !ctx) {
    loadList();
    return;
  }
  try {
    const res = await getPositionIconList({
      projectId: ctx.projectId,
      tenderId: ctx.tenderId,
      type: ctx.type,
    });
    const matched = (res.data || [])
      .flatMap((project) => project.tendersVoList || [])
      .flatMap((tender) => tender.projectTypePositionList || [])
      .find((item) => String(item.id) === String(ctx.proTypeId));
    if (matched) {
      slot.roadIconList = matched.roadIconList || [];
      return;
    }
    loadList();
  } catch (e) {
    loadList();
  }
}

function handleReset () {
  query.tenderId = '';
  query.type = '';
  tenderList.value = [];
  tenderTypeList.value = [];
  loadList();
}

onMounted(() => {
  loadTypeMap().catch(() => {});
  loadTenderOptions();
  loadList();
});
</script>

<style lang="scss" scoped>
.pos_head {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.pos_head > span:first-child {
  padding-left: 10px;
  border-left: 3px solid var(--cyan);
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.3px;
}

.pos_head_tip {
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

.pos_filter {
  padding: 10px 12px 4px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--panel2);
}

.pos_project {
  margin-bottom: 18px;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--panel2);
  box-shadow: var(--shadow);
}

.pos_project_head {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
  padding-left: 8px;
  border-left: 3px solid var(--cyan);
  font-size: 15px;
  font-weight: 600;
  color: var(--text);
  letter-spacing: 0.3px;
}

.pos_tender {
  margin-bottom: 12px;
}

.pos_tender_head {
  margin: 0 0 6px;
  font-size: 13px;
  color: var(--muted);
}

.pos_imgs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.pos_img {
  width: 72px;
  height: 54px;
  border: 1px solid var(--line2);
  border-radius: 6px;
  background: var(--panel);
  cursor: zoom-in;
}

.pos_img_error {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  font-size: 12px;
  color: var(--dim);
  background: var(--panel2);
}

.pos_empty {
  font-size: 12px;
  color: var(--dim);
}

.pos_coord {
  font-family: var(--mono);
  font-size: 12px;
}
</style>
