export const createMetadataObject = (userId, ip, browserName) => {
  if (!userId) {
    throw new Error('User ID is required for metadata');
  }
  return {
    user_id: userId,
    ip: ip || 'unknown',
    browser_name: browserName || 'unknown',
    datetime: new Date()
  };
};

export const updateMetadata = (existingMetadata, userId, ip, browserName) => {
  const newMetadata = {
    created: existingMetadata?.created || createMetadataObject(userId, ip, browserName),
    last_updated: createMetadataObject(userId, ip, browserName)
  };
  return newMetadata;
};

export const extractRequestMetadata = (req) => {
  const userId = req.admin?.adminId;
  if (!userId) {
    throw new Error('Admin ID is required for metadata');
  }
  
  return {
    ip: req.ip || req.connection.remoteAddress || 'unknown',
    browser_name: req.headers['user-agent'] || 'unknown',
    user_id: userId
  };
};
