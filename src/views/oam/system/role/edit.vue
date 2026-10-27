<script lang="ts" setup>
import type { SystemApi } from '#/api/oam/system';

import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import { Button, Form, FormItem, Input, message, Spin } from 'ant-design-vue';

import { getRoleDetail, saveRole } from '#/api/oam/system';

defineOptions({ name: 'SystemRoleEdit' });

const route = useRoute();
const router = useRouter();

const routeId = String(route.params.id ?? '0');
const isEdit = routeId !== '0';

const loading = ref(false);
const saving = ref(false);
const formRef = ref();

const form = reactive<SystemApi.RolePayload>({
  name: '',
  remark: '',
});

const rules: Record<string, any> = {
  name: [{ message: '请输入名称', required: true, trigger: 'blur' }],
};

const pageTitle = computed(() => (isEdit ? '编辑角色' : '新建角色'));

onMounted(async () => {
  if (!isEdit) {
    return;
  }
  loading.value = true;
  try {
    const row = await getRoleDetail(routeId);
    if (!row?.id) {
      throw new Error('not found');
    }
    Object.assign(form, {
      name: row.name,
      remark: row.remark,
    });
  } catch {
    message.error('数据不存在');
    router.replace('/System/role');
  } finally {
    loading.value = false;
  }
});

async function handleSave() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }

  const payload: SystemApi.RolePayload = { ...form };
  if (isEdit) {
    payload.id = routeId;
  }

  saving.value = true;
  try {
    await saveRole(payload);
    message.success('保存成功');
    router.push('/System/role');
  } catch {
    message.error('保存失败');
  } finally {
    saving.value = false;
  }
}

function handleBack() {
  router.push('/System/role');
}
</script>

<template>
  <Page :title="pageTitle">
    <div class="edit-card bg-card rounded-md">
      <Spin :spinning="loading">
        <Form ref="formRef" :model="form" :rules="rules" layout="vertical">
          <div class="form-grid">
            <FormItem label="名称" name="name">
              <Input
                v-model:value="form.name"
                :maxlength="50"
                placeholder="请输入角色名称"
              />
            </FormItem>
            <FormItem label="描述" name="remark">
              <Input.TextArea
                v-model:value="form.remark"
                :maxlength="200"
                :rows="4"
                placeholder="请输入角色描述"
                show-count
              />
            </FormItem>
          </div>
        </Form>
      </Spin>

      <div class="form-actions">
        <Button :loading="saving" type="primary" @click="handleSave">
          保 存
        </Button>
        <Button @click="handleBack">返 回</Button>
      </div>
    </div>
  </Page>
</template>

<style scoped>
.edit-card {
  min-width: 0;
  padding: 24px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 24px;
}

.form-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 8px;
}

@media (max-width: 768px) {
  .edit-card {
    padding: 16px;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
