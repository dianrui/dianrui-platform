/**
 * 角色管理数据适配层
 *
 * 真实接口：/api/aofei-system/role/*
 * 列表接口必须带分页参数（current / pageSize），否则后端 500；
 * 描述字段在列表里是 `remake`（后端拼写），详情里是 `remark`，这里做兼容。
 */
import {
  roleDeleteRole,
  roleInsertRole,
  roleSelectRole,
  roleSelectRoleInfoById,
  roleUpdateRole,
} from '#/api/charging';
import { fetchPage } from '#/api/charging/helpers';

export interface RoleRow {
  /** 创建时间（精确到日） */
  createdAt: string;
  /** 描述，未配置时为空字符串，页面显示「-」 */
  description: string;
  /** 详情接口原始对象，保存时用于保留菜单权限等页面未展示字段 */
  echo: any;
  id: string;
  /** 角色名称 */
  name: string;
}

function toText(value: any): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

/** '2025-11-03 09:02:34' -> '2025-11-03' */
function toDateText(value: any): string {
  const text = toText(value);
  if (!text) return '';
  const match = text.match(/\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : text;
}

/** 接口行 -> 页面模型 */
export function mapRoleRow(raw: any): RoleRow {
  return {
    createdAt: toDateText(raw?.createTime),
    description: toText(raw?.remark ?? raw?.remake),
    echo: raw ?? {},
    id: String(raw?.id ?? ''),
    name: toText(raw?.name),
  };
}

/** 服务端分页查询角色 */
export interface RoleQuery {
  current: number;
  name?: string;
  pageSize: number;
}

/** 分页查询角色 */
export async function queryRoles(params: RoleQuery) {
  return fetchPage(roleSelectRole, params, mapRoleRow);
}

/** 新建角色 */
export async function createRole(name: string, description: string) {
  return roleInsertRole({
    isOrderSendRole: 'true',
    menuList: [],
    name,
    remark: description,
  });
}

/** 更新角色：先取详情，保留页面未展示的菜单权限与工单流转配置 */
export async function updateRole(
  id: string,
  name: string,
  description: string,
) {
  let detail: any = null;
  try {
    detail = await roleSelectRoleInfoById(id);
  } catch {
    // 详情失败时按最小字段提交（错误提示由请求拦截器统一处理）
  }

  return roleUpdateRole({
    ...(detail && typeof detail === 'object' ? detail : {}),
    id,
    menuList: Array.isArray(detail?.menuList) ? detail.menuList : [],
    name,
    remark: description,
  });
}

/** 删除角色 */
export async function deleteRole(id: string) {
  return roleDeleteRole(id);
}
