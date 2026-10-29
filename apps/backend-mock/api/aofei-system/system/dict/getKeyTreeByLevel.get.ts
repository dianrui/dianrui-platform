import { eventHandler, getQuery } from 'h3';

import { aofeiSuccess } from '~/utils/aofei-store';
import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

/**
 * 字典树（按层级），源站：/api/aofei-system/system/dict/getKeyTreeByLevel
 * 工单时间线只用到 code=order_inspection_item（巡检项目）
 */

interface MockDictNode {
  children: MockDictNode[];
  code: string;
  desc: string;
  id: number;
  parentId: number;
  path: string;
  valueList: null;
}

function node(
  id: number,
  parentId: number,
  path: string,
  code: string,
  desc: string,
  children: MockDictNode[] = [],
): MockDictNode {
  return { children, code, desc, id, parentId, path, valueList: null };
}

const INSPECTION_ITEM_TREE = node(
  3,
  2,
  '0/1/2',
  'order_inspection_item',
  '巡检项目',
  [
    node(18, 3, '0/1/2/3', 'power_station_clean', '电站清洗'),
    node(25, 3, '0/1/2/3', 'install_of_meter', '抄表器'),
    node(28, 3, '0/1/2/3', 'assist_in_investigation', '协查'),
    node(29, 3, '0/1/2/3', 'power_station_inspection', '电站巡检', [
      node(5, 29, '0/1/2/3/29', 'inverter_check', '光伏逆变器检查'),
      node(6, 29, '0/1/2/3/29', 'module_check', '光伏组件检查'),
      node(7, 29, '0/1/2/3/29', 'bridge_appearance_check', '桥架外观检查'),
      node(
        8,
        29,
        '0/1/2/3/29',
        'electric_power_grid_connected_cabinet_check',
        '光伏并网柜检查',
      ),
      node(9, 29, '0/1/2/3/29', 'ac_dc_cable_check', '直/交流电缆检查'),
      node(10, 29, '0/1/2/3/29', 'mc4_connectors_check', 'mc4接头检查'),
      node(11, 29, '0/1/2/3/29', 'pv_string_check', 'pv组串检查'),
    ]),
    node(31, 3, '0/1/2/3', 'leak_water', '漏水'),
    node(32, 3, '0/1/2/3', 'power_factor', '功率因数'),
    node(33, 3, '0/1/2/3', 'factory_installation', '厂房拆装'),
    node(34, 3, '0/1/2/3', 'data_collection', '数据补采'),
  ],
);

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  if (String(query.code ?? '') !== 'order_inspection_item') {
    return aofeiSuccess(null);
  }

  return aofeiSuccess(INSPECTION_ITEM_TREE);
});
