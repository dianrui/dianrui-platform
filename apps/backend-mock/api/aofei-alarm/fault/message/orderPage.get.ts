import { eventHandler, getQuery } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { aofeiSuccess } from '~/utils/aofei-store';
import { aofeiAlarmDispatchSites } from '~/utils/aofei-alarm-dispatch';

export default eventHandler((event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const query = getQuery(event);
  const current = Number(query.current ?? 1);
  const pageSize = Number(query.pageSize ?? 10);
  const keyword = String(query.keyword ?? '').toLowerCase();
  const status = String(query.status ?? 'NOT_RECOVERED');
  const ordered = String(query.ordered ?? 'false') === 'true';

  const sites = aofeiAlarmDispatchSites
    .map((site) => {
      const itemList = site.itemList.filter((item) => {
        if (item.status !== status) {
          return false;
        }
        if (ordered) {
          return Boolean(item.orderId);
        }
        return true;
      });
      return { ...site, itemList };
    })
    .filter((site) => {
      if (site.itemList.length === 0) {
        return false;
      }
      if (!keyword) {
        return true;
      }
      return (
        site.siteName.toLowerCase().includes(keyword) ||
        site.itemList.some(
          (item) =>
            String(item.devName ?? '')
              .toLowerCase()
              .includes(keyword) ||
            String(item.devSn ?? '')
              .toLowerCase()
              .includes(keyword),
        )
      );
    });

  const total = sites.length;
  const data = sites.slice((current - 1) * pageSize, current * pageSize);
  return aofeiSuccess(data, total);
});
