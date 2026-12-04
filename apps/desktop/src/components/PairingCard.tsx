import React, { useState } from 'react';
import {
  QrCode,
  RefreshCw,
  Copy,
  Check,
  Wifi,
  KeyRound,
  Usb,
  Bluetooth,
  Zap,
  Smartphone,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Gamepad2,
  Activity,
  Radio,
  PowerOff,
} from 'lucide-react';
import { NetworkInterfaceInfo } from '../server/network';
import { TransportStateReport, ConnectionStatus, ControllerState } from '@universal-gamepad/shared-protocol';
import { KumikoCardFrame, SakuraIcon } from './SumiMotifs';

interface PairingCardProps {
  status: ConnectionStatus;
  qrCodeDataUrl: string;
  pairingUrl: string;
  httpsPairingUrl?: string;
  pin: string;
  interfaces: NetworkInterfaceInfo[];
  selectedInterface: string;
  transports?: TransportStateReport;
  connectedDevice?: {
    browser: string;
    os: string;
    ip: string;
    connectedAt: number;
  };
  metrics?: {
    rttMs: number;
    packetCount: number;
    lastSequence: number;
  };
  latestGamepadState?: ControllerState;
  onSelectInterface?: (ip: string) => void;
  onRegenerateToken: () => void;
  onRefreshTransports?: () => void;
  onSetupUsb?: () => Promise<{ success: boolean; message: string }>;
  onDisconnect?: () => void;
}

export const PairingCard: React.FC<PairingCardProps> = ({
  status,
  qrCodeDataUrl,
  pairingUrl,
  httpsPairingUrl,
  pin,
  interfaces,
  selectedInterface,
  transports,
  connectedDevice,
  metrics = { rttMs: 0, packetCount: 0, lastSequence: 0 },
  latestGamepadState,
  onSelectInterface,
  onRegenerateToken,
  onRefreshTransports,
  onSetupUsb,
  onDisconnect,
}) => {
  const [activeTab, setActiveTab] = useState<'wifi' | 'usb' | 'bluetooth'>('wifi');
  const [copiedKey, setCopiedKey] = useState<'pairing' | 'https' | 'usb' | null>(null);
  const [usbSettingUp, setUsbSettingUp] = useState(false);
  const [usbNotice, setUsbNotice] = useState<string | null>(null);
  const [showQrWhileConnected, setShowQrWhileConnected] = useState(false);

  const handleCopyUrl = (urlToCopy?: string, key: 'pairing' | 'https' | 'usb' = 'pairing') => {
    navigator.clipboard.writeText(urlToCopy || pairingUrl);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleTriggerAdbReverse = async () => {
    if (!onSetupUsb) return;
    setUsbSettingUp(true);
    setUsbNotice(null);
    try {
      const res = await onSetupUsb();
      setUsbNotice(res.message);
    } catch (err: any) {
      setUsbNotice(err.message || 'Failed to setup USB');
    } finally {
      setUsbSettingUp(false);
    }
  };

  const usbInterface = interfaces.find((i) => i.type === 'usb');
  const btInterface = interfaces.find((i) => i.type === 'bluetooth');

  // Active buttons list for live visual feedback
  const activeButtonsList: string[] = [];
  if (latestGamepadState?.buttons) {
    if (latestGamepadState.buttons.a) activeButtonsList.push('A');
    if (latestGamepadState.buttons.b) activeButtonsList.push('B');
    if (latestGamepadState.buttons.x) activeButtonsList.push('X');
    if (latestGamepadState.buttons.y) activeButtonsList.push('Y');
    if (latestGamepadState.buttons.l1) activeButtonsList.push('L1');
    if (latestGamepadState.buttons.r1) activeButtonsList.push('R1');
    if (latestGamepadState.buttons.l3) activeButtonsList.push('L3');
    if (latestGamepadState.buttons.r3) activeButtonsList.push('R3');
    if (latestGamepadState.buttons.dpadUp) activeButtonsList.push('▲');
    if (latestGamepadState.buttons.dpadDown) activeButtonsList.push('▼');
    if (latestGamepadState.buttons.dpadLeft) activeButtonsList.push('◀');
    if (latestGamepadState.buttons.dpadRight) activeButtonsList.push('▶');
    if (latestGamepadState.buttons.start) activeButtonsList.push('START');
    if (latestGamepadState.buttons.select) activeButtonsList.push('SELECT');
    if (latestGamepadState.buttons.home) activeButtonsList.push('HOME');
  }

  // Latency quality color
  const getLatencyColor = (rtt: number) => {
    if (rtt <= 2) return 'text-[#E6E2DC]';
    if (rtt <= 10) return 'text-[#9AA8B6]';
    if (rtt <= 25) return 'text-[#D4B483]';
    return 'text-[#E07A82]';
  };

  if (status === 'connected' && !showQrWhileConnected) {
    return (
      <KumikoCardFrame className="p-6 flex flex-col justify-between border-[#D4A5A5]/45">
        <div>
          <div className="flex items-center justify-between pb-4 border-b border-[#3A3F45]">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[rgba(212,165,165,0.12)] border border-[#D4A5A5]/40 flex items-center justify-center text-[#D4A5A5]">
                <Gamepad2 className="w-6 h-6" />
              </div>

              <div>
                <div className="text-[11px] font-medium text-[#D4A5A5] flex items-center gap-1.5">
                  <SakuraIcon className="w-3 h-3" />
                  <span>Connected • Player 1</span>
                </div>
                <h2 className="font-serif text-xl font-semibold text-[#E6E2DC]">
                  {connectedDevice?.os || 'Phone'} Controller
                </h2>
                <div className="text-xs text-[#8E949C] font-mono">
                  {connectedDevice?.browser || 'Mobile Browser'} • {connectedDevice?.ip?.replace('::ffff:', '') || '127.0.0.1'}
                </div>
              </div>
            </div>

            {onDisconnect && (
              <button
                type="button"
                onClick={onDisconnect}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E07A82]/35 bg-[rgba(224,122,130,0.1)] hover:bg-[rgba(224,122,130,0.2)] text-[#E07A82] text-xs font-medium transition-colors"
              >
                <PowerOff className="w-3.5 h-3.5" />
                <span>Disconnect</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 my-4">
            <div className="p-3.5 rounded-xl sumi-recessed flex flex-col justify-between">
              <div className="flex items-center gap-1.5 text-[#8E949C] text-[11px] font-medium">
                <Activity className="w-3.5 h-3.5 text-[#D4A5A5]" />
                <span>Ping</span>
              </div>
              <div className={`text-xl font-semibold font-mono tabular-lining mt-1 ${getLatencyColor(metrics.rttMs)}`}>
                {metrics.rttMs < 1 ? '< 1' : metrics.rttMs.toFixed(1)} <span className="text-xs font-normal text-[#8E949C]">ms</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl sumi-recessed flex flex-col justify-between">
              <div className="flex items-center gap-1.5 text-[#8E949C] text-[11px] font-medium">
                <Radio className="w-3.5 h-3.5 text-[#9AA8B6]" />
                <span>Packets</span>
              </div>
              <div className="text-xl font-semibold font-mono tabular-lining text-[#E6E2DC] mt-1">
                {metrics.packetCount.toLocaleString()}
              </div>
            </div>

            <div className="p-3.5 rounded-xl sumi-recessed flex flex-col justify-between">
              <div className="flex items-center gap-1.5 text-[#8E949C] text-[11px] font-medium">
                <Zap className="w-3.5 h-3.5 text-[#9AA8B6]" />
                <span>Link</span>
              </div>
              <div className="text-sm font-semibold font-mono text-[#E6E2DC] mt-2 truncate">
                {connectedDevice?.ip && transports?.usb.usbIp && connectedDevice.ip.includes(transports.usb.usbIp)
                  ? 'USB Cable'
                  : 'Wi-Fi LAN'}
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl sumi-recessed flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#8E949C]">Active:</span>
              <div className="flex flex-wrap gap-1.5">
                {activeButtonsList.length > 0 ? (
                  activeButtonsList.map((btn) => (
                    <span
                      key={btn}
                      className="px-2 py-0.5 rounded-md bg-[rgba(212,165,165,0.24)] border border-[#D4A5A5] text-[#E6E2DC] font-semibold text-xs"
                    >
                      {btn}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#8E949C]">Waiting for button press...</span>
                )}
              </div>
            </div>

            {latestGamepadState && (
              <div className="text-[11px] font-mono tabular-lining text-[#8E949C]">
                L: ({latestGamepadState.axes.leftX.toFixed(2)}, {latestGamepadState.axes.leftY.toFixed(2)})
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-[#3A3F45] flex items-center justify-between text-xs">
          <span className="text-[#8DB596] font-medium text-[11px] flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Receiving live input</span>
          </span>
          <button
            type="button"
            onClick={() => setShowQrWhileConnected(true)}
            className="text-[11px] text-[#8E949C] hover:text-[#E6E2DC] transition-colors underline"
          >
            Show QR Code
          </button>
        </div>
      </KumikoCardFrame>
    );
  }

  return (
    <KumikoCardFrame className="p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-[rgba(154,168,182,0.14)] border border-[#3A3F45]">
              <QrCode className="w-4 h-4 text-[#9AA8B6]" />
            </div>
            <div>
              <h2 className="font-semibold text-sm text-[#E6E2DC]">Connect Phone</h2>
              <span className="text-[11px] text-[#8E949C]">Wi-Fi, USB, or Bluetooth</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {status === 'connected' && showQrWhileConnected && (
              <button
                type="button"
                onClick={() => setShowQrWhileConnected(false)}
                className="px-2.5 py-1 rounded-lg bg-[rgba(212,165,165,0.16)] text-[#E6E2DC] border border-[#D4A5A5]/45 text-xs font-medium"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={onRegenerateToken}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[rgba(154,168,182,0.12)] hover:bg-[rgba(154,168,182,0.2)] text-[#E6E2DC] text-xs border border-[#3A3F45] transition-colors"
              title="Generate new pairing PIN"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#9AA8B6]" />
              <span>New PIN</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5 p-1 sumi-recessed rounded-xl mb-4">
          <button
            type="button"
            onClick={() => setActiveTab('wifi')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors ${
              activeTab === 'wifi'
                ? 'bg-[rgba(154,168,182,0.16)] border border-[#9AA8B6]/50 text-[#E6E2DC]'
                : 'text-[#8E949C] hover:text-[#E6E2DC] border border-transparent'
            }`}
          >
            <Wifi className="w-3.5 h-3.5" />
            <span>Wi-Fi</span>
            {activeTab === 'wifi' && <SakuraIcon className="w-2.5 h-2.5 text-[#D4A5A5]" />}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('usb')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors relative ${
              activeTab === 'usb'
                ? 'bg-[rgba(154,168,182,0.16)] border border-[#9AA8B6]/50 text-[#E6E2DC]'
                : 'text-[#8E949C] hover:text-[#E6E2DC] border border-transparent'
            }`}
          >
            <Usb className="w-3.5 h-3.5" />
            <span>USB</span>
            {activeTab === 'usb' && <SakuraIcon className="w-2.5 h-2.5 text-[#D4A5A5]" />}
            {transports?.usb.isCableConnected && (
              <span className="w-1.5 h-1.5 rounded-full bg-[#D4A5A5] absolute top-1.5 right-1.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('bluetooth')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors ${
              activeTab === 'bluetooth'
                ? 'bg-[rgba(154,168,182,0.16)] border border-[#9AA8B6]/50 text-[#E6E2DC]'
                : 'text-[#8E949C] hover:text-[#E6E2DC] border border-transparent'
            }`}
          >
            <Bluetooth className="w-3.5 h-3.5" />
            <span>Bluetooth</span>
            {activeTab === 'bluetooth' && <SakuraIcon className="w-2.5 h-2.5 text-[#D4A5A5]" />}
          </button>
        </div>

        {activeTab === 'wifi' && (
          <div>
            <div className="flex flex-col items-center justify-center p-4 bg-[#14171A] border border-[#D4A5A5]/35 shadow-[inset_0_0_24px_rgba(212,165,165,0.08)] rounded-2xl">
              {qrCodeDataUrl ? (
                <img
                  src={qrCodeDataUrl}
                  alt="Scan to Pair Controller"
                  className="w-52 h-52 rounded-xl border border-[#D4A5A5]/35 shadow-[0_0_20px_rgba(212,165,165,0.14)]"
                />
              ) : (
                <div className="w-52 h-52 flex items-center justify-center text-[#8E949C] text-xs">
                  Generating QR code...
                </div>
              )}

              <div className="mt-2.5 text-center">
                <span className="text-[11px] text-[#8E949C]">
                  Scan with your phone camera to connect
                </span>
              </div>
            </div>

            <div className="relative mt-3 p-3 rounded-xl sumi-recessed flex items-center justify-between overflow-hidden">
              <div className="flex items-center gap-2.5 relative z-10">
                <div className="p-1.5 rounded-lg bg-[rgba(154,168,182,0.14)] border border-[#3A3F45]">
                  <KeyRound className="w-4 h-4 text-[#9AA8B6]" />
                </div>
                <div>
                  <div className="text-[10px] text-[#8E949C] uppercase tracking-wider font-medium flex items-center gap-1.5">
                    <span>Pairing PIN</span>
                    <SakuraIcon className="w-2.5 h-2.5 text-[#D4A5A5]" />
                  </div>
                  <div className="font-serif tabular-lining text-2xl font-bold tracking-[0.18em] text-[#E6E2DC] leading-tight">
                    {pin || '----'}
                  </div>
                </div>
              </div>
              <SakuraIcon className="w-11 h-11 text-[#D4A5A5]/10 absolute right-24 pointer-events-none" />
              <span className="text-[11px] text-[#8E949C] max-w-[140px] text-right relative z-10">
                Enter if prompted
              </span>
            </div>

            <div className="mt-2.5 p-2 rounded-xl sumi-recessed flex items-center justify-between text-xs font-mono">
              <div className="truncate text-[#8E949C] text-[11px] pr-2">{pairingUrl}</div>
              <button
                type="button"
                onClick={() => handleCopyUrl(pairingUrl, 'pairing')}
                className="p-1.5 rounded-lg bg-[rgba(154,168,182,0.14)] hover:bg-[rgba(154,168,182,0.24)] text-[#E6E2DC] transition-colors flex items-center gap-1 text-[11px] shrink-0"
                title="Copy Pairing URL"
              >
                {copiedKey === 'pairing' ? <Check className="w-3.5 h-3.5 text-[#D4A5A5]" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>

            {httpsPairingUrl && (
              <div className="mt-2 p-2.5 rounded-xl bg-[rgba(212,165,165,0.08)] border border-[#D4A5A5]/25 flex items-center justify-between text-xs font-mono">
                <div className="truncate text-[#E6E2DC]/90 text-[11px] pr-2">
                  <span className="font-semibold text-[#D4A5A5]">Motion HTTPS: </span>
                  {httpsPairingUrl}
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyUrl(httpsPairingUrl, 'https')}
                  className="p-1.5 rounded-lg bg-[rgba(212,165,165,0.14)] hover:bg-[rgba(212,165,165,0.24)] text-[#E6E2DC] transition-colors flex items-center gap-1 text-[11px] shrink-0"
                  title="Copy Motion/Gyro HTTPS URL"
                >
                  {copiedKey === 'https' ? <Check className="w-3.5 h-3.5 text-[#D4A5A5]" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'usb' && (
          <div className="space-y-3">
            <div
              className={`p-3.5 rounded-xl border flex items-center justify-between ${
                transports?.usb.isCableConnected
                  ? 'bg-[rgba(212,165,165,0.1)] border-[#D4A5A5]/35'
                  : 'sumi-recessed'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`p-2 rounded-xl border ${
                    transports?.usb.isCableConnected
                      ? 'bg-[rgba(212,165,165,0.15)] border-[#D4A5A5]/40 text-[#D4A5A5]'
                      : 'bg-[#1A1D21] border-[#3A3F45] text-[#8E949C]'
                  }`}
                >
                  <Usb className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#E6E2DC] flex items-center gap-1.5">
                    <span>{transports?.usb.deviceName || 'USB Connection'}</span>
                    {transports?.usb.isCableConnected && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase bg-[rgba(212,165,165,0.16)] text-[#D4A5A5] border border-[#D4A5A5]/35">
                        Detected
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#8E949C]">
                    {transports?.usb.isCableConnected
                      ? 'Direct wired connection ready'
                      : 'Plug in Lightning or USB-C cable'}
                  </div>
                </div>
              </div>

              {onRefreshTransports && (
                <button
                  type="button"
                  onClick={onRefreshTransports}
                  className="p-1.5 rounded-lg bg-[#1A1D21] hover:bg-[rgba(154,168,182,0.14)] text-[#E6E2DC] text-xs border border-[#3A3F45] transition-colors"
                  title="Rescan USB devices"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="p-3 sumi-recessed rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#E6E2DC] flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-[#9AA8B6]" />
                  <span>iPhone USB</span>
                </span>
                <span className="text-[10px] text-[#8E949C] font-mono">Wired</span>
              </div>
              <p className="text-[11px] text-[#8E949C] leading-relaxed">
                1. Plug iPhone into Mac via USB.
                <br />
                2. Turn on <strong className="text-[#E6E2DC]">Personal Hotspot</strong> (choose <strong className="text-[#E6E2DC]">USB Only</strong>).
                <br />
                3. Select the USB interface below once it appears.
              </p>
              {usbInterface ? (
                <button
                  type="button"
                  onClick={() => onSelectInterface && onSelectInterface(usbInterface.address)}
                  className={`w-full py-1.5 px-3 rounded-lg text-xs font-medium border transition-colors flex items-center justify-center gap-2 ${
                    selectedInterface === usbInterface.address
                      ? 'bg-[rgba(212,165,165,0.18)] border-[#D4A5A5] text-[#E6E2DC]'
                      : 'bg-[rgba(154,168,182,0.14)] border-[#3A3F45] text-[#E6E2DC] hover:border-[#9AA8B6]'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>
                    {selectedInterface === usbInterface.address
                      ? `Active: ${usbInterface.address}`
                      : `Use USB Link: ${usbInterface.address}`}
                  </span>
                </button>
              ) : (
                <div className="text-[11px] text-[#8E949C] bg-[#1A1D21]/80 p-2 rounded-lg border border-[#3A3F45]">
                  Waiting for iPhone USB network interface...
                </div>
              )}
            </div>

            <div className="p-3 sumi-recessed rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#E6E2DC] flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-[#9AA8B6]" />
                  <span>Android USB &amp; ADB</span>
                </span>
                <span className="text-[10px] text-[#8E949C] font-mono">Wired</span>
              </div>
              <p className="text-[11px] text-[#8E949C] leading-relaxed">
                Turn on <strong className="text-[#E6E2DC]">USB Tethering</strong>, or use USB Debugging with ADB port forwarding:
              </p>
              <button
                type="button"
                disabled={usbSettingUp}
                onClick={handleTriggerAdbReverse}
                className="w-full py-2 px-3 rounded-lg text-xs font-medium bg-[rgba(154,168,182,0.14)] border border-[#9AA8B6]/45 text-[#E6E2DC] hover:bg-[rgba(154,168,182,0.22)] transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Zap className="w-3.5 h-3.5 text-[#9AA8B6]" />
                <span>{usbSettingUp ? 'Forwarding port...' : 'Forward USB Port (adb reverse)'}</span>
              </button>

              {usbNotice && (
                <div className="p-2 rounded-lg bg-[rgba(154,168,182,0.12)] border border-[#3A3F45] text-[11px] text-[#E6E2DC] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#D4A5A5] shrink-0" />
                  <span>{usbNotice}</span>
                </div>
              )}

              <div className="p-2 bg-[#1A1D21]/80 border border-[#3A3F45] rounded-lg flex items-center justify-between text-[11px] font-mono">
                <span className="text-[#8E949C] truncate">http://localhost:8080</span>
                <button
                  type="button"
                  onClick={() => handleCopyUrl(`http://localhost:8080/?host=localhost&port=8080&session=${pin}`, 'usb')}
                  className="p-1 rounded bg-[rgba(154,168,182,0.14)] text-[#E6E2DC] hover:bg-[rgba(154,168,182,0.24)]"
                  title="Copy Android USB URL"
                >
                  {copiedKey === 'usb' ? <Check className="w-3 h-3 text-[#D4A5A5]" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'bluetooth' && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl sumi-recessed flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[rgba(154,168,182,0.14)] border border-[#3A3F45] text-[#9AA8B6]">
                  <Bluetooth className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#E6E2DC] flex items-center gap-1.5">
                    <span>Bluetooth PAN</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase border ${
                        transports?.bluetooth.isEnabled
                          ? 'bg-[rgba(212,165,165,0.16)] text-[#E6E2DC] border-[#D4A5A5]/40'
                          : 'bg-[rgba(212,180,131,0.14)] text-[#D4B483] border-[#D4B483]/35'
                      }`}
                    >
                      {transports?.bluetooth.isEnabled ? 'Active' : 'Ready'}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#8E949C]">Direct link without Wi-Fi</div>
                </div>
              </div>

              {onRefreshTransports && (
                <button
                  type="button"
                  onClick={onRefreshTransports}
                  className="p-1.5 rounded-lg bg-[#1A1D21] hover:bg-[rgba(154,168,182,0.14)] text-[#E6E2DC] text-xs border border-[#3A3F45] transition-colors"
                  title="Rescan Bluetooth state"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="p-3 sumi-recessed rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#E6E2DC] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#9AA8B6]" />
                  <span>Bluetooth Tethering</span>
                </span>
              </div>
              <p className="text-[11px] text-[#8E949C] leading-relaxed">
                1. Pair your phone and Mac in Bluetooth settings.
                <br />
                2. Turn on <strong className="text-[#E6E2DC]">Personal Hotspot</strong> (iPhone) or <strong className="text-[#E6E2DC]">Bluetooth Tethering</strong> (Android).
                <br />
                3. Select the Bluetooth network interface below.
              </p>

              {btInterface ? (
                <button
                  type="button"
                  onClick={() => onSelectInterface && onSelectInterface(btInterface.address)}
                  className={`w-full py-1.5 px-3 rounded-lg text-xs font-medium border transition-colors flex items-center justify-center gap-2 ${
                    selectedInterface === btInterface.address
                      ? 'bg-[rgba(212,165,165,0.18)] border-[#D4A5A5] text-[#E6E2DC]'
                      : 'bg-[rgba(154,168,182,0.14)] border-[#3A3F45] text-[#E6E2DC] hover:border-[#9AA8B6]'
                  }`}
                >
                  <Bluetooth className="w-3.5 h-3.5" />
                  <span>
                    {selectedInterface === btInterface.address
                      ? `Active: ${btInterface.address}`
                      : `Use Bluetooth: ${btInterface.address}`}
                  </span>
                </button>
              ) : (
                <div className="text-[11px] text-[#8E949C] bg-[#1A1D21]/80 p-2 rounded-lg border border-[#3A3F45]">
                  Waiting for Bluetooth PAN interface...
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 pt-3.5 border-t border-[#3A3F45]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-[11px] text-[#8E949C] font-medium">
            <Wifi className="w-3.5 h-3.5 text-[#9AA8B6]" />
            <span>Network Interface</span>
          </div>
          <span className="text-[11px] text-[#8E949C] font-mono tabular-lining">{selectedInterface}</span>
        </div>

        <div className="mt-2">
          <select
            aria-label="Network Interface"
            value={selectedInterface}
            onChange={(e) => onSelectInterface && onSelectInterface(e.target.value)}
            className="w-full px-3 py-1.5 rounded-lg text-xs font-mono sumi-recessed text-[#E6E2DC] focus:outline-none focus:border-[#9AA8B6] cursor-pointer"
          >
            {interfaces.map((iface) => (
              <option key={iface.address} value={iface.address} className="bg-[#1A1D21] text-[#E6E2DC]">
                {iface.name}: {iface.address} ({iface.type.toUpperCase()})
              </option>
            ))}
          </select>
        </div>
      </div>
    </KumikoCardFrame>
  );
};
