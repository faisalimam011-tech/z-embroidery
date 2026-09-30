import { billedAmount } from './dataIntegrity';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function formatDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
}

function fmt(amount) {
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}

export function buildWorkOrderShareMessage(order) {
  const lines = [];
  lines.push('*Z. Embroidery*');
  lines.push('*Work Order*');
  lines.push('');

  if (order.clientName) lines.push(`Client: ${order.clientName}`);
  if (order.date) lines.push(`Date: ${formatDate(order.date)}`);
  if (order.addaNumber) lines.push(`Adaa No.: ${order.addaNumber}`);

  const hasDesign = order.designNumber || order.compDesignNumber;
  if (hasDesign) {
    lines.push('');
    if (order.designNumber) lines.push(`Design: ${order.designNumber}`);
    if (order.compDesignNumber) lines.push(`Comp. Design: ${order.compDesignNumber}`);
  }

  const total = billedAmount(order);
  const pieces = Number(order.pieces || 0);
  const rate = Number(order.price || 0);

  lines.push('');
  if (pieces) lines.push(`Qty: ${pieces.toLocaleString('en-IN')} pcs`);
  if (rate) lines.push(`Rate: ${fmt(rate)} / pc`);
  if (total) lines.push(`Total: ${fmt(total)}`);

  if (order.status) {
    lines.push('');
    lines.push(`Status: ${order.status}`);
  }

  lines.push('');
  lines.push('_Z. Embroidery_');

  return lines.join('\n');
}

async function getImageAsFile(imageUrl) {
  if (!imageUrl) return null;
  try {
    let blob;
    if (imageUrl.startsWith('data:')) {
      const [header, b64] = imageUrl.split(',');
      const mime = header.match(/:(.*?);/)?.[1] || 'image/jpeg';
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      blob = new Blob([bytes], { type: mime });
      const ext = mime.split('/')[1] || 'jpg';
      return new File([blob], `design.${ext}`, { type: mime });
    } else {
      const res = await fetch(imageUrl, { mode: 'cors' });
      if (!res.ok) return null;
      blob = await res.blob();
      const ext = (blob.type || 'image/jpeg').split('/')[1] || 'jpg';
      return new File([blob], `design.${ext}`, { type: blob.type || 'image/jpeg' });
    }
  } catch {
    return null;
  }
}

export async function shareWorkOrder(order) {
  const text = buildWorkOrderShareMessage(order);

  if (navigator.share) {
    if (order.imageUrl) {
      try {
        const file = await getImageAsFile(order.imageUrl);
        if (file && navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], text });
          return;
        }
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    try {
      await navigator.share({ text });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }

  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
}
