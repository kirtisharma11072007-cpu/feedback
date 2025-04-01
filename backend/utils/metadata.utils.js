const formatDateToIST = (date) => {
  const indiaTime = new Date(date.toLocaleString('en-US', {
    timeZone: 'Asia/Kolkata'
  }));
  const day = indiaTime.getDate().toString().padStart(2, '0');
  const month = (indiaTime.getMonth() + 1).toString().padStart(2, '0');
  const year = indiaTime.getFullYear();
  const hours = indiaTime.getHours().toString().padStart(2, '0');
  const minutes = indiaTime.getMinutes().toString().padStart(2, '0');
  const seconds = indiaTime.getSeconds().toString().padStart(2, '0');

  return `${day}-${month}-${year} ${hours}:${minutes}:${seconds} IST`;
};

export const extractRequestMetadata = (req) => {
  const ip = 
    req.headers['x-forwarded-for']?.split(',')[0] || 
    req.headers['x-real-ip'] ||
    req.connection?.remoteAddress?.replace(/^::ffff:/, '') ||
    req.socket?.remoteAddress?.replace(/^::ffff:/, '') ||
    req.ip?.replace(/^::ffff:/, '') ||
    '0.0.0.0';

  return {
    user_id: req.admin?.adminId || 'anonymous',
    ip: ip === '::1' ? '127.0.0.1' : ip, // Convert localhost IPv6 to IPv4
    browser_name: req.headers['user-agent'] || 'unknown'
  };
};

export const createMetadataObject = (userId, ip, browserName) => {
  return {
    user_id: userId || 'anonymous',
    ip: ip === '::1' ? '127.0.0.1' : (ip || 'unknown'),
    browser_name: browserName || 'unknown',
    datetime: formatDateToIST(new Date())
  };
};

export const initializeMetadata = (req) => {
  const { ip, browser_name, user_id } = extractRequestMetadata(req);
  return {
    created: createMetadataObject(user_id, ip, browser_name)
  };
};

export const updateMetadata = (existingMetadata, userId, ip, browserName) => {
  return {
    created: existingMetadata?.created || createMetadataObject(userId, ip, browserName),
    last_updated: createMetadataObject(userId, ip, browserName)
  };
};
