import { eventHandler, getRouterParam } from 'h3';

import { aofeiAttachments } from '~/utils/aofei-store';

export default eventHandler((event) => {
  // 附件下载通过 <img src> 访问，无法携带 Authorization，不做鉴权
  const id = getRouterParam(event, 'id');
  const attachment = aofeiAttachments.get(id ?? '');

  if (!attachment) {
    event.node.res.statusCode = 404;
    return { code: 404, msg: '附件不存在' };
  }

  event.node.res.setHeader('Content-Type', attachment.contentType);
  event.node.res.setHeader(
    'Content-Disposition',
    `inline; filename="${encodeURIComponent(attachment.filename)}"`,
  );
  return Buffer.from(attachment.base64, 'base64');
});
