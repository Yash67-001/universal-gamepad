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
  const [copied, setCopied] = useState(false);
  const [usbSettingUp, setUsbSettingUp] = useState(false);
  const [usbNotice, setUsbNotice] = useState<string | null>(null);
  const [showQrWhileConnected, setShowQrWhileConnected] = useState(false);

  const handleCopyUrl = (urlToCopy?: string) => {
    navigator.clipboard.writeText(urlToCopy || pairingUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
    if (rtt <= 2) return 'text-emerald-400';
    if (rtt <= 10) return 'text-sky-400';
    if (rtt <= 25) return 'text-amber-400';
    return 'text-rose-400';
  };

  if (status === 'connected' && !showQrWhileConnected) {
    return (
      <div className="bg-[#14171F] border border-emerald-500/40 rounded-2xl p-6 flex flex-col justify-between shadow-lg">
        <div>
          <div className="flex items-center justify-between pb-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Gamepad2 className="w-6 h-6" />
              </div>

              <div>
                <div className="text-[11px] font-medium text-emerald-400 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>Connected • Player 1</span>
                </div>
                <h2 className="text-lg font-bold text-zinc-100">
                  {connectedDevice?.os || 'Phone'} Controller
                </h2>
                <div className="text-xs text-zinc-400 font-mono">
                  {connectedDevice?.browser || 'Mobile Browser'} • {connectedDevice?.ip?.replace('::ffff:', '') || '127.0.0.1'}
                </div>
              </div>
            </div>

            {onDisconnect && (
              <button
                type="button"
                onClick={onDisconnect}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-medium transition-colors"
              >
                <PowerOff className="w-3.5 h-3.5" />
                <span>Disconnect</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 my-4">
            <div className="p-3.5 rounded-xl bg-[#0E1117] border border-white/10 flex flex-col justify-between">
              <div className="flex items-center gap-1.5 text-zinc-400 text-[11px] font-medium">
                <Activity className="w-3.5 h-3.5 text-emerald-400" />
                <span>Ping</span>
              </div>
              <div className={`text-xl font-bold font-mono mt-1 ${getLatencyColor(metrics.rttMs)}`}>
                {metrics.rttMs < 1 ? '< 1' : metrics.rttMs.toFixed(1)} <span className="text-xs font-normal text-zinc-400">ms</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#0E1117] border border-white/10 flex flex-col justify-between">
              <div className="flex items-center gap-1.5 text-zinc-400 text-[11px] font-medium">
                <Radio className="w-3.5 h-3.5 text-sky-400" />
                <span>Packets</span>
              </div>
              <div className="text-xl font-bold font-mono text-zinc-100 mt-1">
                {metrics.packetCount.toLocaleString()}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#0E1117] border border-white/10 flex flex-col justify-between">
              <div className="flex items-center gap-1.5 text-zinc-400 text-[11px] font-medium">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>Link</span>
              </div>
              <div className="text-sm font-semibold font-mono text-zinc-100 mt-2 truncate">
                {connectedDevice?.ip && transports?.usb.usbIp && connectedDevice.ip.includes(transports.usb.usbIp)
                  ? 'USB Cable'
                  : 'Wi-Fi LAN'}
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#0E1117] border border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-zinc-300">Active:</span>
              <div className="flex flex-wrap gap-1.5">
                {activeButtonsList.length > 0 ? (
                  activeButtonsList.map((btn) => (
                    <span
                      key={btn}
                      className="px-2 py-0.5 rounded-md bg-sky-400 text-slate-950 font-semibold text-xs"
                    >
                      {btn}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-zinc-500">Waiting for button press...</span>
                )}
              </div>
            </div>

            {latestGamepadState && (
              <div className="text-[11px] font-mono text-zinc-400">
                L: ({latestGamepadState.axes.leftX.toFixed(2)}, {latestGamepadState.axes.leftY.toFixed(2)})
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
          <span className="text-emerald-400 font-medium text-[11px] flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Receiving live input</span>
          </span>
          <button
            type="button"
            onClick={() => setShowQrWhileConnected(true)}
            className="text-[11px] text-zinc-400 hover:text-sky-300 transition-colors underline"
          >
            Show QR Code
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#14171F] border border-white/10 rounded-2xl p-5 flex flex-col justify-between shadow-lg">
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-sky-500/15 border border-sky-400/25">
              <QrCode className="w-4 h-4 text-sky-400" />
            </div>
            <div>
              <h2 className="font-semibold text-sm text-zinc-100">Connect Phone</h2>
              <span className="text-[11px] text-zinc-400">Wi-Fi, USB, or Bluetooth</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {status === 'connected' && showQrWhileConnected && (
              <button
                type="button"
                onClick={() => setShowQrWhileConnected(false)}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-xs font-medium"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={onRegenerateToken}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0E1117] hover:bg-white/5 text-zinc-300 text-xs border border-white/10 transition-colors"
              title="Generate new pairing PIN"
            >
              <RefreshCw className="w-3.5 h-3.5 text-sky-400" />
              <span>New PIN</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#0E1117] rounded-xl border border-white/10 mb-4">
          <button
            type="button"
            onClick={() => setActiveTab('wifi')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors ${
              activeTab === 'wifi'
                ? 'bg-sky-500/15 border border-sky-400/40 text-sky-300'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Wifi className="w-3.5 h-3.5" />
            <span>Wi-Fi</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('usb')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors relative ${
              activeTab === 'usb'
                ? 'bg-emerald-500/15 border border-emerald-400/40 text-emerald-300'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Usb className="w-3.5 h-3.5" />
            <span>USB</span>
            {transports?.usb.isCableConnected && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 absolute top-1 right-1" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('bluetooth')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors ${
              activeTab === 'bluetooth'
                ? 'bg-sky-500/15 border border-sky-400/40 text-sky-300'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Bluetooth className="w-3.5 h-3.5" />
            <span>Bluetooth</span>
          </button>
        </div>

        {activeTab === 'wifi' && (
          <div>
            <div className="flex flex-col items-center justify-center p-4 bg-[#0E1117] border border-white/10 rounded-2xl">
              {qrCodeDataUrl ? (
                <img
                  src={qrCodeDataUrl}
                  alt="Scan to Pair Controller"
                  className="w-52 h-52 rounded-xl border border-white/10"
                />
              ) : (
                <div className="w-52 h-52 flex items-center justify-center text-zinc-500 text-xs">
                  Generating QR code...
                </div>
              )}

              <div className="mt-2.5 text-center">
                <span className="text-[11px] text-zinc-300">
                  Scan with your phone camera to connect
                </span>
              </div>
            </div>

            <div className="mt-3 p-3 rounded-xl bg-[#0E1117] border border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-sky-500/15 border border-sky-400/25">
                  <KeyRound className="w-4 h-4 text-sky-400" />
                </div>
                <div>
                  <div className="text-[10px] text-zinc-400 uppercase tracking-wider font-medium">Pairing PIN</div>
                  <div className="text-xl font-bold font-mono tracking-widest text-zinc-100">{pin || '----'}</div>
                </div>
              </div>
              <span className="text-[11px] text-zinc-400 max-w-[140px] text-right">
                Enter if prompted
              </span>
            </div>

            <div className="mt-2.5 p-2 rounded-xl bg-[#0E1117] border border-white/10 flex items-center justify-between text-xs font-mono">
              <div className="truncate text-zinc-300 text-[11px] pr-2">{pairingUrl}</div>
              <button
                type="button"
                onClick={() => handleCopyUrl(pairingUrl)}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 transition-colors flex items-center gap-1 text-[11px] shrink-0"
                title="Copy Pairing URL"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>

            {httpsPairingUrl && (
              <div className="mt-2 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between text-xs font-mono">
                <div className="truncate text-emerald-300 text-[11px] pr-2">
                  <span className="font-semibold text-emerald-400">Motion HTTPS: </span>
                  {httpsPairingUrl}
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyUrl(httpsPairingUrl)}
                  className="p-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 transition-colors flex items-center gap-1 text-[11px] shrink-0"
                  title="Copy Motion/Gyro HTTPS URL"
                >
                  <Copy className="w-3.5 h-3.5" />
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
                  ? 'bg-emerald-500/10 border-emerald-500/35'
                  : 'bg-[#0E1117] border-white/10'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`p-2 rounded-xl border ${
                    transports?.usb.isCableConnected
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                      : 'bg-[#14171F] border-white/10 text-zinc-400'
                  }`}
                >
                  <Usb className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                    <span>{transports?.usb.deviceName || 'USB Connection'}</span>
                    {transports?.usb.isCableConnected && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        Detected
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-zinc-400">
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
                  className="p-1.5 rounded-lg bg-[#14171F] hover:bg-white/10 text-zinc-300 text-xs border border-white/10 transition-colors"
                  title="Rescan USB devices"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="p-3 bg-[#0E1117] border border-white/10 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-sky-400" />
                  <span>iPhone USB</span>
                </span>
                <span className="text-[10px] text-zinc-400 font-mono">Wired</span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                1. Plug iPhone into Mac via USB.
                <br />
                2. Turn on <strong className="text-zinc-200">Personal Hotspot</strong> (choose <strong className="text-zinc-200">USB Only</strong>).
                <br />
                3. Select the USB interface below once it appears.
              </p>
              {usbInterface ? (
                <button
                  type="button"
                  onClick={() => onSelectInterface && onSelectInterface(usbInterface.address)}
                  className={`w-full py-1.5 px-3 rounded-lg text-xs font-medium border transition-colors flex items-center justify-center gap-2 ${
                    selectedInterface === usbInterface.address
                      ? 'bg-emerald-500/15 border-emerald-400 text-emerald-300'
                      : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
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
                <div className="text-[11px] text-zinc-500 bg-[#14171F] p-2 rounded-lg border border-white/5">
                  Waiting for iPhone USB network interface...
                </div>
              )}
            </div>

            <div className="p-3 bg-[#0E1117] border border-white/10 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Android USB &amp; ADB</span>
                </span>
                <span className="text-[10px] text-zinc-400 font-mono">Wired</span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Turn on <strong className="text-zinc-200">USB Tethering</strong>, or use USB Debugging with ADB port forwarding:
              </p>
              <button
                type="button"
                disabled={usbSettingUp}
                onClick={handleTriggerAdbReverse}
                className="w-full py-2 px-3 rounded-lg text-xs font-medium bg-sky-500/15 border border-sky-400/40 text-sky-300 hover:bg-sky-500/25 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Zap className="w-3.5 h-3.5 text-sky-400" />
                <span>{usbSettingUp ? 'Forwarding port...' : 'Forward USB Port (adb reverse)'}</span>
              </button>

              {usbNotice && (
                <div className="p-2 rounded-lg bg-sky-500/10 border border-sky-400/30 text-[11px] text-sky-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>{usbNotice}</span>
                </div>
              )}

              <div className="p-2 bg-[#14171F] border border-white/5 rounded-lg flex items-center justify-between text-[11px] font-mono">
                <span className="text-zinc-400 truncate">http://localhost:8080</span>
                <button
                  type="button"
                  onClick={() => handleCopyUrl(`http://localhost:8080/?host=localhost&port=8080&session=${pin}`)}
                  className="p-1 rounded bg-white/5 text-zinc-300 hover:text-white"
                  title="Copy Android USB URL"
                >
                  <Copy className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'bluetooth' && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-[#0E1117] border border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-300">
                  <Bluetooth className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                    <span>Bluetooth PAN</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase ${
                        transports?.bluetooth.isEnabled
                          ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                          : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {transports?.bluetooth.isEnabled ? 'Active' : 'Ready'}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-400">Direct link without Wi-Fi</div>
                </div>
              </div>

              {onRefreshTransports && (
                <button
                  type="button"
                  onClick={onRefreshTransports}
                  className="p-1.5 rounded-lg bg-[#14171F] hover:bg-white/10 text-zinc-300 text-xs border border-white/10 transition-colors"
                  title="Rescan Bluetooth state"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="p-3 bg-[#0E1117] border border-white/10 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                  <span>Bluetooth Tethering</span>
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                1. Pair your phone and Mac in Bluetooth settings.
                <br />
                2. Turn on <strong className="text-zinc-200">Personal Hotspot</strong> (iPhone) or <strong className="text-zinc-200">Bluetooth Tethering</strong> (Android).
                <br />
                3. Select the Bluetooth network interface below.
              </p>

              {btInterface ? (
                <button
                  type="button"
                  onClick={() => onSelectInterface && onSelectInterface(btInterface.address)}
                  className={`w-full py-1.5 px-3 rounded-lg text-xs font-medium border transition-colors flex items-center justify-center gap-2 ${
                    selectedInterface === btInterface.address
                      ? 'bg-sky-500/15 border-sky-400 text-sky-300'
                      : 'bg-sky-500/10 border-sky-500/30 text-sky-300 hover:bg-sky-500/20'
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
                <div className="text-[11px] text-zinc-500 bg-[#14171F] p-2 rounded-lg border border-white/5">
                  Waiting for Bluetooth PAN interface...
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 pt-3.5 border-t border-white/10">
        <label className="text-[11px] text-zinc-400 font-medium flex items-center justify-between mb-2">
          <span className="flex items-center gap-1.5">
            <Wifi className="w-3.5 h-3.5 text-sky-400" />
            <span>Network Interface</span>
          </span>
          <span className="text-[10px] text-zinc-400 font-mono">{selectedInterface}</span>
        </label>
        <div className="flex flex-wrap gap-1.5">
          {interfaces.map((iface) => (
            <button
              key={iface.address}
              type="button"
              onClick={() => onSelectInterface && onSelectInterface(iface.address)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors flex items-center gap-1.5 ${
                iface.address === selectedInterface
                  ? 'border-sky-400/60 bg-sky-500/15 text-sky-300 font-semibold'
                  : 'border-white/10 bg-[#0E1117] text-zinc-400 hover:border-white/20 hover:text-zinc-200'
              }`}
            >
              {iface.type === 'usb' && <Usb className="w-3 h-3 text-emerald-400" />}
              {iface.type === 'bluetooth' && <Bluetooth className="w-3 h-3 text-sky-400" />}
              {iface.type === 'wifi' && <Wifi className="w-3 h-3 text-sky-400" />}
              <span>
                {iface.name}: {iface.address} {iface.address === selectedInterface ? '✓' : ''}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
