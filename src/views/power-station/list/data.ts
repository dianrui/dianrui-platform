export interface PowerStation {
  address: string;
  builddate: string;
  chargeperson: string;
  id: number;
  installcapacity: string;
  name: string;
  phone: string;
  siteno: string;
  gridsupplypointvoltage: string;
  uuid: string;
}

const stationSeed: Array<
  Omit<PowerStation, 'id' | 'siteno' | 'uuid'> & { siteno?: string }
> = [
  {
    name: '中天钢铁集团（南通）有限公司',
    chargeperson: '张伟',
    phone: '13800000001',
    builddate: '2023-05-18',
    installcapacity: '1200.00',
    gridsupplypointvoltage: '10kV',
    address: '江苏省南通市海门区包场镇发展大道1号',
  },
  {
    name: '江苏永钢集团有限公司',
    chargeperson: '李强',
    phone: '13800000002',
    builddate: '2022-11-02',
    installcapacity: '860.50',
    gridsupplypointvoltage: '10kV',
    address: '江苏省苏州市张家港市锦丰镇永新路1号',
  },
  {
    name: '南通中集能源装备有限公司',
    chargeperson: '王芳',
    phone: '13800000003',
    builddate: '2024-03-12',
    installcapacity: '560.00',
    gridsupplypointvoltage: '380V',
    address: '江苏省南通市崇川区中集路8号',
  },
  {
    name: '苏州协鑫光伏科技有限公司',
    chargeperson: '陈晓明',
    phone: '13800000004',
    builddate: '2021-08-26',
    installcapacity: '1500.00',
    gridsupplypointvoltage: '35kV',
    address: '江苏省苏州市工业园区星湖街218号',
  },
  {
    name: '常州天合光能股份有限公司',
    chargeperson: '刘洋',
    phone: '13800000005',
    builddate: '2020-06-15',
    installcapacity: '2200.00',
    gridsupplypointvoltage: '35kV',
    address: '江苏省常州市新北区天合路2号',
  },
  {
    name: '盐城正泰新能源科技有限公司',
    chargeperson: '赵敏',
    phone: '13800000006',
    builddate: '2023-09-08',
    installcapacity: '980.00',
    gridsupplypointvoltage: '10kV',
    address: '江苏省盐城市经济技术开发区湘江路66号',
  },
  {
    name: '无锡尚德太阳能电力有限公司',
    chargeperson: '周杰',
    phone: '13800000007',
    builddate: '2019-12-20',
    installcapacity: '1750.00',
    gridsupplypointvoltage: '10kV',
    address: '江苏省无锡市新吴区新洲路9号',
  },
  {
    name: '徐州鑫宇光伏科技有限公司',
    chargeperson: '孙浩',
    phone: '13800000008',
    builddate: '2022-04-11',
    installcapacity: '760.00',
    gridsupplypointvoltage: '380V',
    address: '江苏省徐州市经济技术开发区蟠桃山路5号',
  },
  {
    name: '扬州晶澳太阳能有限公司',
    chargeperson: '吴静',
    phone: '13800000009',
    builddate: '2021-10-30',
    installcapacity: '1320.00',
    gridsupplypointvoltage: '10kV',
    address: '江苏省扬州市邗江区开发西路88号',
  },
  {
    name: '泰州中来光电科技有限公司',
    chargeperson: '郑凯',
    phone: '13800000010',
    builddate: '2024-01-16',
    installcapacity: '680.00',
    gridsupplypointvoltage: '10kV',
    address: '江苏省泰州市姜堰区三水街道姜堰大道100号',
  },
  {
    name: '镇江大全集团有限公司',
    chargeperson: '冯丽',
    phone: '13800000011',
    builddate: '2020-09-25',
    installcapacity: '890.00',
    gridsupplypointvoltage: '10kV',
    address: '江苏省镇江市扬中市新坝镇大全路1号',
  },
  {
    name: '南京南钢钢铁联合有限公司',
    chargeperson: '蒋斌',
    phone: '13800000012',
    builddate: '2023-02-14',
    installcapacity: '2450.00',
    gridsupplypointvoltage: '35kV',
    address: '江苏省南京市江北新区沿江街道南钢大道1号',
  },
  {
    name: '连云港中复神鹰碳纤维股份有限公司',
    chargeperson: '许腾',
    phone: '13800000013',
    builddate: '2022-07-19',
    installcapacity: '540.00',
    gridsupplypointvoltage: '380V',
    address: '江苏省连云港市经济技术开发区大浦路18号',
  },
  {
    name: '淮安澳洋顺昌光电技术有限公司',
    chargeperson: '沈佳',
    phone: '13800000014',
    builddate: '2021-03-05',
    installcapacity: '1120.00',
    gridsupplypointvoltage: '10kV',
    address: '江苏省淮安市淮安区经济开发区翔宇大道66号',
  },
  {
    name: '宿迁龙恒新能源有限公司',
    chargeperson: '韩磊',
    phone: '13800000015',
    builddate: '2024-05-21',
    installcapacity: '720.00',
    gridsupplypointvoltage: '10kV',
    address: '江苏省宿迁市宿城区经济开发区振兴大道8号',
  },
  {
    name: '南通海星电子股份有限公司',
    chargeperson: '顾悦',
    phone: '13800000016',
    builddate: '2020-11-09',
    installcapacity: '450.00',
    gridsupplypointvoltage: '380V',
    address: '江苏省南通市通州区平潮镇海星路1号',
  },
  {
    name: '江苏中能硅业科技发展有限公司',
    chargeperson: '邓超',
    phone: '13800000017',
    builddate: '2022-12-12',
    installcapacity: '1980.00',
    gridsupplypointvoltage: '35kV',
    address: '江苏省徐州市经济技术开发区杨山路66号',
  },
  {
    name: '张家港保税区长江润发新能源有限公司',
    chargeperson: '曹颖',
    phone: '13800000018',
    builddate: '2023-07-07',
    installcapacity: '640.00',
    gridsupplypointvoltage: '10kV',
    address: '江苏省苏州市张家港保税区长江路88号',
  },
  {
    name: '江苏沙钢集团有限公司',
    chargeperson: '钱峰',
    phone: '13800000019',
    builddate: '2019-04-28',
    installcapacity: '3100.00',
    gridsupplypointvoltage: '35kV',
    address: '江苏省苏州市张家港市锦丰镇沙钢大道1号',
  },
  {
    name: '江阴兴澄特种钢铁有限公司',
    chargeperson: '范琳',
    phone: '13800000020',
    builddate: '2021-06-18',
    installcapacity: '1660.00',
    gridsupplypointvoltage: '35kV',
    address: '江苏省无锡市江阴市滨江东路297号',
  },
  {
    name: '江苏华鹏变压器有限公司',
    chargeperson: '汤伟',
    phone: '13800000021',
    builddate: '2022-01-22',
    installcapacity: '830.00',
    gridsupplypointvoltage: '10kV',
    address: '江苏省常州市溧阳市中关村大道1号',
  },
  {
    name: '扬州亚普汽车部件股份有限公司',
    chargeperson: '罗静',
    phone: '13800000022',
    builddate: '2020-08-08',
    installcapacity: '510.00',
    gridsupplypointvoltage: '380V',
    address: '江苏省扬州市江都区亚普路1号',
  },
  {
    name: '南通醋酸纤维有限公司',
    chargeperson: '袁浩',
    phone: '13800000023',
    builddate: '2023-11-03',
    installcapacity: '1040.00',
    gridsupplypointvoltage: '10kV',
    address: '江苏省南通市经济技术开发区钟秀东路1号',
  },
  {
    name: '中环领先半导体材料有限公司',
    chargeperson: '朱婷',
    phone: '13800000024',
    builddate: '2024-02-27',
    installcapacity: '920.00',
    gridsupplypointvoltage: '10kV',
    address: '江苏省无锡市宜兴市屺亭街道中环大道8号',
  },
  {
    name: '苏州阿特斯阳光电力科技有限公司',
    chargeperson: '梁宇',
    phone: '13800000025',
    builddate: '2021-09-14',
    installcapacity: '1430.00',
    gridsupplypointvoltage: '35kV',
    address: '江苏省苏州市高新区鹿山路199号',
  },
  {
    name: '江苏阳光集团有限公司',
    chargeperson: '马丽',
    phone: '13800000026',
    builddate: '2020-03-16',
    installcapacity: '770.00',
    gridsupplypointvoltage: '10kV',
    address: '江苏省无锡市江阴市新桥镇阳光路1号',
  },
  {
    name: '江苏亨通光电股份有限公司',
    chargeperson: '陆鸣',
    phone: '13800000027',
    builddate: '2022-10-10',
    installcapacity: '1350.00',
    gridsupplypointvoltage: '10kV',
    address: '江苏省苏州市吴江区七都镇亨通路1号',
  },
];

/** 演示数据，接入真实接口后可删除 */
export const powerStations: PowerStation[] = stationSeed.map(
  (station, index) => ({
    ...station,
    id: index + 1,
    siteno: `SITE${String(index + 1).padStart(4, '0')}`,
    uuid: `ps-${String(index + 1).padStart(4, '0')}`,
  }),
);

export interface PowerStationPageParams {
  current: number;
  name?: string;
  pageSize: number;
}

export interface PowerStationPageResult {
  items: PowerStation[];
  total: number;
}

/** 模拟分页查询，后续可替换为真实接口 */
export async function queryPowerStations(
  params: PowerStationPageParams,
): Promise<PowerStationPageResult> {
  await new Promise((resolve) => setTimeout(resolve, 220));

  const keyword = params.name?.trim().toLowerCase() ?? '';
  const filtered = keyword
    ? powerStations.filter((item) => item.name.toLowerCase().includes(keyword))
    : powerStations;

  const start = (params.current - 1) * params.pageSize;
  return {
    items: filtered.slice(start, start + params.pageSize),
    total: filtered.length,
  };
}
