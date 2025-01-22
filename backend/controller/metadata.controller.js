import { createMetadataObject, extractRequestMetadata, updateMetadata } from '../utils/metadata.utils.js';

export const initializeMetadata = (req) => {
  if (!req.admin?.adminId) {
    throw new Error('User ID is required for metadata');
  }
  const { ip, browser_name, user_id } = extractRequestMetadata(req);
  return {
    created: createMetadataObject(user_id, ip, browser_name),
    last_updated: createMetadataObject(user_id, ip, browser_name)
  };
};

export const updateDocumentMetadata = (req, existingMetadata = {}) => {
  if (!req.admin?.adminId) {
    throw new Error('User ID is required for metadata');
  }
  const { ip, browser_name, user_id } = extractRequestMetadata(req);
  return updateMetadata(existingMetadata, user_id, ip, browser_name);
};
