import { eventHandler } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { POWERSTATIONS } from '~/utils/aofei-store';

const AREA_POOL = [
  { city: '杭州市', district: '滨江区', province: '浙江省' },
  { city: '杭州市', district: '萧山区', province: '浙江省' },
  { city: '宁波市', district: '慈溪市', province: '浙江省' },
  { city: '南京市', district: '江宁区', province: '江苏省' },
  { city: '苏州市', district: '工业园区', province: '江苏省' },
  { city: '合肥市', district: '肥东县', province: '安徽省' },
  { city: '上海市', district: '浦东新区', province: '上海市' },
  { city: '乌兰察布市', district: '商都县', province: '内蒙古自治区' },
  { city: '大同市', district: '云冈区', province: '山西省' },
  { city: '渭南市', district: '大荔县', province: '陕西省' },
  { city: '潍坊市', district: '寒亭区', province: '山东省' },
  { city: '成都市', district: '双流区', province: '四川省' },
  { city: '武汉市', district: '江夏区', province: '湖北省' },
  { city: '长沙市', district: '望城区', province: '湖南省' },
  { city: '广州市', district: '番禺区', province: '广东省' },
  { city: '南宁市', district: '邕宁区', province: '广西壮族自治区' },
];

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const realStations = POWERSTATIONS.map((station, index) => ({
    city: AREA_POOL[index % AREA_POOL.length]!.city,
    district: AREA_POOL[index % AREA_POOL.length]!.district,
    name: station.name,
    province: station.province,
    uuid: station.uuid,
  }));

  const mockStations = Array.from({ length: 172 }, (_, index) => {
    const area = AREA_POOL[index % AREA_POOL.length]!;
    const seq = String(index + 1).padStart(3, '0');
    return {
      city: area.city,
      district: area.district,
      name: `${area.city}${area.district}分布式光伏${seq}号站`,
      province: area.province,
      uuid: `mock-account-station-${seq}`,
    };
  });

  return aofeiSuccess([...realStations, ...mockStations].slice(0, 182));
});
