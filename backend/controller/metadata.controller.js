import { createMetadataObject, extractRequestMetadata, updateMetadata } from '../utils/metadata.utils.js';

export const initializeMetadata = (req) => {
  const { ip, browser_name, user_id } = extractRequestMetadata(req);
  return {
    created: createMetadataObject(user_id, ip, browser_name)
  };
};

export const updateDocumentMetadata = (req, existingMetadata = {}) => {
  const { ip, browser_name, user_id } = extractRequestMetadata(req);
  return updateMetadata(existingMetadata, user_id, ip, browser_name);
};
