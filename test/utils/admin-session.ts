/** Check the two real session stores without changing roles or manufacturing tokens. */
export function isAdministratorSession(authJson: string | null, wmsJson: string | null): boolean {
  try {
    const auth = JSON.parse(authJson || 'null');
    const wms = JSON.parse(wmsJson || 'null');
    if (!auth || wms?.role !== 'Administrator') return false;
    if (auth.token) {
      const payload = JSON.parse(Buffer.from(auth.token.split('.')[1], 'base64url').toString('utf8'));
      if (typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()) return false;
      const claim = payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];
      const roles = Array.isArray(claim) ? claim : [claim];
      return roles.includes('Administrator');
    }
    return auth.role === 'Administrator';
  } catch { return false; }
}
