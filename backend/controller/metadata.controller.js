import { createMetadataObject, extractRequestMetadata } from '../utils/metadata.utils.js';

export const initializeMetadata = (req) => {
  const { ip, browser_name, user_id } = extractRequestMetadata(req);
  return {
    created: createMetadataObject(user_id, ip, browser_name)
  };
};

export const updateDocumentMetadata = (req, existingMetadata) => {
  const { ip, browser_name, user_id } = extractRequestMetadata(req);
  return {
    created: existingMetadata.created,
    last_updated: createMetadataObject(user_id, ip, browser_name)
  };
};
