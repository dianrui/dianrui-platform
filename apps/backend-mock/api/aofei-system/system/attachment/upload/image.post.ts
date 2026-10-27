import { eventHandler, readMultipartFormData } from 'h3';

import { verifyAccessToken } from '~/utils/jwt-utils';
import { unAuthorizedResponse } from '~/utils/response';

import { addAttachment, aofeiError, aofeiSuccess } from '~/utils/aofei-store';

export default eventHandler(async (event) => {
  const userInfo = verifyAccessToken(event);
  if (!userInfo) {
    return unAuthorizedResponse(event);
  }

  const parts = await readMultipartFormData(event);
  if (!parts || parts.length === 0) {
    return aofeiError('未接收到文件');
  }

  // 原站返回 data: { [附件id]: 附件url }
  const data: Record<string, string> = {};
  for (const part of parts) {
    if (!part.filename) continue;
    const id = addAttachment(
      part.filename,
      part.type || 'image/png',
      part.data.toString('base64'),
    );
    data[id] = `/api/aofei-system/system/attachment/download/${id}`;
  }

  return aofeiSuccess(data);
});
