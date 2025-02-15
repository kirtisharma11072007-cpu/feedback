const formatDateToIST = (date) => {
  const options = { timeZone: 'Asia/Kolkata' };
  const istDate = new Date(date.toLocaleString('en-US', options));
  const day = istDate.getDate().toString().padStart(2, '0');
  const month = (istDate.getMonth() + 1).toString().padStart(2, '0');
  const year = istDate.getFullYear();
  const hours = istDate.getHours().toString().padStart(2, '0');
  const minutes = istDate.getMinutes().toString().padStart(2, '0');
  const seconds = istDate.getSeconds().toString().padStart(2, '0');
  
  return new Date(`${year}-${month}-${day}T${hours}:${minutes}:${seconds}.000+05:30`);
};

export const createMetadataObject = (userId, ip, browserName) => {
  if (!userId) {
    throw new Error('User ID is required for metadata');
  }
  return {
    user_id: userId,
    ip: ip || 'unknown',
    browser_name: browserName || 'unknown',
    datetime: formatDateToIST(new Date())
  };
};

// Initialize metadata for new records (only created field)
export const initializeMetadata = (req) => {
  const { ip, browser_name, user_id } = extractRequestMetadata(req);
  return {
    created: createMetadataObject(user_id, ip, browser_name)
  };
};

// Update metadata for existing records (both created and last_updated)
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
