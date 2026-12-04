import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

export interface TlsKeyPair {
  key: string;
  cert: string;
}

/**
 * Ensures a self-signed local TLS certificate exists for the active LAN IP so iOS/Android Safari
 * can run Secure Context APIs (DeviceOrientationEvent / DeviceMotionEvent) over https://<ip>:8443.
 */
export function ensureLocalTlsCert(lanIp: string): TlsKeyPair | null {
  try {
    const certDir = path.resolve(process.cwd(), '.certs');
    const keyPath = path.join(certDir, 'server.key');
    const certPath = path.join(certDir, 'server.crt');
    const ipStampPath = path.join(certDir, 'san_ip.txt');

    fs.mkdirSync(certDir, { recursive: true });

    const existingIp = fs.existsSync(ipStampPath) ? fs.readFileSync(ipStampPath, 'utf8').trim() : '';
    if (existingIp === lanIp && fs.existsSync(keyPath) && fs.existsSync(certPath)) {
      return {
        key: fs.readFileSync(keyPath, 'utf8'),
        cert: fs.readFileSync(certPath, 'utf8'),
      };
    }

    const opensslCmd = fs.existsSync('/opt/homebrew/bin/openssl')
      ? '/opt/homebrew/bin/openssl'
      : 'openssl';

    const sanExt = `subjectAltName=DNS:localhost,IP:127.0.0.1,IP:${lanIp}`;
    execFileSync(
      opensslCmd,
      [
        'req',
        '-x509',
        '-newkey',
        'rsa:2048',
        '-keyout',
        keyPath,
        '-out',
        certPath,
        '-days',
        '365',
        '-nodes',
        '-subj',
        `/CN=${lanIp}`,
        '-addext',
        sanExt,
      ],
      { stdio: 'pipe' }
    );

    fs.writeFileSync(ipStampPath, lanIp, 'utf8');

    return {
      key: fs.readFileSync(keyPath, 'utf8'),
      cert: fs.readFileSync(certPath, 'utf8'),
    };
  } catch (err) {
    console.warn('[TLS] Could not generate local HTTPS cert (Motion over LAN requires HTTPS):', (err as Error).message);
    return null;
  }
}
