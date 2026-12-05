import jwt from 'jsonwebtoken';

const accessSecret  = () => process.env.JWT_SECRET         || 'dev_access_secret_change_me_1234567890';
const refreshSecret = () => process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret_change_me_0987654321';
const accessExp     = () => process.env.JWT_EXPIRES         || '15m';
const refreshExp    = () => process.env.JWT_REFRESH_EXPIRES || '7d';

export const signAccess    = (p) => jwt.sign(p, accessSecret(),  { expiresIn: accessExp() });
export const signRefresh   = (p) => jwt.sign(p, refreshSecret(), { expiresIn: refreshExp() });
export const verifyAccess  = (t) => jwt.verify(t, accessSecret());
export const verifyRefresh = (t) => jwt.verify(t, refreshSecret());
