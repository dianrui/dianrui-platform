import { dates, deviceModels, pick, stationNames } from './common';

export const deviceRows = Array.from({ length: 12 }, (_, index) => {
  const gaugeCategory =
    index % 3 === 0 ? '计量表' : index % 3 === 1 ? '逆变器' : '环境监测仪';
  return {
    id: index + 1,
    sn:
      gaugeCategory === '计量表'
        ? `25230497${String(719 + index)}`
        : `INV${20260001 + index}`,
    name:
      gaugeCategory === '计量表'
        ? pick(['总表', '光伏表', '上网表', '发电表'], index)
        : gaugeCategory === '逆变器'
          ? `${index + 1}# 逆变器`
          : '环境监测仪',
    station: pick(stationNames, index),
    model: gaugeCategory === '计量表' ? '移轩红外抄表' : pick(deviceModels, index),
    type: gaugeCategory,
    gaugeCategory,
    usageStatus: index % 6 === 0 ? '停用' : '使用中',
    isVirtual: index % 4 === 0 ? '是' : '否',
    area: pick(['南通市', '苏州市', '无锡市', '常州市'], index),
    status: index % 5 === 0 ? '离线' : index % 7 === 0 ? '告警' : '在线',
    replaceTime: index % 4 === 0 ? dates[index % dates.length] : '-',
    createTime: `2026-0${(index % 9) + 1}-1${(index % 8) + 1} 10:2${index}:00`,
    offlineTime: index % 5 === 0 ? dates[index % dates.length] : '-',
  };
});
