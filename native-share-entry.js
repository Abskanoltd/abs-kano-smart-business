import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

window.absNativeShareReceipt = async (file) => {
  if (!Capacitor.isNativePlatform()) {
    throw new Error('Native Android sharing is available in the installed app only.');
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  const base64 = btoa(binary);
  const safeName = String(file.name || 'ABS-KANO-Receipt.png').replace(/[^a-z0-9._-]/gi, '-');
  const path = 'receipts/' + Date.now() + '-' + safeName;
  await Filesystem.writeFile({
    path,
    data: base64,
    directory: Directory.Cache,
    recursive: true
  });
  const saved = await Filesystem.getUri({
    path,
    directory: Directory.Cache
  });
  await Share.share({
    title: 'ABS KANO LTD Sale Receipt',
    text: 'ABS KANO LTD sale receipt',
    files: [saved.uri],
    dialogTitle: 'Share receipt'
  });
};
